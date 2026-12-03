# Zuno AI

**Zuno AI** is a focused AI website and web-app creator, supported by an integrated chat assistant.

The application is built with React, TypeScript and Vite, and deployed on Vercel with serverless AI routes.

## Product capabilities

- **Website creation:** turn a written brief into a responsive website or web app.
- **Build workspace:** refine a generated project through chat, inspect its live preview, and edit HTML, CSS and JavaScript.
- **Chat & Think:** ask questions, analyze supported image and code attachments, plan a website, and get technical help.
- **Projects:** save, reopen, rename, star and delete website projects.
- **Admin controls:** manage server-side AI provider configuration without exposing API keys to the browser.

Zuno is intentionally focused on website creation. Standalone image generation, 3D scenes and games are not part of the current product.

## Private design intelligence

Website builds can receive an additional private instruction from `ZUNO_DESIGN_INTELLIGENCE_PROMPT`. It is read by the server only and is not returned to the browser. Configure it in Vercel Project Settings → Environment Variables. Never commit private prompts, asset URLs or credentials.

The website builder can use approved visual assets from Zuno's Supabase asset library. It must not invent image URLs or claim an asset exists when it is not available.

## Local development

```bash
npm install
npm run dev
```

## Vercel deployment

1. Import the repository into Vercel with the Vite framework preset.
2. Use `npm run build` as the build command and `dist` as the output directory.
3. Configure the server-side environment variables required by the AI provider and admin controls, including `GEMINI_API_KEY`, `GROQ_API_KEY` or `OPENROUTER_API_KEY`, and `ZUNO_ADMIN_PASSWORD`.

The deployed product is named **Zuno**. The GitHub repository name is **Craftable**.
