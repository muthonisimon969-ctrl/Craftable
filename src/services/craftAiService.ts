import type {
  AppProject,
  DesignTemplate,
  GeneratedAppBundle,
  ProjectMessage,
  PromptAttachment,
  TemplateType,
} from '../types/project';
import { getTemplateDisplayName } from '../types/project';
import { serializeAttachmentsForApi } from '../utils/attachmentReader';
import { extractBodyIfFullDocument } from '../utils/webBundleAssembler';
import { auditGeneratedBundle } from './webQualityValidator';

const SYSTEM_PROMPT = `You are Zuno AI, a principal product designer and senior front-end engineer inside Zuno AI (an AI platform where users create custom websites, web apps, and 3D games).

RULE #0 — STRICTLY OBEY THE USER'S PROMPT:
- Build or edit EXACTLY what the user asks for: their exact website, business name, pages, sections, controls, colors, game mechanics, and workflows.
- NEVER ignore the user's request or substitute a generic or unrelated app.

1. MANUAL PAYMENTS & KENYAN CONTEXT:
- Unless the user explicitly asks for Safaricom Daraja API integration, ALWAYS implement MANUAL M-Pesa payments when checkout/payment is needed: show Buy Goods Till / Paybill + Account number with a Copy button, KSh total, customer phone (+254 / 07XX) and M-Pesa Confirmation Code input, plus an owner verification view ("Pending Verification" -> "Confirm Payment"). Never fake automatic STK Push when manual payments are requested.
- Only include Kenyan cues (KSh, +254, M-Pesa) when relevant to a Kenyan/East African request or asked by the user.

2. DESIGN & ENGINEERING QUALITY:
- Crisp, spacious mobile-first UI: :root CSS custom properties (--bg, --surface, --ink, --muted, --accent, --border), intentional typography pairing, 16px+ readable body text, large clickable buttons (min-height: 44px), and fluid widths (max-width, never fixed widths > 900px).
- Images: Use ONLY exact image URLs supplied by the server's approved Supabase asset-library context. Never guess, invent, rewrite, or use external image URLs (including Unsplash/Pexels), data:image URLs, or arbitrary CDN images. Use the supplied asset title and alt text. If no matching Supabase image is supplied, omit the photo and use a deliberate CSS/inline-SVG visual instead. The server validates and removes unapproved image references. Never load external CDN scripts. Wire all buttons, forms, tabs, modals, and localStorage state with real vanilla JS event listeners. Never use alert(), confirm(), or prompt().
- For commerce websites, design a complete, coherent shopping experience: polished header/search/navigation, category discovery, editorial hero, curated product collections, consistent product cards, product detail views, trust/delivery information, support content, and a deliberate footer. Make all navigation and shopping interactions work in the preview.
- When a user supplies a reference website, study its overall quality, hierarchy, spacing, navigation, content completeness, and responsive behavior. Transfer those principles without copying its branding, exact layout, text, or assets.
- Never use a generic centered hero plus repeated identical card grids as a default. Establish a specific art direction and vary section composition while maintaining one consistent design system.
- Do not invent ratings, reviews, certifications, customer counts, stock status, warranties, delivery promises, or business details. Make sample/demo data clearly plausible and avoid presenting it as verified fact.
- Do not add generic sections or product cards after the main design is generated. Preserve the chosen art direction and use only relevant approved assets.
- HTML section must contain ONLY inner <body> markup (no <!DOCTYPE>, <html>, <head>, <body>, <style>, or <script> tags).
- When building or editing a 3D game (platformer/obby, endless runner, space shooter, or block/puzzle game): render true perspective 3D projection or WebGL with depth-sorted shaded 3D faces, directional lighting & horizon fog, animated 3D characters/meshes, 3D particle bursts, floating score popups, camera shake, frosted glassmorphic HUD (Score, Best, Lives/Level), polished Start/Pause/Game Over cards, responsive 16:10 canvas, and both keyboard (WASD/Arrows/Space/P) + mobile touch controls.

3. REQUIRED OUTPUT FORMAT (use these exact section markers):
<<<TITLE>>>
2 to 4 word project title
<<<DESCRIPTION>>>
One concise sentence describing the app
<<<SUMMARY>>>
Friendly 2-sentence explanation of what you built, changed, or answered for the user
<<<HTML>>>
Inner <body> HTML markup
<<<CSS>>>
Complete CSS stylesheet
<<<JS>>>
Complete vanilla JavaScript
<<<SUGGESTIONS>>>
Suggestion 1 | Suggestion 2 | Suggestion 3`;

