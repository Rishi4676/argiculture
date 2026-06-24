# API Chatbot

A simple Node.js + Express chatbot that serves a frontend and proxies chat requests to OpenRouter.

## Features
- Local chat UI in the browser
- Express server with a `/api/chat` endpoint
- Fallback reply when the AI provider is unavailable

## Run locally
1. Install dependencies:
   ```bash
   npm install
   ```
2. Create a `.env` file from `.env.example` and add your OpenRouter API key.
3. Start the server:
   ```bash
   node server.js
   ```
4. Open http://localhost:3000

## Test
```bash
npm test
```

## Deploy to GitHub
1. Create a new repository on GitHub.
2. Run:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin <your-github-repo-url>
   git push -u origin main
   ```

## Deploy to a hosting service
This app is ready to be deployed to services like Render, Railway, or Fly.io.
