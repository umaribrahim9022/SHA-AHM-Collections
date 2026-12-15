import { ChatGroq } from "@langchain/groq";

let groq = null;

if (process.env.GROQ_API_KEY) {
  groq = new ChatGroq({
    apiKey: process.env.GROQ_API_KEY,
    model: "openai/gpt-oss-120b",
    temperature: 0,
  });
} else {
  console.warn("⚠️  GROQ_API_KEY not set — AI features disabled");
}

export default groq;