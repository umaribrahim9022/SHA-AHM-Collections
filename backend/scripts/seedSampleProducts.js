// Seeds default categories and sample products into MongoDB.
// Usage: node scripts/seedSampleProducts.js
import "dotenv/config";
import prisma from "../config/db.js";

const categoriesData = [
  {
    name: "Bridal",
    description: "Bridal lehengas, ghararas, and wedding dresses for your special day.",
    CategoryImg: "https://images.unsplash.com/photo-1594552072238-b8a33785b261?w=800",
  },
  {
    name: "Party Wear",
    description: "Elegant party wear and formal dresses for every occasion.",
    CategoryImg: "https://images.unsplash.com/photo-1566174053879-31528523f8ae?w=800",
  },
  {
    name: "Embroidery",
    description: "Intricate hand-embroidered and threadwork designer dresses.",
    CategoryImg: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800",
  },
  {
    name: "Casual",
    description: "Comfortable, stylish everyday lawn and cotton casual wear.",
    CategoryImg: "https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=800",
  },
];

async function main() {
  console.log("🌱 Seeding Categories...");

  const categoryMap = {};

  for (const cat of categoriesData) {
    let existing = await prisma.categories.findUnique({ where: { name: cat.name } });
    if (!existing) {
      existing = await prisma.categories.create({ data: cat });
      console.log(`  ➕ Created Category: ${cat.name}`);
    } else {
      console.log(`  ℹ️  Category exists: ${cat.name}`);
    }
    categoryMap[cat.name] = existing.id;
  }

  console.log("\n🌱 Seeding Sample Products...");

  const sampleProducts = [
    {
      name: "Embroidered Velvet Bridal Lehenga",
      title: "Royal Velvet Handcrafted Bridal Lehenga",
      description: "Exquisite hand-embroidery with zardozi and tilla work on pure velvet fabric.",
      price: 45000,
      Discount: 10,
      isTrending: true,
      productImg: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?w=800",
      CategoryId: categoryMap["Bridal"],
    },
    {
      name: "Crimson Zardozi Bridal Gharara",
      title: "Crimson Silk Bridal Gharara Set",
      description: "Traditional crimson bridal gharara featuring intricate dabka andgota work.",
      price: 52000,
      Discount: 5,
      isTrending: true,
      productImg: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=800",
      CategoryId: categoryMap["Bridal"],
    },
    {
      name: "Chiffon Party Anarkali Frock",
      title: "Gold Embellished Chiffon Party Frock",
      description: "Flowy chiffon anarkali with delicate sequin detailing, ideal for weddings and parties.",
      price: 18500,
      Discount: 15,
      isTrending: true,
      productImg: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=800",
      CategoryId: categoryMap["Party Wear"],
    },
    {
      name: "Hand-Embroidered Organza Suit",
      title: "Pastel Resham & Mirror Work Organza Dress",
      description: "Fine resham thread embroidery with mirror accents on sheer organza.",
      price: 14000,
      Discount: 10,
      isTrending: false,
      productImg: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800&q=80",
      CategoryId: categoryMap["Embroidery"],
    },
    {
      name: "Floral Printed Lawn Kurta Set",
      title: "Breathable Summer Floral Casual Kurta",
      description: "Lightweight pure lawn 2-piece kurta set designed for comfortable everyday wear.",
      price: 5500,
      Discount: 12,
      isTrending: false,
      productImg: "https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=800&q=80",
      CategoryId: categoryMap["Casual"],
    },

    // ─── Additional Bridal (9 more -> 11 total) ───────────────────────────────
    {
      name: "Maroon Kora Dabka Bridal Maxi",
      title: "Royal Maroon Kora & Dabka Bridal Gown",
      description: "Floor-length bridal maxi crafted in raw silk with traditional kora dabka handwork.",
      price: 65000,
      Discount: 8,
      isTrending: true,
      productImg: "https://images.unsplash.com/photo-1594552072238-b8a33785b261?w=800&item=b3",
      CategoryId: categoryMap["Bridal"],
    },
    {
      name: "Ivory Pearl Walima Bridal Dress",
      title: "Ivory & Silver Pearl Embellished Walima Gown",
      description: "Soft ivory net gown adorned with hand-stitched pearls, crystals, and silver naqshi.",
      price: 58000,
      Discount: 10,
      isTrending: true,
      productImg: "https://images.unsplash.com/photo-1519741497674-611481863552?w=800&item=b4",
      CategoryId: categoryMap["Bridal"],
    },
    {
      name: "Emerald Green Nikkah Sharara",
      title: "Emerald Banarasi & Kamdani Bridal Sharara",
      description: "Rich emerald green pure jamawar sharara paired with a heavily embellished organza dupatta.",
      price: 42000,
      Discount: 5,
      isTrending: false,
      productImg: "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=800&item=b5",
      CategoryId: categoryMap["Bridal"],
    },
    {
      name: "Rose Gold Champagne Bridal Lehenga",
      title: "Champagne Tissue Sequined Bridal Lehenga",
      description: "Modern rose-gold bridal lehenga with delicate French knots, cut-dana, and shimmer tulle.",
      price: 72000,
      Discount: 12,
      isTrending: true,
      productImg: "https://images.unsplash.com/photo-1522673607200-164d1b6ce486?w=800&item=b6",
      CategoryId: categoryMap["Bridal"],
    },
    {
      name: "Rust Orange Mehndi Lehenga Choli",
      title: "Vibrant Rust Gotta Patti Mehndi Lehenga",
      description: "Festive mehndi bridal lehenga featuring mirror work, gota patti, and multi-color borders.",
      price: 38000,
      Discount: 10,
      isTrending: false,
      productImg: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=800&item=b7",
      CategoryId: categoryMap["Bridal"],
    },
    {
      name: "Blush Pink Walima Tail Gown",
      title: "Blush Pink Trailing Net Bridal Gown",
      description: "Dreamy blush pink bridal gown with cathedral train and 3D floral applique work.",
      price: 68000,
      Discount: 7,
      isTrending: false,
      productImg: "https://images.unsplash.com/photo-1546193430-c2d207739ed7?w=800&item=b8",
      CategoryId: categoryMap["Bridal"],
    },
    {
      name: "Deep Red Velvet Baraat Peshwas",
      title: "Classic Red Velvet Bridal Peshwas",
      description: "Regal deep red micro-velvet peshwas finished with antique gold tilla and marori.",
      price: 55000,
      Discount: 10,
      isTrending: false,
      productImg: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?w=800&item=b9",
      CategoryId: categoryMap["Bridal"],
    },
    {
      name: "Golden Tissue Bridal Angrakha",
      title: "Heritage Gold Zari Bridal Angrakha",
      description: "Traditional flared angrakha in pure tissue silk with handcrafted sitara and mukesh.",
      price: 49000,
      Discount: 15,
      isTrending: false,
      productImg: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=800&item=b10",
      CategoryId: categoryMap["Bridal"],
    },
    {
      name: "Plum Wine Zardozi Bridal Set",
      title: "Plum Silk 3-Piece Bridal Ensemble",
      description: "Statement plum bridal ensemble with intricate gold zardozi sleeves and scalloped dupatta.",
      price: 61000,
      Discount: 10,
      isTrending: false,
      productImg: "https://images.unsplash.com/photo-1566174053879-31528523f8ae?w=800&item=b11",
      CategoryId: categoryMap["Bridal"],
    },

    // ─── Additional Party Wear (9 more -> 10 total) ───────────────────────────
    {
      name: "Midnight Blue Sequin Maxi Dress",
      title: "Midnight Blue Evening Sequin Gown",
      description: "Glamorous midnight blue chiffon evening gown with all-over tonal sequin work.",
      price: 16500,
      Discount: 10,
      isTrending: true,
      productImg: "https://images.unsplash.com/photo-1566174053879-31528523f8ae?w=800&item=p2",
      CategoryId: categoryMap["Party Wear"],
    },
    {
      name: "Emerald Silk Saree Gown",
      title: "Pre-Draped Emerald Satin Saree",
      description: "Effortless pre-draped emerald silk saree with beaded blouse for cocktail and dinner parties.",
      price: 22000,
      Discount: 12,
      isTrending: true,
      productImg: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800&item=p3",
      CategoryId: categoryMap["Party Wear"],
    },
    {
      name: "Black Velvet Gold Tilla Kurta",
      title: "Black Velvet Formal Party Suit",
      description: "Plush black velvet straight shirt with antique gold tilla neckline and organza dupatta.",
      price: 15500,
      Discount: 10,
      isTrending: false,
      productImg: "https://images.unsplash.com/photo-1539008835657-9e8e9680c956?w=800&item=p4",
      CategoryId: categoryMap["Party Wear"],
    },
    {
      name: "Lavender Organza Ruffle Frock",
      title: "Pastel Lavender Layered Party Frock",
      description: "Soft lavender organza frock with tiered ruffles and crystal-beaded bodice.",
      price: 14500,
      Discount: 8,
      isTrending: false,
      productImg: "https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=800&item=p5",
      CategoryId: categoryMap["Party Wear"],
    },
    {
      name: "Champagne Satin Pleated Gown",
      title: "Champagne Formal Pleated Maxi",
      description: "Sleek champagne satin maxi dress with pleated waist and delicate pearl straps.",
      price: 19000,
      Discount: 15,
      isTrending: false,
      productImg: "https://images.unsplash.com/photo-1518611012118-696072aa579a?w=800&item=p6",
      CategoryId: categoryMap["Party Wear"],
    },
    {
      name: "Teal Jamawar Gharara Set",
      title: "Teal Festive Jamawar Party Gharara",
      description: "Traditional teal jamawar gharara paired with a short gotta-trimmed chiffon kurti.",
      price: 21000,
      Discount: 10,
      isTrending: false,
      productImg: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=800&item=p7",
      CategoryId: categoryMap["Party Wear"],
    },
    {
      name: "Burgundy Chiffon Cape Dress",
      title: "Burgundy Embellished Cape Maxi",
      description: "Flowing burgundy chiffon dress with a sheer cape adorned in bronze beads.",
      price: 17500,
      Discount: 10,
      isTrending: false,
      productImg: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=800&item=p8",
      CategoryId: categoryMap["Party Wear"],
    },
    {
      name: "Silver Grey Net Peplum Lehenga",
      title: "Silver Grey Embroidered Peplum Set",
      description: "Chic silver-grey net peplum top paired with a flared silk lehenga skirt.",
      price: 24000,
      Discount: 12,
      isTrending: true,
      productImg: "https://images.unsplash.com/photo-1550639525-c97d455acf70?w=800&item=p9",
      CategoryId: categoryMap["Party Wear"],
    },
    {
      name: "Coral Silk Mirror Work Kaftan",
      title: "Coral Silk Festive Party Kaftan",
      description: "Breezy pure silk kaftan in vibrant coral with hand-stitched mirror work borders.",
      price: 13500,
      Discount: 10,
      isTrending: false,
      productImg: "https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=800&item=p10",
      CategoryId: categoryMap["Party Wear"],
    },

    // ─── Additional Embroidery (9 more -> 10 total) ───────────────────────────
    {
      name: "Chikankari White Cotton Kurta",
      title: "Lucknowi Chikankari Hand-Embroidered Suit",
      description: "Classic white cotton-net kurta with intricate shadow-work chikankari and lace trim.",
      price: 9500,
      Discount: 10,
      isTrending: true,
      productImg: "https://images.unsplash.com/photo-1585487000160-6ebcfceb0d03?w=800&item=e2",
      CategoryId: categoryMap["Embroidery"],
    },
    {
      name: "Phulkari Dupatta Silk Suit",
      title: "Traditional Phulkari Embroidered 3-Piece",
      description: "Raw silk kurta paired with a vibrant hand-stitched geometric phulkari dupatta.",
      price: 12500,
      Discount: 8,
      isTrending: false,
      productImg: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800&item=e3",
      CategoryId: categoryMap["Embroidery"],
    },
    {
      name: "Kashmiri Sozni Wool Shawl Suit",
      title: "Kashmiri Sozni Threadwork Winter Dress",
      description: "Warm karandi 3-piece suit featuring fine Kashmiri sozni floral embroidery.",
      price: 15000,
      Discount: 15,
      isTrending: true,
      productImg: "https://images.unsplash.com/photo-1590736969955-71bc94901144?w=800&item=e4",
      CategoryId: categoryMap["Embroidery"],
    },
    {
      name: "Sindhi Mirror Work Festive Kurti",
      title: "Handcrafted Sindhi Embroidery Kurti",
      description: "Richly embroidered cotton-silk kurti with authentic Sindhi mirror and threadwork.",
      price: 8200,
      Discount: 10,
      isTrending: false,
      productImg: "https://images.unsplash.com/photo-1567401893414-76b7b1e5a7a5?w=800&item=e5",
      CategoryId: categoryMap["Embroidery"],
    },
    {
      name: "Mint Green Resham Chiffon Suit",
      title: "Mint Floral Resham Embroidered Dress",
      description: "Delicate mint green chiffon 3-piece with pastel resham and mukesh detailing.",
      price: 13200,
      Discount: 12,
      isTrending: false,
      productImg: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&item=e6",
      CategoryId: categoryMap["Embroidery"],
    },
    {
      name: "Peach Aari Work Lawn 3-Piece",
      title: "Peach Aari Embroidered Luxury Lawn",
      description: "Premium Swiss voile lawn with intricate aari embroidery on front, sleeves, and daman.",
      price: 10800,
      Discount: 10,
      isTrending: false,
      productImg: "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=800&item=e7",
      CategoryId: categoryMap["Embroidery"],
    },
    {
      name: "Mustard Cross-Stitch Karandi Suit",
      title: "Mustard Tarkashi & Cross-Stitch Dress",
      description: "Earthy mustard karandi fabric accented with traditional cross-stitch and tarkashi borders.",
      price: 11500,
      Discount: 5,
      isTrending: false,
      productImg: "https://images.unsplash.com/photo-1509631179647-0177331693ae?w=800&item=e8",
      CategoryId: categoryMap["Embroidery"],
    },
    {
      name: "Ivory Cutwork Organza Ensemble",
      title: "Ivory Schiffli & Cutwork Organza Suit",
      description: "Elegant ivory organza shirt with laser cutwork embroidery and scalloped silk trousers.",
      price: 14800,
      Discount: 10,
      isTrending: true,
      productImg: "https://images.unsplash.com/photo-1485968579580-b6d095142e6e?w=800&item=e9",
      CategoryId: categoryMap["Embroidery"],
    },
    {
      name: "Navy Blue Zari Embroidered Tunic",
      title: "Navy Blue Zari Threadwork Tunic Set",
      description: "Deep navy raw silk tunic embellished with subtle gold and copper zari embroidery.",
      price: 12900,
      Discount: 10,
      isTrending: false,
      productImg: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&item=e10",
      CategoryId: categoryMap["Embroidery"],
    },

    // ─── Additional Casual (9 more -> 10 total) ───────────────────────────────
    {
      name: "Sky Blue Cotton Cambric Kurta",
      title: "Sky Blue Everyday Cambric Kurta",
      description: "Crisp sky blue cotton cambric straight kurta with subtle pintucks and wooden buttons.",
      price: 4200,
      Discount: 10,
      isTrending: false,
      productImg: "https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=800&item=c2",
      CategoryId: categoryMap["Casual"],
    },
    {
      name: "Olive Linen Co-Ord Set",
      title: "Olive Relaxed Linen 2-Piece Co-Ord",
      description: "Breathable olive linen shirt and wide-leg trouser set for effortless daily style.",
      price: 5800,
      Discount: 15,
      isTrending: true,
      productImg: "https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=800&item=c3",
      CategoryId: categoryMap["Casual"],
    },
    {
      name: "Pastel Pink Printed Lawn 3-Piece",
      title: "Soft Pink Digital Print Lawn Suit",
      description: "3-piece unstitched-style stitched lawn suit with chiffon dupatta in pastel pink.",
      price: 6200,
      Discount: 10,
      isTrending: false,
      productImg: "https://images.unsplash.com/photo-1485968579580-b6d095142e6e?w=800&item=c4",
      CategoryId: categoryMap["Casual"],
    },
    {
      name: "Beige Minimalist Cotton Tunic",
      title: "Beige A-Line Everyday Cotton Tunic",
      description: "Minimalist beige pure cotton A-line tunic with roll-up sleeves and side pockets.",
      price: 3900,
      Discount: 5,
      isTrending: false,
      productImg: "https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&item=c5",
      CategoryId: categoryMap["Casual"],
    },
    {
      name: "Yellow Block Print Summer Kurti",
      title: "Sunshine Yellow Block Print Kurti",
      description: "Cheerful mustard-yellow lawn kurti with traditional wooden block print motifs.",
      price: 4500,
      Discount: 12,
      isTrending: false,
      productImg: "https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=800&item=c6",
      CategoryId: categoryMap["Casual"],
    },
    {
      name: "Denim Blue Chambray Shirt Dress",
      title: "Chambray Belted Casual Midi Dress",
      description: "Soft chambray cotton midi dress with waist tie belt, perfect for daytime outings.",
      price: 5200,
      Discount: 10,
      isTrending: false,
      productImg: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&item=c7",
      CategoryId: categoryMap["Casual"],
    },
    {
      name: "Sage Green Khaddar Winter Suit",
      title: "Sage Green Soft Khaddar 2-Piece",
      description: "Cozy sage green winter khaddar shirt and trouser set for cool weather.",
      price: 6500,
      Discount: 10,
      isTrending: false,
      productImg: "https://images.unsplash.com/photo-1509631179647-0177331693ae?w=800&item=c8",
      CategoryId: categoryMap["Casual"],
    },
    {
      name: "Polka Dot Georgette Casual Maxi",
      title: "Classic Polka Dot Flowy Midi",
      description: "Lightweight polka dot georgette dress with flutter sleeves and comfortable lining.",
      price: 4900,
      Discount: 8,
      isTrending: false,
      productImg: "https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=800&item=c9",
      CategoryId: categoryMap["Casual"],
    },
    {
      name: "Maroon Striped Viscose Kurta",
      title: "Maroon & Cream Striped Daily Kurta",
      description: "Soft viscose striped kurta with mandarin collar, ideal for university and office wear.",
      price: 4100,
      Discount: 10,
      isTrending: false,
      productImg: "https://images.unsplash.com/photo-1539008835657-9e8e9680c956?w=800&item=c10",
      CategoryId: categoryMap["Casual"],
    },
  ];

  for (const prod of sampleProducts) {
    if (!prod.CategoryId) continue;
    const existing = await prisma.products.findFirst({ where: { name: prod.name } });
    if (!existing) {
      await prisma.products.create({ data: prod });
      console.log(`  ➕ Created Product: ${prod.name}`);
    } else {
      console.log(`  ℹ️  Product exists: ${prod.name}`);
    }
  }

  console.log("\n✅ Seeding complete!");
}

main()
  .catch((e) => {
    console.error("❌ Seeding error:", e.message);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

