import express from 'express';
import serverless from 'serverless-http';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, '..')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'chatbot.html'));
});

app.post('/api/chat', async (req, res) => {
  try {
    const { messages } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Invalid request. 'messages' array is required." });
    }

    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      return res.json({
        choices: [{ message: { role: 'assistant', content: 'I’m running in fallback mode because the AI service is not configured.' } }],
        fallback: true
      });
    }

    const openRouterResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://your-vercel-app.vercel.app',
        'X-Title': 'AgriChatbot Vercel App'
      },
      body: JSON.stringify({
        model: 'openai/gpt-4o-mini',
        messages
      })
    });

    if (!openRouterResponse.ok) {
      const errorText = await openRouterResponse.text();
      return res.json({
        choices: [{ message: { role: 'assistant', content: 'The AI service is temporarily unavailable. Please try again shortly.' } }],
        fallback: true,
        upstreamError: errorText
      });
    }

    const data = await openRouterResponse.json();
    return res.json(data);
  } catch (error) {
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

export const handler = serverless(app);
