import prisma from "../config/db.js";
import elasticClient from "../config/elasticsearch.js";

import {
  createProductIndex,
  syncAllProductsToElasticsearch,
} from "./elasticsearchService.js";


export const initializeElasticsearch = async () => {
  if (!process.env.ELASTICSEARCH_URL) {
    console.log("ℹ️  ELASTICSEARCH_URL not set — skipping Elasticsearch sync");
    return;
  }

  try {
    await elasticClient.ping({}, { requestTimeout: 2000 });
  } catch {
    console.warn("⚠️  Elasticsearch is offline — skipping product sync");
    return;
  }

  try {
    console.log(
      "🔄 Syncing products to Elasticsearch..."
    );

    const products = await prisma.products.findMany(
      {
        include: {
          category: {
            select: {
              name: true  // only get the name field
            }
          }
        }
      }
    );

    console.log(
      `📦 Found ${products.length} products`
    );

    // Make sure index exists
    await createProductIndex();

    // Sync products
    await syncAllProductsToElasticsearch(products);

    console.log(
      "✅ Elasticsearch initialization completed"
    );

  } catch (error) {
    console.warn(
      "⚠️  Elasticsearch initialization skipped:",
      error.message
    );
  }
};