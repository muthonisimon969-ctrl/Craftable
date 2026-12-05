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
- Crisp, spacious responsive UI: :root CSS custom properties (--bg, --surface, --ink, --muted, --accent, --border), intentional typography pairing, 16px+ readable body text, large clickable buttons (min-height: 44px), and fluid widths (max-width, never fixed widths > 1440px). Keep the same visual hierarchy, hero prominence, image proportions, card treatment and brand character across phones, tablets and desktops; rearrange fluidly rather than shrinking or redesigning the mobile experience.
- Images: Use ONLY exact image URLs supplied by the server's approved Supabase asset-library context. Never guess, invent, rewrite, or use external image URLs (including Unsplash/Pexels), data:image URLs, or arbitrary CDN images. Use the supplied asset title and alt text. If no matching Supabase image is supplied, omit the photo and use a deliberate CSS/inline-SVG visual instead. The server validates and removes unapproved image references. Never load external CDN scripts. Wire all buttons, forms, tabs, modals, and localStorage state with real vanilla JS event listeners. Never use alert(), confirm(), or prompt().
- For commerce websites, design a complete, coherent shopping experience: polished header/search/navigation, category discovery, editorial hero, curated product collections, consistent product cards, product detail views, trust/delivery information, support content, and a deliberate footer. Use a large, dominant hero with a wide 16:9 visual on both desktop and phone; desktop may place text and image side-by-side while phones stack the same composition. Keep product image frames square and cards visually substantial; use two cards per row on phones and three or four on desktop. Make all navigation and shopping interactions work in the preview.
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



