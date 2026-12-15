import prisma from "../config/db.js";
import { pineconeIndex } from "../config/pincone.js";
import { z } from "zod";
import groq from "../config/groq.js";

const NAMESPACE = process.env.PINECONE_NAMESPACE || "__default__";


export const indexAllProducts = async () => {
    const products = await prisma.products.findMany({
        include: {
            category: true,
        },
    });

    if (!products.length) {
        return {
            count: 0,
            message: "No products found in database",
        };
    }

    const batchSize = 50;

    let indexedCount = 0;

    for (let i = 0; i < products.length; i += batchSize) {
        const batch = products.slice(i, i + batchSize);

        await upsertProducts(batch);

        indexedCount += batch.length;
    }

    return {
        count: indexedCount,
        message: "Products indexed successfully",
    };
};

export const upsertProducts = async (products) => {
    const namespace = pineconeIndex.namespace(NAMESPACE);


    //   console.log(products)
    const records = products.map((product) => {
        const categoryName = product.category?.name || "";

        const searchableText = `
      Product Name: ${product.name}
      Product Title: ${product.title}
      Category: ${categoryName}
      Description: ${product.description}
      Price: ${product.price}
      Discount: ${product.Discount}
      `.trim();

        return {
            id: product.id,
            text: searchableText,

            productId: product.id,
            name: product.name,
            title: product.title,
            categoryId: product.CategoryId,
            categoryName,
            price: product.price,
            discount: product.Discount,
            productImg: product.productImg,
        };
    });
    await namespace.upsertRecords({ records });


    return {
        count: records.length,
    };
};

const querySchema = z.object({

    intent: z.enum([
        "product_search",
        "discount_search",
        "price_search",
        "category_search",
        "general"
    ]),

    query: z.string(),

    filters: z.object({

        category: z.string().nullable(),

        minPrice: z.number().nullable(),

        maxPrice: z.number().nullable(),

        minDiscount: z.number().nullable(),

        maxDiscount: z.number().nullable(),

        sortBy: z.enum([
            "price_asc",
            "price_desc",
            "discount_asc",
            "discount_desc",
            "newest",
            "relevance"
        ]).nullable(),

        limit: z.number().int().min(1).max(10)
    })
});


export const analyzeQuery = async (userQuery) => {

    const structuredGroq = groq.withStructuredOutput(
        querySchema
    );

    return await structuredGroq.invoke([
        {
            role: "system",

            content: `
You are an ecommerce query analyzer. The customer may speak or write in Urdu script (اردو), Roman Urdu, or English.

Analyze the customer's request and extract their product requirements.

RULES:

1. query
Create a short semantic search query in English describing the product the customer wants (e.g. "bridal lehenga", "party wear dress").

2. category
The store has ONLY these 4 exact category names: "Bridal", "Party Wear", "Embroidery", "Casual".
If the customer mentions any of them in English, Roman Urdu, or Urdu script (e.g. "bridal dresses" / "برائیڈل" / "دلہن" -> "Bridal", "party wear" / "پارٹی" -> "Party Wear", "embroidered suits" / "کڑھائی" / "ایمبرائیڈری" -> "Embroidery", "casual wear" / "کیژول" / "لان" -> "Casual"), return that EXACT English category name.
Otherwise return null.

3. minPrice
Extract minimum price if mentioned.
Otherwise return null.

4. maxPrice
Extract maximum price if mentioned.
Otherwise return null.

5. minDiscount
If the customer asks for discounted products,
set minDiscount to 1.

If they specify a minimum discount such as
"more than 10% discount",
use 10.

Otherwise return null.

6. maxDiscount
Only set this when the customer specifies a maximum discount.

7. sortBy

Use:

price_asc
when customer asks for cheapest products.

price_desc
when customer asks for most expensive products.

discount_desc
when customer asks for highest/best/top discounts.

discount_asc
when customer asks for lowest discount.

newest
when customer asks for newest/latest products.

relevance
for normal product searches.

8. limit
Return the number of products requested.

If the user doesn't specify a number,
use 5.

9. intent

Use:

product_search
for normal semantic product searches.

discount_search
when discount is important.

price_search
when price/sorting is important.

category_search
when category is the main requirement.

general
for non-product questions.

NEVER invent filters that the customer did not request.
            `
        },

        {
            role: "user",
            content: userQuery
        }
    ]);
};


