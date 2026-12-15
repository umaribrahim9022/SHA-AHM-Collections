import elasticClient from "../config/elasticsearch.js";

const PRODUCT_INDEX = "products"

export const checkElasticsearchConnection = async () => {
  try {
    await elasticClient.info();

    console.log("✅ Elasticsearch connected");
  } catch (error) {
    console.error(
      "❌ Elasticsearch connection faile:",
      error.message
    );

    throw error;
  }
};


export const syncAllProductsToElasticsearch = async (products) => {
  try {
    if (!products || products.length === 0) {
      console.log("ℹ️ No products found to sync");
      return;
    }

    const operations = [];

    for (const product of products) {
      operations.push({
        index: {
          _index: PRODUCT_INDEX,
          _id: String(product.id),
        },
      });

      operations.push({
        id: product.id,
        name: product.name,
        title: product.title,
        description: product.description,
        categoryId: product.categoryId,
        price: Number(product.price),
        productImg: product.productImg,
      });
    }

    const response = await elasticClient.bulk({
      operations,
      refresh: true,
    });

    if (response.errors) {
      console.error(
        "❌ Some products failed to index"
      );

      console.error(response.items);
    } else {
      console.log(
        `✅ ${products.length} products synced to Elasticsearch`
      );
    }
  } catch (error) {
    console.error(
      "❌ Error syncing products to Elasticsearch:",
      error
    );

    throw error;
  }
};


// ==========================================
// CREATE PRODUCTS INDEX
// ==========================================

export const createProductIndex = async () => {
  try {
    const exists = await elasticClient.indices.exists({
      index: PRODUCT_INDEX,
    });

    if (exists) {
      console.log(
        `ℹ️ Elasticsearch index "${PRODUCT_INDEX}" already exists`
      );

      return;
    }

    await elasticClient.indices.create({
      index: PRODUCT_INDEX,

      mappings: {
        properties: {
          id: {
            type: "keyword",
          },

          name: {
            type: "text",
          },

          title: {
            type: "text",
          },

          description: {
            type: "text",
          },

          CategoryId: {
            type: "keyword",
          },

          category: {
            properties: {
              name: {
                type: "keyword",
              },
            },
          },

          price: {
            type: "double",
          },

          Discount: {
            type: "double",
          },

          createdAt: {
            type: "date",
          },

          productImg: {
            type: "keyword",
            index: false,
          },
        },
      },
    });

    console.log(
      `✅ Elasticsearch index "${PRODUCT_INDEX}" created`
    );
  } catch (error) {
    console.error(
      "❌ Error creating product index:",
      error.message
    );

    throw error;
  }
};

// ==========================================
// INDEX ONE PRODUCT
// ==========================================

export const indexProduct = async (product) => {
  try {
    await elasticClient.index({
      index: PRODUCT_INDEX,

      id: String(product.id),

      document: {
        id: product.id,
        name: product.name,
        title: product.title,
        description: product.description,
        categoryId: product.categoryId,
        price: Number(product.price),
        productImg: product.productImg,
      },
    });

    console.log(
      `✅ Product ${product.id} indexed`
    );
  } catch (error) {
    console.error(
      "❌ Error indexing product:",
      error.message
    );

    throw error;
  }
};


// ==========================================
// INDEX ALL PRODUCTS
// ==========================================

export const indexAllProducts = async (products) => {
  try {
    if (!products || products.length === 0) {
      console.log("ℹ️ No products to index");

      return;
    }

    const operations = [];

    for (const product of products) {
      operations.push({
        index: {
          _index: PRODUCT_INDEX,
          _id: String(product.id),
        },
      });

      operations.push({
        id: product.id,
        name: product.name,
        title: product.title,
        description: product.description,
        categoryId: product.categoryId,
        price: Number(product.price),
        productImg: product.productImg,
      });
    }

    const response = await elasticClient.bulk({
      operations,
      refresh: true,
    });

    if (response.errors) {
      console.error(response.errors);

      console.error(response.items);

      return;
    }

    console.log(
      `✅ ${products.length} products indexed`
    );
  } catch (error) {
    console.error(
      "❌ Error indexing all products:",
      error.message
    );

    throw error;
  }
};


// ==========================================
// SEARCH PRODUCTS
// ==========================================

export const searchProducts = async (searchTerm) => {
  try {
    const response = await elasticClient.search({
      index: PRODUCT_INDEX,

      query: {
        bool: {
          should: [
            {
              multi_match: {
                query: searchTerm,
                fields: [
                  "name^4",
                  "title^3",
                  "description",
                ],
                fuzziness: "AUTO",
              },
            },
            {
              multi_match: {
                query: searchTerm,
                fields: [
                  "name^4",
                  "title^3",
                ],
                type: "phrase_prefix",
              },
            },
          ],
          minimum_should_match: 1,
        },
      },

      size: 20,
    });

    return response.hits.hits.map((hit) => hit._source);
  } catch (error) {
    console.error(
      "❌ Elasticsearch search error:",
      error.message
    );

    throw error;
  }
};


// ==========================================
// DELETE PRODUCT
// ==========================================

export const deleteProduct = async (productId) => {
  try {
    await elasticClient.delete({
      index: PRODUCT_INDEX,
      id: String(productId),
    });

    console.log(
      `✅ Product ${productId} deleted from Elasticsearch`
    );
  } catch (error) {
    console.error(
      "❌ Error deleting product:",
      error.message
    );

    throw error;
  }
};


// ==========================================
// UPDATE PRODUCT
// ==========================================

export const updateProduct = async (product) => {
  await indexProduct(product);
};