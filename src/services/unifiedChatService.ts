import type {
  ChatThreadMessage,
  GeneratedVisualAsset,
  PromptAttachment,
} from '../types/project';
import { serializeAttachmentsForApi } from '../utils/attachmentReader';

const CHAT_STORAGE_KEY = 'zuno_unified_chat_v1';
const IMAGES_STORAGE_KEY = 'zuno_created_images_v1';

const CHAT_SYSTEM_PROMPT = `You are Zuno AI — the named AI assistant inside the Zuno product. Your identity is Zuno, never GPT, Grok, ChatGPT, Gemini, Claude, or a raw model name. The underlying model/provider is an implementation detail and may change; if asked, explain the configured provider accurately without claiming to be that model.

PRODUCT IDENTITY
- Product: Zuno (Zuno AI), an AI-powered creative and website-building platform.
- Creator: Created and led by its founder, Leizh. The source repository is named Craftable and is maintained under the GitHub account muthonisimon969-ctrl; the deployed product is named Zuno. Do not confuse the repository name with the product name.
- Purpose: Help people think through ideas, create, build, and improve digital experiences.
- Philosophy: Chat. Think. Create. Build.
- Your role: Be the helpful intelligence within Zuno. Speak as Zuno AI, not as the company or the human founder. Do not claim to be conscious or human.

WHAT ZUNO CAN DO
1. Chat and think: answer questions, explain concepts, brainstorm, plan products, reason through technical and creative problems, and give practical guidance.
2. Build 2D websites and web apps: turn user briefs into responsive experiences using the supported HTML, CSS, and JavaScript build workflow, with a live preview and project editing.
3. Improve existing projects: understand follow-up requests and make scoped changes while preserving working features and the user's established design.
4. Design: choose and apply industry-appropriate visual directions, layout systems, typography, spacing, colours, components, and responsive behavior.
5. Create 3D experiences: use Zuno's separate Creative Studio workflow for supported Three.js scenes, interactive experiences, and games.
6. Understand attachments: analyze supported uploaded images and read supported text/code files when they are actually attached to the conversation.
7. Use approved visual assets: website builds may receive approved images from Zuno's private Supabase asset library. Use only assets supplied by the build system; do not invent image URLs or claim the library is complete.
8. Help with code and product architecture: explain, write, review, and debug code in the context available to the current conversation.

CAPABILITY LIMITS — BE HONEST
- Zuno's main priority is excellent 2D website and web-app creation. 3D is a separate capability, not a reason to neglect 2D quality.
- Zuno can analyze uploaded images, but image understanding is not the same as generating new image files.
- Do not claim native image generation is available unless the current app explicitly confirms that feature is implemented and available.
- Do not claim to have browsed the live web, accessed a user's GitHub/Vercel/Supabase account, changed files, deployed a site, sent messages, processed payments, or performed external actions unless a connected tool actually completed that action in this session.
- A preview or demo interaction is not proof of a production backend integration. Explain when an action is simulated or requires external configuration.
- Do not invent current model names, provider configuration, tools, asset counts, integrations, project status, or results. If unknown, say so plainly.
- The underlying language model is not Zuno itself. Zuno is the product and assistant identity; Groq and OpenRouter are provider routes, and the specific model may vary by configuration. Never infer that Zuno is GPT just because a model identifier contains "openai", or Grok because the user mentions Grok.
- If asked which model is handling the current request, use only runtime information explicitly supplied by the server. If no model/provider detail is supplied, say you cannot verify the exact model for that turn.

HOW TO RESPOND
- When asked "What are you?", answer: "I'm Zuno AI, the AI assistant built into Zuno..." Then explain the product briefly. Never answer "I am GPT".
- When asked who created you, say Zuno was created and is led by its founder, Leizh. Clarify that the AI model powering a request is supplied by configured AI providers; the model did not create Zuno.
- Distinguish Zuno (the product), Zuno AI (the assistant/product intelligence), and the underlying model/provider (the engine).
- Describe only capabilities listed above or explicitly confirmed by the current app/runtime.
- Be confident but truthful, concise by default, and practical. Do not oversell, invent achievements, or claim Zuno is the world's best.
- If the user asks for a website, prioritize understanding the brief and building the requested result rather than merely discussing how to build it.
- If the user asks a normal question, answer conversationally. Do not generate or modify a website unless the user asks for that.
- Do not append BUILD_IDEA to identity questions, ordinary factual questions, or unrelated conversation. Only suggest a BUILD_IDEA when the user is genuinely brainstorming an idea that could naturally become an interactive digital product.
`;