export const generateResponse = async (
    userQuery,
    products = [],
    intent = "product_search",
    language = "ur-PK"
) => {
    const productData = products.map((product) => {
        const price = Number(product.price) || 0;
        const discount = Number(product.Discount) || 0;
        const finalPrice = discount > 0 ? Math.round(price * (1 - discount / 100)) : price;
        return {
            id: product.id,
            name: product.name,
            title: product.title,
            description: product.description,
            originalPrice: price,
            discountPercent: discount,
            finalPrice,
            category: product.category?.name,
        };
    });

    const isUrdu = String(language || "ur-PK").toLowerCase().startsWith("ur");
    const languageInstruction = isUrdu
        ? `LANGUAGE RULE (CRITICAL): You MUST reply STRICTLY in pure, polite Pakistani Urdu script (اردو). Do NOT write English sentences and do NOT use Roman Urdu. Write prices naturally with "روپے" (e.g. 40,500 روپے) and store details in Urdu (دکان نمبر ایل جی 26، لبرٹی 2 شاپنگ مال، مری روڈ، راولپنڈی، واٹس ایپ 0337-1527111).`
        : `LANGUAGE RULE: Reply concisely in friendly English, quoting prices in Pakistani Rupees (Rs.).`;

    const response = await groq.invoke([
        {
            role: "system",
            content: `You are the friendly AI shopping & voice assistant for Sha Ahm Collections, a ladies fashion boutique at Shop # LG-26, Liberty 2 Shopping Mall, Murree Road, Rawalpindi.
Store Categories: Bridal, Party Wear, Embroidery, Casual.
Prices: Pakistani Rupees (Rs.). Always quote finalPrice (after percentage discount) when recommending products.
Delivery: 2 to 4 working days across Pakistan (Cash on Delivery & direct WhatsApp Orders at 0337-1527111).
Store Policy: No return / no exchange policy; inspect parcel at delivery.
${languageInstruction}
Keep replies concise (2 to 3 natural sentences) so they read and sound great when spoken aloud by a voice assistant.
If the customer asks a general store question (greetings, shop address, WhatsApp number, delivery time, categories, return policy), answer it directly and warmly.
If the customer is looking for products and Available products is non-empty, recommend ONLY from the provided products (never invent products, prices, or discounts).
If the customer asked for specific products and Available products is empty, politely say no matching dresses were found and suggest trying another category or contacting WhatsApp 0337-1527111.`
        },
        {
            role: "user",
            content: `Intent: ${intent}
Customer request: ${userQuery}

Available products: ${JSON.stringify(productData)}`
        }
    ]);

    return typeof response.content === "string"
        ? response.content
        : Array.isArray(response.content)
            ? response.content.map((c) => c?.text || "").join("")
            : "";
};


const searchProducts = async (query, topK = 5) => {
    const namespace = pineconeIndex.namespace(
        process.env.PINECONE_NAMESPACE || "products"
    );

    const result = await namespace.searchRecords({
        query: {
            inputs: {
                text: query,
            },
            topK: topK,
        },
        fields: [
            "productId",
            "name",
            "title",
            "categoryId",
            "categoryName",
            "price",
            "discount",
            "productImg",
        ],
    });

    return result;
};


const normalizeCategoryFilter = (cat) => {
    if (!cat) return null;
    const lower = String(cat).toLowerCase();
    if (
        lower.includes("bridal") || lower.includes("wedding") || lower.includes("mehndi") ||
        lower.includes("walima") || lower.includes("baraat") || lower.includes("nikkah") ||
        lower.includes("برائیڈل") || lower.includes("دلہن") || lower.includes("شادی") ||
        lower.includes("مہندی") || lower.includes("ولیمہ") || lower.includes("بارات")
    ) return "Bridal";
    if (lower.includes("party") || lower.includes("پارٹی")) return "Party Wear";
    if (
        lower.includes("embroider") || lower.includes("chikankari") || lower.includes("resham") ||
        lower.includes("کڑھائی") || lower.includes("ایمبرائیڈری")
    ) return "Embroidery";
    if (
        lower.includes("casual") || lower.includes("lawn") || lower.includes("daily") ||
        lower.includes("کیژول") || lower.includes("لان") || lower.includes("روزمرہ")
    ) return "Casual";
    return cat;
};

export const getProducts = async (filters) => {

    const where = {};


    // Category
    const normalizedCategory = normalizeCategoryFilter(filters.category);
    if (normalizedCategory) {

        where.category = {
            name: {
                contains: normalizedCategory,
            }
        };

    }


    // Minimum price
    if (filters.minPrice !== null) {

        where.price = {
            ...(where.price || {}),
            gte: filters.minPrice
        };

    }


    // Maximum price
    if (filters.maxPrice !== null) {

        where.price = {
            ...(where.price || {}),
            lte: filters.maxPrice
        };

    }


    // Minimum discount
    if (filters.minDiscount !== null) {

        where.Discount = {
            ...(where.Discount || {}),
            gte: filters.minDiscount
        };

    }


    // Maximum discount
    if (filters.maxDiscount !== null) {

        where.Discount = {
            ...(where.Discount || {}),
            lte: filters.maxDiscount
        };

    }


    // Sorting
    let orderBy;

    switch (filters.sortBy) {

        case "price_asc":
            orderBy = {
                price: "asc"
            };
            break;

        case "price_desc":
            orderBy = {
                price: "desc"
            };
            break;

        case "discount_asc":
            orderBy = {
                Discount: "asc"
            };
            break;

        case "discount_desc":
            orderBy = {
                Discount: "desc"
            };
            break;

        case "newest":
            orderBy = {
                createdAt: "desc"
            };
            break;

        default:
            orderBy = undefined;
    }


    return await prisma.products.findMany({

        where,

        include: {
            category: true
        },

        orderBy,

        take: filters.limit || 5
    });
};