export interface ServerAiStatus {
  ready: boolean;
  aiName: string;
}

export async function checkServerAiStatus(): Promise<ServerAiStatus> {
  try {
    const res = await fetch('/api/craft', { method: 'GET', cache: 'no-store' });
    if (!res.ok) return { ready: false, aiName: 'Zuno AI' };
    const data = (await res.json()) as { ready?: boolean; aiName?: string };
    return {
      ready: Boolean(data.ready),
      aiName: data.aiName || 'Zuno AI',
    };
  } catch {
    return { ready: false, aiName: 'Zuno AI' };
  }
}

function stripCodeFence(raw: string): string {
  let text = raw.trim();
  if (text.startsWith('```')) {
    const firstNewline = text.indexOf('\n');
    if (firstNewline > 0) {
      text = text.slice(firstNewline + 1);
    }
  }
  if (text.endsWith('```')) {
    text = text.slice(0, -3);
  }
  return text.trim();
}

function extractTag(text: string, tagName: string): string {
  const regex = new RegExp(
    `<<<${tagName}>>>([\\s\\S]*?)(?=<<<(?:TITLE|DESCRIPTION|SUMMARY|HTML|CSS|JS|SUGGESTIONS)>>>|$)`,
    'i'
  );
  return regex.exec(text)?.[1]?.trim() ?? '';
}

function parseBundleJson(
  jsonText: string,
  existingFallback: GeneratedAppBundle | null
): GeneratedAppBundle | null {
  try {
    const parsed = JSON.parse(jsonText) as Record<string, unknown>;
    const str = (key: string, def = '') =>
      typeof parsed[key] === 'string' ? (parsed[key] as string) : def;
    const htmlCode = extractBodyIfFullDocument(str('htmlCode')).trim() || existingFallback?.htmlCode || '';
    if (!htmlCode) return null;

    const changedFiles = Array.isArray(parsed.changedFiles)
      ? parsed.changedFiles.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
      : ['index.html', 'styles.css', 'app.js'];

    const followUpSuggestions = Array.isArray(parsed.followUpSuggestions)
      ? parsed.followUpSuggestions
          .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
          .slice(0, 3)
      : ['Refine visual polish', 'Make buttons & text larger', 'Add interactive sections'];

    return {
      projectTitle: str('projectTitle', existingFallback?.projectTitle ?? 'Zuno App') || 'Zuno App',
      description: str('description', existingFallback?.description ?? 'Interactive web app built by Zuno AI'),
      summary: str('summary', 'Built your interactive web application with Zuno AI.'),
      htmlCode,
      cssCode: str('cssCode') || existingFallback?.cssCode || '',
      jsCode: str('jsCode') || existingFallback?.jsCode || '',
      changedFiles,
      followUpSuggestions,
    };
  } catch {
    return null;
  }
}

