import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

function createFallbackReply(messages) {
  const lastUserMessage = Array.isArray(messages)
    ? [...messages].reverse().find((message) => message?.role === "user")?.content || ""
    : "";

  const lowerMessage = lastUserMessage.toLowerCase();

  if (lowerMessage.includes("weather") || lowerMessage.includes("rain")) {
    return "I can still help with general farming guidance. For weather-related decisions, please check your local forecast and soil conditions before planting or spraying.";
  }

  if (lowerMessage.includes("pest") || lowerMessage.includes("disease")) {
    return "For pest or disease concerns, inspect the crop closely and consider contacting a local agriculture extension office for the right treatment advice.";
  }

  return "I’m running in local fallback mode because the AI service is unavailable right now. I can still help with general agriculture advice such as crop selection, irrigation, pests, and soil care.";
}

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// Route to serve chatbot.html at root
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "chatbot.html"));
});

// API endpoint to proxy OpenRouter chat completions safely
app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Invalid request. 'messages' array is required." });
    }

    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      console.warn("OPENROUTER_API_KEY is missing, returning a local fallback reply.");
      return res.json({
        choices: [
          {
            message: {
              role: "assistant",
              content: createFallbackReply(messages)
            }
          }
        ],
        fallback: true
      });
    }

    // Call OpenRouter API
    const openRouterResponse = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost:3000",
        "X-Title": "AgriChatbot Local Server"
      },
      body: JSON.stringify({
        model: "openai/gpt-4o-mini",
        messages: messages
      })
    });

    if (!openRouterResponse.ok) {
      const errorText = await openRouterResponse.text();
      console.error(`OpenRouter error status: ${openRouterResponse.status}`, errorText);
      return res.json({
        choices: [
          {
            message: {
              role: "assistant",
              content: createFallbackReply(messages)
            }
          }
        ],
        fallback: true,
        upstreamError: errorText
      });
    }

    const data = await openRouterResponse.json();
    return res.json(data);
  } catch (error) {
    console.error("Internal Server Error in /api/chat:", error);
    return res.status(500).json({ error: "Internal Server Error occurred on the proxy server." });
  }
});

// Export app for testing
export { app };

// Start server only if run directly (not imported as a module in tests)
const isMain = process.argv[1] && (process.argv[1].endsWith("server.js") || process.argv[1].endsWith("server"));
if (isMain) {
  app.listen(PORT, () => {
    console.log(`🚀 Chatbot server running at http://localhost:${PORT}`);
  });
}
