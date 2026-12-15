import { chat, indexAllProducts } from "../services/chatbotServices.js";

export const indexProducts = async (req, res) => {
  try {
    const result = await indexAllProducts();

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Pinecone indexing error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to index products",
      error: error.message,
    });
  }
};


export const chatbot = async (req, res) => {

    try {

        const { message, language = "ur-PK" } = req.body;

        if (!message) {
            return res.status(400).json({
                success: false,
                message: "Message is required",
            });
        }

        const result = await chat(message, language);

        return res.status(200).json({
            success: true,
            message: result.response,
            products: result.products,
        });

    } catch (error) {

        console.error("Chatbot error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong",
        });
    }
};