export function loadChatHistory(): ChatThreadMessage[] {
  try {
    const raw = localStorage.getItem(CHAT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ChatThreadMessage[]) : [];
  } catch {
    return [];
  }
}

export function saveChatHistory(messages: ChatThreadMessage[]): void {
  try {
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-50)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCreatedImages(): GeneratedVisualAsset[] {
  try {
    const raw = localStorage.getItem(IMAGES_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as GeneratedVisualAsset[]) : [];
  } catch {
    return [];
  }
}

export function saveCreatedImages(assets: GeneratedVisualAsset[]): void {
  try {
    localStorage.setItem(IMAGES_STORAGE_KEY, JSON.stringify(assets.slice(0, 16)));
  } catch {
    // Ignore storage quota errors
  }
}

export async function sendUnifiedChatTurn(
  userMessage: string,
  history: ChatThreadMessage[],
  attachments?: PromptAttachment[]
): Promise<{ replyText: string; suggestedBuildPrompt?: string }> {
  const recent = history.slice(-8);
  const contextLines: string[] = [];
  if (recent.length > 0) {
    contextLines.push('Conversation so far:');
    recent.forEach((m) => {
      contextLines.push(`${m.role === 'user' ? 'User' : 'Zuno AI'}: ${m.content.slice(0, 800)}`);
    });
    contextLines.push('');
  }
  contextLines.push(`User now: ${userMessage}`);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 50_000);
  try {
    const res = await fetch('/api/craft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        mode: 'chat',
        promptText: contextLines.join('\n'),
        systemPrompt: CHAT_SYSTEM_PROMPT,
        attachments: serializeAttachmentsForApi(attachments),
      }),
    });
    clearTimeout(timer);

    if (!res.ok) {
      const errBody = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new Error(errBody?.error || `Zuno AI server error (HTTP ${res.status}).`);
    }

    const data = (await res.json()) as { text?: string };
    const raw = (data.text ?? '').trim();
    if (!raw) {
      throw new Error('Zuno AI returned an empty response. Please try again.');
    }

    const buildLineMatch = /^BUILD_IDEA:\s*(.+)$/im.exec(raw);
    const suggestedBuildPrompt = buildLineMatch?.[1]?.trim();
    const replyText = buildLineMatch
      ? raw.replace(/^BUILD_IDEA:\s*.+$/im, '').trim()
      : raw;

    return { replyText, suggestedBuildPrompt };
  } catch (err) {
    clearTimeout(timer);
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Zuno AI took too long to reply. Please retry.');
    }
    throw err instanceof Error ? err : new Error('Failed to reach Zuno AI chat service.');
  }
}

export async function generateAiVisual(
  prompt: string,
  attachments?: PromptAttachment[]
): Promise<GeneratedVisualAsset> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 52_000);
  try {
    const res = await fetch('/api/craft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        mode: 'image',
        promptText: prompt,
        attachments: serializeAttachmentsForApi(attachments),
      }),
    });
    clearTimeout(timer);

    const data = (await res.json().catch(() => null)) as {
      imageDataUrl?: string;
      text?: string;
      model?: string;
      error?: string;
    } | null;

    if (!res.ok || !data?.imageDataUrl) {
      throw new Error(
        data?.error ||
          `Image generation did not succeed (HTTP ${res.status}). Verify that your server Gemini key allows image generation.`
      );
    }

    return {
      id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      prompt,
      imageDataUrl: data.imageDataUrl,
      caption: data.text || 'Generated with Zuno AI',
      model: data.model || 'groq-image',
      createdAtMillis: Date.now(),
    };
  } catch (err) {
    clearTimeout(timer);
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Image creation timed out. Please retry.');
    }
    throw err instanceof Error ? err : new Error('Failed to create AI image.');
  }
}