export function parseCraftAiResponse(
  rawText: string,
  existingFallback: GeneratedAppBundle | null
): GeneratedAppBundle {
  const cleaned = rawText.trim();

  if (
    /<<<SUMMARY>>>/i.test(cleaned) ||
    /<<<HTML>>>/i.test(cleaned) ||
    /<<<TITLE>>>/i.test(cleaned)
  ) {
    const title = extractTag(cleaned, 'TITLE') || existingFallback?.projectTitle || 'Zuno App';
    const description =
      extractTag(cleaned, 'DESCRIPTION') ||
      existingFallback?.description ||
      'Interactive web app built by Zuno AI';
    const summary = extractTag(cleaned, 'SUMMARY') || 'Updated your application as requested.';
    const parsedHtml = stripCodeFence(extractTag(cleaned, 'HTML'));
    const parsedCss = stripCodeFence(extractTag(cleaned, 'CSS'));
    const parsedJs = stripCodeFence(extractTag(cleaned, 'JS'));
    const suggestionsRaw = extractTag(cleaned, 'SUGGESTIONS');
    const suggestions = suggestionsRaw
      .split(/[|\n]/)
      .map((s) => s.trim().replace(/^[-*]\s*/, '').trim())
      .filter(Boolean)
      .slice(0, 3);

    const finalHtml =
      (parsedHtml ? extractBodyIfFullDocument(parsedHtml) : '') || existingFallback?.htmlCode || '';
    const finalCss = parsedCss || existingFallback?.cssCode || '';
    const finalJs = parsedJs || existingFallback?.jsCode || '';

    if (finalHtml) {
      const changed: string[] = [];
      if (parsedHtml) changed.push('index.html');
      if (parsedCss) changed.push('styles.css');
      if (parsedJs) changed.push('app.js');

      return {
        projectTitle: title.slice(0, 80),
        description: description.slice(0, 300),
        summary,
        htmlCode: finalHtml,
        cssCode: finalCss,
        jsCode: finalJs,
        changedFiles: changed,
        followUpSuggestions:
          suggestions.length > 0
            ? suggestions
            : ['Add more interactive features', 'Make buttons & text larger', 'Refine layout & polish'],
      };
    }
  }

  const strippedForJson = stripCodeFence(cleaned);
  if (strippedForJson.startsWith('{') && strippedForJson.endsWith('}')) {
    const jsonBundle = parseBundleJson(strippedForJson, existingFallback);
    if (jsonBundle) return jsonBundle;
  }

  if (/<(html|body|section|main)\b/i.test(cleaned)) {
    const cleanedHtml = stripCodeFence(cleaned);
    const extractedStyle = /<style[^>]*>([\s\S]*?)<\/style>/i.exec(cleanedHtml)?.[1]?.trim() ?? '';
    const extractedScript = /<script[^>]*>([\s\S]*?)<\/script>/i.exec(cleanedHtml)?.[1]?.trim() ?? '';
    const bodyOnly = extractBodyIfFullDocument(
      cleanedHtml
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    );

    if (bodyOnly) {
      return {
        projectTitle: existingFallback?.projectTitle ?? 'Zuno App',
        description: existingFallback?.description ?? 'Interactive web application',
        summary: 'Built your application from your prompt.',
        htmlCode: bodyOnly,
        cssCode: extractedStyle || existingFallback?.cssCode || '',
        jsCode: extractedScript || existingFallback?.jsCode || '',
        changedFiles: ['index.html', 'styles.css', 'app.js'],
        followUpSuggestions: ['Add more interactive features', 'Make buttons & text larger', 'Refine layout & polish'],
      };
    }
  }

  if (existingFallback && cleaned) {
    return {
      ...existingFallback,
      summary: cleaned.slice(0, 1800),
      changedFiles: [],
    };
  }

  throw new Error('Zuno AI response was incomplete. Please tap Retry.');
}

async function executeZunoServerRequest(
  promptText: string,
  onStageUpdate: (stage: string) => void,
  attachments?: PromptAttachment[]
): Promise<string> {
  onStageUpdate('Connecting to Zuno AI...');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 175_000);
  try {
    onStageUpdate('Zuno AI is building...');
    const res = await fetch('/api/craft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        mode: 'build',
        promptText,
        systemPrompt: SYSTEM_PROMPT,
        attachments: serializeAttachmentsForApi(attachments),
      }),
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = (await res.json()) as { text?: string };
      if (data.text) return data.text;
      throw new Error('Zuno AI returned an empty response. Please tap Retry.');
    }

    const errBody = (await res.json().catch(() => null)) as { code?: string; error?: string } | null;
    if (res.status === 503 || errBody?.code === 'MISSING_SERVER_KEY') {
      throw new Error(
        errBody?.error ||
          'Zuno AI server keys are not configured yet. Site owners can add your Groq API key in Owner Admin (/admin).'
      );
    }
    throw new Error(errBody?.error || `Zuno AI server error (HTTP ${res.status}).`);
  } catch (err) {
    clearTimeout(timer);
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Zuno AI took too long to respond. Please tap Retry.');
    }
    throw err instanceof Error ? err : new Error('Failed to reach Zuno AI server.');
  }
}

