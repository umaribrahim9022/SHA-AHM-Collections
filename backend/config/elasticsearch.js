import { Client } from "@elastic/elasticsearch";
import "dotenv/config";

const auth = process.env.ELASTICSEARCH_API_KEY
  ? { apiKey: process.env.ELASTICSEARCH_API_KEY }
  : process.env.ELASTICSEARCH_PASSWORD
    ? {
        username: process.env.ELASTICSEARCH_USERNAME || "elastic",
        password: process.env.ELASTICSEARCH_PASSWORD,
      }
    : undefined;

const elasticClient = new Client({
  node: process.env.ELASTICSEARCH_URL || "http://localhost:9200",
  compatibilityMode: true,
  apiVersion: '8',
  requestTimeout: 30000,
  maxRetries: 3,
  ...(auth ? { auth } : {}),
});

export default elasticClient;