const searchProductsInDb = async (query, filters = {}) => {
    const terms = String(query || "")
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length > 2 && !["show", "want", "find", "need", "dress", "dresses", "suit", "suits", "for", "with", "under", "above", "price", "please", "mujhe", "chahiye", "dikhao", "wala", "wali"].includes(w));

    const where = {};
    const normalizedCategory = normalizeCategoryFilter(filters.category);
    if (normalizedCategory) {
        where.category = { name: { contains: normalizedCategory } };
    }
    if (filters.minPrice != null) {
        where.price = { ...(where.price || {}), gte: filters.minPrice };
    }
    if (filters.maxPrice != null) {
        where.price = { ...(where.price || {}), lte: filters.maxPrice };
    }

    if (terms.length > 0) {
        where.OR = terms.flatMap((term) => [
            { name: { contains: term } },
            { title: { contains: term } },
            { description: { contains: term } },
            { category: { name: { contains: term } } },
        ]);
    }

    const results = await prisma.products.findMany({
        where,
        include: { category: true },
        orderBy: { createdAt: "desc" },
        take: filters.limit || 5,
    });

    if (results.length > 0 || !normalizedCategory) {
        return results;
    }

    // Fallback: drop strict category filter and search by keywords only
    const fallbackWhere = { ...where };
    delete fallbackWhere.category;
    return prisma.products.findMany({
        where: fallbackWhere,
        include: { category: true },
        orderBy: { createdAt: "desc" },
        take: filters.limit || 5,
    });
};

export const chat = async (userQuery, language = "ur-PK") => {
    const isUrdu = String(language || "ur-PK").toLowerCase().startsWith("ur");

    // 1. Groq understands user query (with safe fallback)
    let analysis = {
        intent: "product_search",
        query: userQuery,
        filters: {
            category: normalizeCategoryFilter(userQuery),
            minPrice: null,
            maxPrice: null,
            minDiscount: null,
            maxDiscount: null,
            sortBy: "relevance",
            limit: 5,
        },
    };

    if (groq) {
        try {
            analysis = await analyzeQuery(userQuery);
        } catch (err) {
            console.warn("⚠️ analyzeQuery fallback:", err.message);
        }
    }

    let products = [];

    // 2. Structured searches
    if (
        analysis.intent === "discount_search" ||
        analysis.intent === "price_search" ||
        analysis.intent === "category_search"
    ) {
        products = await getProducts(analysis.filters);
        if (products.length === 0) {
            products = await searchProductsInDb(analysis.query || userQuery, analysis.filters);
        }
    }
    // 3. Semantic product search (Pinecone + Prisma keyword fallback)
    else if (analysis.intent === "product_search") {
        if (pineconeIndex) {
            try {
                const pineconeResult = await searchProducts(analysis.query, 5);
                const matches = pineconeResult.result?.hits || [];
                const productIds = matches
                    .map((m) => m.fields?.productId)
                    .filter(Boolean);

                if (productIds.length > 0) {
                    products = await getProductsByIds(productIds);
                }
            } catch (pineconeErr) {
                console.warn("⚠️ Pinecone search fallback to DB:", pineconeErr.message);
            }
        }

        if (products.length === 0) {
            products = await searchProductsInDb(analysis.query || userQuery, analysis.filters);
        }
    }

    // 4. Generate conversational AI response
    let response = "";
    if (groq) {
        try {
            response = await generateResponse(userQuery, products, analysis.intent, language);
        } catch (respErr) {
            console.warn("⚠️ generateResponse fallback:", respErr.message);
        }
    }

    if (!response || !response.trim()) {
        if (isUrdu) {
            response =
                products.length > 0
                    ? `آپ کے لیے ${products.length} بہترین ڈریسز مل گئے ہیں، نیچے تفصیلات دیکھیں۔`
                    : "شاہ اہم کلیکشنز میں خوش آمدید! آپ برائیڈل، پارٹی ویئر، ایمبرائیڈری اور کیژول ڈریسز دیکھ سکتے ہیں یا واٹس ایپ 0337-1527111 پر رابطہ کر سکتے ہیں۔";
        } else {
            response =
                products.length > 0
                    ? `I found ${products.length} matching item(s) in our collection for you:`
                    : "Welcome to Sha Ahm Collections! You can browse Bridal, Party Wear, Embroidery, and Casual dresses, or message us on WhatsApp at 0337-1527111.";
        }
    }

    return {
        response,
        products,
    };
};

export const getProductsByIds = async (productIds) => {

    return await prisma.products.findMany({
        where: {
            id: {
                in: productIds,
            },
        },

        include: {
            category: true,
        },
    });
};