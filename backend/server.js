import "dotenv/config";
import app from "./app.js";
import http from "http";
import prisma from "./config/db.js";
import redis from "./config/redisClients.js";
import { initializeElasticsearch } from "./services/startupService.js";
import { captureException } from "./utils/errorTracker.js";
import { startAbandonedCartScheduler } from "./controllers/abandonedCartController.js";
import { fastCacheSet } from "./utils/fastCache.js";
import {
  getAllCategoriesService,
  getAllProductsService,
  getNewArrivalsService,
  getTrendingProductsService,
  getTopDiscountedProductsService,
} from "./services/CustomerServives.js";
import "./workers/emailWorker.js";





const PORT = process.env.PORT || 8001;

const server = http.createServer(app);




const checkRedisConnection = () => {
  if (redis.status === 'ready') {
    console.log('✅ Redis is conneced and ready');
    return true;
  } else {
    console.log(`ℹ️  Redis status: ${redis.status} (fallback active)`);
    return false;
  }
};


server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  checkRedisConnection();
  prisma.$connect()
    .then(() => {
      console.log("✅ Database connected successfully");
      // Pre-warm storefront & catalog caches in background so first visitor gets instant JSON
      Promise.all([
        getAllCategoriesService(),
        getNewArrivalsService(),
        getTrendingProductsService(),
        getTopDiscountedProductsService(),
        getAllProductsService(),
      ])
        .then(([categories, newArrivals, trending, topDiscounted, allProducts]) => {
          const homePayload = { categories, newArrivals, trending, topDiscounted };
          fastCacheSet("storefront:home", homePayload, 600_000);
          fastCacheSet("categories:all", categories, 600_000);
          fastCacheSet("products:new-arrivals", newArrivals, 600_000);
          fastCacheSet("products:trending", trending, 600_000);
          fastCacheSet("products:top-discounted", topDiscounted, 600_000);
          fastCacheSet("products:all", allProducts, 600_000);
          redis.set("storefront:home", JSON.stringify(homePayload), "EX", 1800).catch(() => {});
          redis.set("products:all", JSON.stringify(allProducts), "EX", 1800).catch(() => {});
          console.log("⚡ Storefront & product caches pre-warmed");
        })
        .catch(() => {});
    })
    .catch((err) => console.error("❌ Database connection failed! Please check your DATABASE_URL in .env:", err.message));
  initializeElasticsearch().catch((err) => {
    console.warn("⚠️  Elasticsearch / DB sync skipped:", err.message);
  });
  startAbandonedCartScheduler();
});

process.on("unhandledRejection", (reason) => {
  captureException(reason, { source: "unhandledRejection" });
});

process.on("uncaughtException", (err) => {
  captureException(err, { source: "uncaughtException" });
});