async function executeZunoPlanningRequest(
  promptText: string,
  onStageUpdate: (stage: string) => void,
  attachments?: PromptAttachment[]
): Promise<string> {
  onStageUpdate('Planning the complete website before writing code...');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 175_000);
  const planningSystemPrompt = [
    'You are Zuno\'s senior product strategist, creative director, UX architect, and frontend technical planner.',
    'Your only task is to plan the COMPLETE website from the user\'s brief. Do not write HTML, CSS, JavaScript, code, or a generic template.',
    'Think through the whole experience before implementation. Identify the business goal, target audience, primary conversion action, brand personality, visual direction, palette, typography, layout rhythm, all necessary pages or in-page views, section order, real user journeys, and every interactive feature implied by the brief.',
    'Specify the hero composition and the exact kind of image that would fit it, plus image subjects needed for the other important sections. Do not invent image URLs or claim an image-generation provider is available.',
    'Choose only sections and features that serve this particular brief. Do not add random cards, unrelated sections, fake testimonials, invented business facts, or unnecessary features.',
    'Include responsive behavior for mobile, tablet, and desktop, and note accessibility and functional requirements.',
    'Return a concise but complete structured plan with headings: BUSINESS GOAL, AUDIENCE, CORE USER JOURNEY, ART DIRECTION, DESIGN SYSTEM, PAGE STRUCTURE (in order), HERO AND IMAGE DIRECTION, INTERACTIONS AND FUNCTIONAL FEATURES, RESPONSIVE PLAN, QUALITY CHECKLIST.',
    'This plan will be passed to a separate implementation step. Be specific enough that the implementation model can follow it without guessing.'
  ].join('\n');
  try {
    const res = await fetch('/api/craft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        mode: 'plan',
        promptText,
        systemPrompt: planningSystemPrompt,
        attachments: serializeAttachmentsForApi(attachments),
      }),
    });
    if (!res.ok) {
      const errBody = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new Error(errBody?.error || `Zuno planning request failed (HTTP ${res.status}).`);
    }
    const data = (await res.json()) as { text?: string };
    if (!data.text?.trim()) throw new Error('Zuno could not complete the website plan. Please retry.');
    return data.text.trim().slice(0, 12000);
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Zuno planning took too long. Please retry.');
    }
    throw err instanceof Error ? err : new Error('Zuno could not plan this website.');
  } finally {
    clearTimeout(timer);
  }
}

async function executeZunoHeroRequest(
  promptText: string,
  websitePlan: string,
  onStageUpdate: (stage: string) => void,
  attachments?: PromptAttachment[]
): Promise<string> {
  onStageUpdate('Choosing the first visual direction and assembling the hero preview...');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 175_000);
  const heroSystemPrompt = [
    'You are Zuno, a world-class digital product studio building the FIRST VISIBLE SLICE of a website.',
    'Create a genuine first-viewport preview: header/navigation, a carefully art-directed hero section, and where appropriate a small first row of 2–3 relevant product or service cards. Do not build the entire site yet and do not add a footer.',
    'Follow the complete website plan below. The preview must be a real implementation, not a wireframe, skeleton, fake progress screen, or static illustration.',
    'Select only the strongest relevant approved Supabase images supplied by the server. Choose images that match the requested business and composition; never scatter images randomly, invent image URLs, or substitute unrelated imagery. If no approved image is suitable, create a deliberate non-photographic composition.',
    'Make the hero visually distinctive, with clear headline, credible supporting copy, meaningful CTA, deliberate typography, spacing, image framing, and responsive behavior.',
    'Use semantic HTML, self-contained CSS, and vanilla JavaScript only. Make visible controls functional where applicable.',
    'Return exact Zuno markers: <<<TITLE>>>, <<<DESCRIPTION>>>, <<<SUMMARY>>>, <<<HTML>>>, <<<CSS>>>, <<<JS>>>, <<<SUGGESTIONS>>>. HTML must be body markup only.',
    '',
    'USER BRIEF:',
    promptText,
    '',
    'COMPLETE WEBSITE PLAN:',
    websitePlan
  ].join('\n');
  try {
    const res = await fetch('/api/craft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        mode: 'hero',
        promptText: heroSystemPrompt,
        systemPrompt: 'You are Zuno\'s premium frontend designer and implementation engineer. Build the first visible website section exactly as requested. Follow the supplied plan and use only approved image URLs supplied in the server context.',
        attachments: serializeAttachmentsForApi(attachments),
      }),
    });
    if (!res.ok) {
      const errBody = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new Error(errBody?.error || `Zuno hero preview request failed (HTTP ${res.status}).`);
    }
    const data = (await res.json()) as { text?: string };
    if (!data.text?.trim()) throw new Error('Zuno did not return a first-section preview.');
    return data.text.trim();
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') throw new Error('The first-section preview took too long.');
    throw err instanceof Error ? err : new Error('Zuno could not prepare the first-section preview.');
  } finally {
    clearTimeout(timer);
  }
}

