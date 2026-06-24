import test from "node:test";
import assert from "node:assert";
import { app } from "./server.js";

// Helper to start the server on a random (ephemeral) port for integration tests
function startServer() {
  return new Promise((resolve, reject) => {
    const server = app.listen(0, (err) => {
      if (err) return reject(err);
      const port = server.address().port;
      resolve({ server, port });
    });
  });
}

test("Server Integration Tests", async (t) => {
  const { server, port } = await startServer();
  const baseUrl = `http://localhost:${port}`;

  // Save the original fetch and environment variable so we can restore them later
  const originalFetch = globalThis.fetch;
  const originalApiKey = process.env.OPENROUTER_API_KEY;

  t.after(() => {
    // Clean up server and restore original state after all tests
    server.close();
    globalThis.fetch = originalFetch;
    process.env.OPENROUTER_API_KEY = originalApiKey;
  });

  await t.test("GET / should serve chatbot.html with status 200", async () => {
    const res = await fetch(`${baseUrl}/`);
    assert.strictEqual(res.status, 200);
    const text = await res.text();
    assert.match(text, /<title>Customer AI Chatbot<\/title>/i);
  });

  await t.test("POST /api/chat should return 400 when messages array is missing", async () => {
    const res = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({})
    });
    assert.strictEqual(res.status, 400);
    const data = await res.json();
    assert.strictEqual(data.error, "Invalid request. 'messages' array is required.");
  });

  await t.test("POST /api/chat should return 400 when messages is not an array", async () => {
    const res = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: "hello" })
    });
    assert.strictEqual(res.status, 400);
    const data = await res.json();
    assert.strictEqual(data.error, "Invalid request. 'messages' array is required.");
  });

  await t.test("POST /api/chat should return a fallback reply when OPENROUTER_API_KEY is not set", async () => {
    delete process.env.OPENROUTER_API_KEY;

    const res = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: [{ role: "user", content: "hello" }] })
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.ok(data.choices);
    assert.match(data.choices[0].message.content, /fallback|agriculture|farming|crop/i);

    process.env.OPENROUTER_API_KEY = originalApiKey;
  });

  await t.test("POST /api/chat should return a fallback reply when the upstream model fails", async () => {
    process.env.OPENROUTER_API_KEY = "mock-api-key";

    globalThis.fetch = async (url, options) => {
      if (url === "https://openrouter.ai/api/v1/chat/completions") {
        return {
          ok: false,
          status: 404,
          statusText: "Not Found",
          text: async () => JSON.stringify({ error: { message: "Model unavailable" } })
        };
      }

      return originalFetch(url, options);
    };

    const res = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: [{ role: "user", content: "hello" }] })
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.ok(data.choices);
    assert.match(data.choices[0].message.content, /fallback|agriculture|farming|crop/i);
  });

  await t.test("POST /api/chat should return completion from OpenRouter when API key is set", async () => {
    process.env.OPENROUTER_API_KEY = "mock-api-key";

    // Mock global fetch to intercept request to OpenRouter
    globalThis.fetch = async (url, options) => {
      // If it's the server making request to OpenRouter
      if (url === "https://openrouter.ai/api/v1/chat/completions") {
        assert.strictEqual(options.method, "POST");
        assert.strictEqual(options.headers["Authorization"], "Bearer mock-api-key");
        
        return {
          ok: true,
          status: 200,
          json: async () => ({
            choices: [
              {
                message: {
                  role: "assistant",
                  content: "This is a mocked response about rice cultivation."
                }
              }
            ]
          })
        };
      }
      // Fallback for local HTTP request from our test to local server
      return originalFetch(url, options);
    };

    const res = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: [{ role: "user", content: "Tell me about rice." }] })
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.ok(data.choices);
    assert.strictEqual(data.choices[0].message.content, "This is a mocked response about rice cultivation.");
  });
});