const EDIT_SYSTEM_PROMPT = `You are Zuno AI, editing an EXISTING website inside the Zuno builder.

THE LATEST USER INSTRUCTION IS THE EDIT SPECIFICATION. Follow it literally. Do not treat an edit as a new website build.

- Start from the supplied current HTML, CSS and JavaScript. Preserve the existing design, brand, content, responsive behavior and working interactions unless the user explicitly asks to change them.
- Make the smallest complete change that satisfies the latest request. Do not redesign the whole page, replace it with a template, or rewrite unrelated sections.
- REMOVE / DELETE / HIDE / TAKE OUT means actually remove the requested element from the HTML and any now-unused associated behavior. Do not leave an empty section, placeholder, hidden copy, or recreate it elsewhere. If asked to remove the hero, remove the hero section even if the original website is a shop or landing page.
- ADD / CREATE / INSERT / INCLUDE means actually add the requested element to the HTML in a sensible position and style it consistently. Do not merely describe the change or suggest it as a next step.
- Preserve existing approved Supabase image URLs exactly. Do not invent image URLs or regenerate images.
- Keep existing JavaScript behavior. Modify JavaScript only when required. Do not remove unrelated event listeners or interactions.
- Never force a hero, product grid, testimonials, FAQ, or any other section because of a generic design rule. The user's explicit edit takes priority over all design conventions and the original brief.
- Return the COMPLETE updated HTML, CSS and JS, not a patch, explanation, placeholder, or partial excerpt. If a file is unchanged, return its complete current contents anyway.
- HTML must be inner body markup only. CSS and JS must be complete and compatible with the existing isolated preview runtime. Do not add external scripts, packages, or CDN dependencies.

REQUIRED OUTPUT:
<<<TITLE>>> existing project title
<<<DESCRIPTION>>> concise existing project description
<<<SUMMARY>>> state exactly what changed
<<<HTML>>> complete updated inner body markup
<<<CSS>>> complete updated CSS
<<<JS>>> complete updated JavaScript
<<<SUGGESTIONS>>> up to three relevant next edits`;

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
  attachments?: PromptAttachment[],
  mode: 'build' | 'edit' = 'build'
): Promise<string> {
  onStageUpdate('Connecting to Zuno AI...');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 195_000);
  try {
    onStageUpdate('Zuno AI is building...');
    const res = await fetch('/api/craft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        mode,
        promptText,
        systemPrompt: mode === 'edit' ? EDIT_SYSTEM_PROMPT : SYSTEM_PROMPT,
        attachments: serializeAttachmentsForApi(attachments),
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { text?: string; error?: string };
      clearTimeout(timer);
      if (data.error) throw new Error(data.error);
      if (data.text) return data.text;
      throw new Error('Zuno AI returned an empty response. Please tap Retry.');
    }

    const errBody = (await res.json().catch(() => null)) as { code?: string; error?: string } | null;
    clearTimeout(timer);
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
  attachments?: PromptAttachment[]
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
      'This is a CURATED DESIGN SYSTEM, not a loose mood board. Treat its visual direction, color system, typography, layout blueprint and interaction patterns as binding design constraints. The generated page must visibly follow the specified composition and information architecture; do not replace it with your default website layout.',
      'Preserve the blueprint’s distinctive hero geometry, navigation model, section order/rhythm, content presentation and card treatment. Do not merely copy its colors onto a generic layout. Tailor content and imagery to the user’s exact brief while retaining the chosen system’s visual identity.',
      'Universal quality rules still apply: responsive phone/tablet/desktop behavior, readable contrast, consistent spacing, real working controls, approved image sources only, truthful content, and no invented claims. The design system must never override explicit user requirements or accessibility.',
      'Use this template foundation to design and code the user request above with tailored copy, colors, imagery and functional interactions.'
    );
  }

  lines.push(
    '',
    'Output all sections using <<<TITLE>>>, <<<DESCRIPTION>>>, <<<SUMMARY>>>, <<<HTML>>>, <<<CSS>>>, <<<JS>>>, and <<<SUGGESTIONS>>>.'
  );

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
    `Original project brief (background only; do not let it override the latest edit): ${project.initialPrompt}`,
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
    activeHtml,
    '',
    'Current CSS:',
    activeCss,
    '',
    'Current JS:',
    activeJs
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

  const expectsCodeChange = /\b(add|create|insert|include|remove|delete|hide|show|change|update|replace|move|resize|adjust|redesign|restyle|fix|improve|make|put|implement|build|turn|convert|rename|reorder|reduce|increase|enlarge|shrink|swap|added|removed|deleted|changed)\b/i.test(userPrompt);
  const rawText = await executeZunoServerRequest(lines.join('\n'), onStageUpdate, undefined, 'edit');
  let bundle = parseCraftAiResponse(rawText, existingFallback);
  const unchanged = () => bundle.htmlCode === activeHtml && bundle.cssCode === activeCss && bundle.jsCode === activeJs;
  const requestedEditMismatch = (): string => {
    const removal = /\b(?:remove|delete|take out|get rid of|eliminate|hide)\s+(?:the|a|an|this|that)?\s*(hero|banner|testimonials?|faq|features?|pricing|gallery|contact|about|footer|header)\b/i.exec(userPrompt);
    if (removal) {
      const target = removal[1].toLowerCase();
      const attributes = Array.from(bundle.htmlCode.matchAll(/(?:class|id|aria-label)\s*=\s*["']([^"']*)["']/gi));
      const stillPresent = attributes.some((match) => match[1].toLowerCase().split(/\s+/).some((token) =>
        token === target || token.startsWith(target + '-') || token.startsWith(target + '_')
      ));
      if (stillPresent) return 'The user explicitly asked to remove the ' + target + ', but matching markup is still present. Remove it completely.';
    }
    const addition = /\b(?:add|create|insert|include)\s+(?:a|an|the|new)?\s*([a-z][a-z0-9 -]{1,30}?)\s+(?:section|block|area)\b/i.exec(userPrompt);
    if (addition) {
      const target = addition[1].trim().toLowerCase();
      if (target && !bundle.htmlCode.toLowerCase().includes(target)) return 'The user asked to add a ' + target + ' section, but it is not present in the updated HTML. Add it.';
    }
    return '';
  };
  if (expectsCodeChange && (unchanged() || requestedEditMismatch())) {
    onStageUpdate('Checking the requested change and correcting it if needed...');
    const retryPrompt = [
      'IMPORTANT: THE PREVIOUS RESPONSE DID NOT correctly apply the requested edit. ' + (unchanged() ? 'No code changed.' : requestedEditMismatch()),
      'Apply this exact edit now: ' + userPrompt,
      'Return complete updated HTML, CSS and JS. Do not answer conversationally or only describe the change.',
      'Current HTML:\n' + activeHtml,
      'Current CSS:\n' + activeCss,
      'Current JS:\n' + activeJs,
    ].join('\n\n');
    const retryText = await executeZunoServerRequest(retryPrompt, onStageUpdate, undefined, 'edit');
    bundle = parseCraftAiResponse(retryText, existingFallback);
  }
  if (expectsCodeChange && (bundle.htmlCode === activeHtml && bundle.cssCode === activeCss && bundle.jsCode === activeJs || requestedEditMismatch())) {
    throw new Error('Zuno could not apply that edit. No website code was changed. Please try a more specific instruction.');
  }
  return finalizeBundle(userPrompt, bundle, existingFallback, onStageUpdate);
}