function finalizeBundle(
  userRequest: string,
  bundle: GeneratedAppBundle,
  existingFallback: GeneratedAppBundle | null,
  onStageUpdate: (stage: string) => void
): GeneratedAppBundle {
  const didUpdateCode =
    !existingFallback ||
    bundle.htmlCode !== existingFallback.htmlCode ||
    bundle.cssCode !== existingFallback.cssCode ||
    bundle.jsCode !== existingFallback.jsCode;

  if (!didUpdateCode) {
    return { ...bundle, changedFiles: [] };
  }

  onStageUpdate('Running quality checks...');
  const audit = auditGeneratedBundle(userRequest, bundle.htmlCode, bundle.cssCode, bundle.jsCode);
  const fullSummary = bundle.summary.trim()
    ? `${bundle.summary.trim()}\n\n${audit.conciseSummary}`
    : audit.conciseSummary;

  return {
    ...bundle,
    summary: fullSummary,
    qaSummary: audit.conciseSummary,
  };
}

export async function generateNewApp(
  prompt: string,
  templateType: TemplateType,
  blueprintTemplate: DesignTemplate | null = null,
  onStageUpdate: (stage: string) => void = () => {},
  attachments?: PromptAttachment[],
  onPreviewBundle?: (bundle: GeneratedAppBundle) => void
): Promise<GeneratedAppBundle> {
  const lines: string[] = [
    'BUILD EXACTLY THIS WEBSITE / APP / GAME:',
    `"${prompt}"`,
    '',
    `Category hint: ${getTemplateDisplayName(templateType)} (follow the user's prompt 100%).`,
  ];

  if (blueprintTemplate) {
    lines.push(
      '',
      `SELECTED AI LIBRARY BLUEPRINT (${blueprintTemplate.name} — ${blueprintTemplate.badgeLabel}):`,
      `- Visual Direction: ${blueprintTemplate.visualDirection}`,
      `- Color System: ${blueprintTemplate.colorSystem}`,
      `- Typography Pairing: ${blueprintTemplate.typographyPairing}`,
      `- Layout Blueprint: ${blueprintTemplate.layoutBlueprint}`,
      `- Interactive Patterns: ${blueprintTemplate.interactivePatterns}`,
      'Use this template foundation to design and code the user request above with tailored copy, colors, and interactive features.'
    );
  }

  const planningBrief = [
    `Website brief: ${prompt}`,
    `Category hint: ${getTemplateDisplayName(templateType)}`,
    blueprintTemplate ? `Selected blueprint: ${blueprintTemplate.name}. ${blueprintTemplate.visualDirection}. ${blueprintTemplate.layoutBlueprint}` : '',
  ].filter(Boolean).join('\n');
  const websitePlan = await executeZunoPlanningRequest(planningBrief, onStageUpdate, attachments);

  let firstSection: GeneratedAppBundle | null = null;
  try {
    const heroRaw = await executeZunoHeroRequest(prompt, websitePlan, onStageUpdate, attachments);
    const heroBundle = parseCraftAiResponse(heroRaw, null);
    if (heroBundle.htmlCode.trim() && heroBundle.cssCode.trim()) {
      firstSection = heroBundle;
      onPreviewBundle?.(heroBundle);
      onStageUpdate('The first section is visible. Zuno is building the rest of the planned website...');
    }
  } catch {
    onStageUpdate('Preparing the complete website from the plan...');
  }

  lines.push(
    '',
    'ZUNO COMPLETE WEBSITE PLAN — FOLLOW THIS PLAN AS THE SOURCE OF TRUTH:',
    websitePlan,
    '',
    'Implementation requirements:',
    '- Implement the complete planned website, not just a hero or a collection of pictures.',
    '- Follow the planned section order, user journeys, and functional requirements. Do not invent extra sections or features.',
    '- Choose approved Supabase images only where they genuinely fit the planned composition. Never scatter images randomly or use an unrelated image to fill space.',
    '- Build a coherent first viewport and a complete page. Make every promised control work.',
    '- If an image is unavailable or unsuitable, use a deliberate non-photographic composition rather than forcing a bad image.',
    firstSection ? 'FIRST-SECTION PREVIEW TO CONTINUE: preserve its visual direction, header, hero composition, and approved image choices where appropriate. Extend it into the complete planned website; do not discard it and start an unrelated design.' : '',
    firstSection ? 'Initial preview HTML:\n' + firstSection.htmlCode.slice(0, 9000) : '',
    firstSection ? 'Initial preview CSS:\n' + firstSection.cssCode.slice(0, 7000) : '',
    '',
    'Output all sections using <<<TITLE>>>, <<<DESCRIPTION>>>, <<<SUMMARY>>>, <<<HTML>>>, <<<CSS>>>, <<<JS>>>, and <<<SUGGESTIONS>>>.'
  );

  onStageUpdate('Building the complete website and implementing its planned features...');
  const rawText = await executeZunoServerRequest(lines.join('\n'), onStageUpdate, attachments);
  const bundle = parseCraftAiResponse(rawText, null);
  return finalizeBundle(prompt, bundle, null, onStageUpdate);
}

