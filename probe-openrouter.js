import dotenv from 'dotenv';
dotenv.config();

const models = [
  'openai/gpt-4o-mini',
  'meta-llama/llama-3.1-8b-instruct:free',
  'deepseek/deepseek-chat:free',
  'google/gemini-2.0-flash-exp:free'
];

for (const model of models) {
  try {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:3000',
        'X-Title': 'AgriChatbot Local Server'
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: 'Say hi in one word.' }]
      })
    });

    const text = await res.text();
    console.log(model, res.status, text.slice(0, 250));
  } catch (error) {
    console.log(model, 'ERR', error.message);
  }
}
