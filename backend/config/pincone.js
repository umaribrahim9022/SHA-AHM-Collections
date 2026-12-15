import { Pinecone } from "@pinecone-database/pinecone";

let pinecone = null;
let pineconeIndex = null;

if (process.env.PINECONE_API_KEY) {
  pinecone = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
  pineconeIndex = pinecone.index(process.env.PINECONE_INDEX_NAME);
} else {
  console.warn("⚠️  PINECONE_API_KEY not set — Pinecone features disabled");
}

export { pinecone, pineconeIndex };