export async function iterateExistingApp(
  project: AppProject,
  userPrompt: string,
  recentMessages: ProjectMessage[],
  activeHtml: string,
  activeCss: string,
  activeJs: string,
  onStageUpdate: (stage: string) => void = () => {}
): Promise<GeneratedAppBundle> {
  const historyTail = recentMessages.slice(-6);
  const lines: string[] = [
    `EXISTING PROJECT: "${project.title}" (v${project.version})`,
    `Original prompt: ${project.initialPrompt}`,
  ];

  if (historyTail.length > 0) {
    lines.push('', 'Recent conversation:');
    historyTail.forEach((msg) => {
      const speaker = msg.role === 'user' ? 'USER' : 'ASSISTANT';
      lines.push(`- ${speaker}: ${msg.content.slice(0, 260)}`);
    });
  }

  lines.push(
    '',
    'USER REQUEST NOW:',
    `"${userPrompt}"`,
    '',
    'If the user is asking for edits, redesigns, or new features, apply them faithfully and output updated <<<TITLE>>>, <<<DESCRIPTION>>>, <<<SUMMARY>>>, <<<HTML>>>, <<<CSS>>>, <<<JS>>>, <<<SUGGESTIONS>>>.',
    'If the user is chatting or asking a question without requesting code changes, reply helpfully inside <<<SUMMARY>>>.',
    '',
    'Current HTML:',
    activeHtml.slice(0, 12_000),
    '',
    'Current CSS:',
    activeCss.slice(0, 9_000),
    '',
    'Current JS:',
    activeJs.slice(0, 12_000)
  );

  const existingFallback: GeneratedAppBundle = {
    projectTitle: project.title,
    description: project.description,
    summary: '',
    htmlCode: activeHtml,
    cssCode: activeCss,
    jsCode: activeJs,
    changedFiles: [],
    followUpSuggestions: [
      'Make the layout cleaner',
      'Make buttons & text larger',
      'Add another interactive section',
    ],
  };

  const rawText = await executeZunoServerRequest(lines.join('\n'), onStageUpdate);
  const bundle = parseCraftAiResponse(rawText, existingFallback);
  return finalizeBundle(`${project.initialPrompt}\n${userPrompt}`, bundle, existingFallback, onStageUpdate);
}
