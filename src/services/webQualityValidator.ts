export interface QualityCheckItem {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface QualityAuditReport {
  checks: QualityCheckItem[];
  passedCount: number;
  totalCount: number;
  failedChecks: QualityCheckItem[];
  allPassed: boolean;
  conciseSummary: string;
}

const KENYAN_PROMPT_KEYWORDS = [
  'kenya',
  'kenyan',
  'nairobi',
  'mombasa',
  'kisumu',
  'nakuru',
  'eldoret',
  'm-pesa',
  'mpesa',
  'ksh',
  'kes',
  'safaricom',
  '+254',
  'east africa',
];

const EXTERNAL_BROKEN_IMG_REGEX = /<img\b[^>]*\bsrc\s*=\s*["']https?:\/\/(?!vlrpiosbqssfnycutzje\.supabase\.co\/storage\/v1\/object\/public\/zuno-product-images\/)[^"']+["']/i;
const PLACEHOLDER_TEXT_REGEX = /\b(lorem ipsum|dolor sit amet|coming soon placeholder|todo:)\b/i;
const FIXED_HUGE_WIDTH_REGEX = /(?<![a-z-])width\s*:\s*(9\d{2}|[1-9]\d{3,})px\b/i;

export function hasBalancedDelimiters(code: string): boolean {
  let inSingleQuote = false;
  let inDoubleQuote = false;
  let inTemplate = false;
  let inLineComment = false;
  let inBlockComment = false;
  let prevChar = '';
  const stack: string[] = [];

  for (let i = 0; i < code.length; i++) {
    const c = code[i];
    const next = i + 1 < code.length ? code[i + 1] : '';

    if (inLineComment) {
      if (c === '\n') inLineComment = false;
      prevChar = c;
      continue;
    }
    if (inBlockComment) {
      if (c === '*' && next === '/') {
        inBlockComment = false;
        i += 1;
        prevChar = '/';
        continue;
      }
      prevChar = c;
      continue;
    }

    if (!inSingleQuote && !inDoubleQuote && !inTemplate) {
      if (c === '/' && next === '/') {
        inLineComment = true;
        i += 1;
        prevChar = '/';
        continue;
      }
      if (c === '/' && next === '*') {
        inBlockComment = true;
        i += 1;
        prevChar = '*';
        continue;
      }
    }

    const escaped = prevChar === '\\';
    if (!escaped) {
      if (c === "'" && !inDoubleQuote && !inTemplate) inSingleQuote = !inSingleQuote;
      else if (c === '"' && !inSingleQuote && !inTemplate) inDoubleQuote = !inDoubleQuote;
      else if (c === '`' && !inSingleQuote && !inDoubleQuote) inTemplate = !inTemplate;
    }

    if (!inSingleQuote && !inDoubleQuote && !inTemplate) {
      if (c === '{' || c === '(' || c === '[') {
        stack.push(c);
      } else if (c === '}') {
        if (stack.pop() !== '{') return false;
      } else if (c === ')') {
        if (stack.pop() !== '(') return false;
      } else if (c === ']') {
        if (stack.pop() !== '[') return false;
      }
    }

    prevChar = escaped && c === '\\' ? '' : c;
  }

  return stack.length === 0 && !inSingleQuote && !inDoubleQuote && !inTemplate;
}

export function auditGeneratedBundle(
  prompt: string,
  htmlCode: string,
  cssCode: string,
  jsCode: string
): QualityAuditReport {
  const checks: QualityCheckItem[] = [];

  // 1. Structural completeness
  const hasHeading = /<h[12]\b/i.test(htmlCode);
  const hasNavOrHeader = /<(header|nav)\b/i.test(htmlCode);
  const hasSectionOrMain = /<(main|section|article)\b/i.test(htmlCode);
  const hasInteractiveMarkup = /<(button|a|input|select|form)\b/i.test(htmlCode);
  const hasLeakWrapper = /<\s*(?:!DOCTYPE|html|head|body)\b/i.test(htmlCode);
  const structureOk =
    hasHeading &&
    hasNavOrHeader &&
    hasSectionOrMain &&
    hasInteractiveMarkup &&
    !hasLeakWrapper &&
    htmlCode.length >= 250;

  const missing: string[] = [];
  if (!hasHeading) missing.push('h1/h2 heading');
  if (!hasNavOrHeader) missing.push('header/nav');
  if (!hasSectionOrMain) missing.push('main/section');
  if (!hasInteractiveMarkup) missing.push('interactive controls');
  if (hasLeakWrapper) missing.push('strip html/head/body wrapper tags');
  if (htmlCode.length < 250) missing.push('too sparse');

  checks.push({
    id: 'structure',
    label: 'Semantic structure & completeness',
    passed: structureOk,
    detail: structureOk
      ? 'Semantic header/nav, sections, headings, and interactive elements present.'
      : `Issues: ${missing.join(', ')}`,
  });

  // 2. Design system & typography tokens
  const hasCssVars = cssCode.includes('--');
  const hasFontRule = /font-family/i.test(cssCode);
  const fontSizeMatches = cssCode.match(/font-size\s*:/gi)?.length ?? 0;
  const hasScaleHierarchy =
    /clamp\(/i.test(cssCode) || /rem/i.test(cssCode) || fontSizeMatches >= 3;
  const typographyOk = hasCssVars && hasFontRule && hasScaleHierarchy && cssCode.length >= 300;
  checks.push({
    id: 'typography_tokens',
    label: 'Typography & color token system',
    passed: typographyOk,
    detail: typographyOk
      ? 'CSS custom properties, intentional font-family, and typographic scale found.'
      : 'Missing CSS custom properties (--tokens), font-family pairing, or clear typographic hierarchy.',
  });

  // 3. Mobile & responsive layout
  const hasMediaOrFluidGrid =
    /@media/i.test(cssCode) ||
    /auto-fit/i.test(cssCode) ||
    /auto-fill/i.test(cssCode) ||
    /clamp\(/i.test(cssCode);
  const hasHugeFixedWidth = FIXED_HUGE_WIDTH_REGEX.test(cssCode);
  const responsiveOk = hasMediaOrFluidGrid && !hasHugeFixedWidth;
  checks.push({
    id: 'responsive_layout',
    label: 'Mobile & responsive layout',
    passed: responsiveOk,
    detail: responsiveOk
      ? 'Responsive breakpoints / fluid grid present without fixed desktop-only widths.'
      : hasHugeFixedWidth
      ? 'Detected fixed wide pixel width (>900px) that can break mobile viewports.'
      : 'Missing @media queries or fluid CSS Grid/Flexbox rules for mobile responsiveness.',
  });

  // 4. Self-contained visuals & authentic copy
  const hasExternalImages = EXTERNAL_BROKEN_IMG_REGEX.test(htmlCode);
  const hasPlaceholderCopy = PLACEHOLDER_TEXT_REGEX.test(htmlCode);
  const assetsOk = !hasExternalImages && !hasPlaceholderCopy;
  checks.push({
    id: 'assets_and_copy',
    label: 'Self-contained visuals & authentic copy',
    passed: assetsOk,
    detail: hasExternalImages
      ? 'Contains external http(s) <img> URLs that may fail offline; replace with crisp inline SVGs.'
      : hasPlaceholderCopy
      ? 'Contains placeholder/Lorem Ipsum copy; replace with domain-authentic copy.'
      : 'Uses self-contained visuals and realistic domain copy.',
  });

  // 5. Image presentation and accessibility. These checks are deliberately
  // scoped to pages that actually render images; text-led designs remain valid.
  const imageTags = htmlCode.match(/<img\\b[^>]*>/gi) ?? [];
  const imageAltOk = imageTags.every((tag) =>
    /\\balt\\s*=\\s*([\"'][^\"']*[\"']|[^\\s>]+)/i.test(tag)
  );
  const imageFitOk = imageTags.length === 0 ||
    /object-fit\\s*:/i.test(cssCode) || /object-fit\\s*=/i.test(htmlCode);
  const imageFrameOk = imageTags.length === 0 ||
    /(?:aspect-ratio|height\\s*:|min-height\\s*:)/i.test(cssCode);
  const imagePresentationOk = imageAltOk && imageFitOk && imageFrameOk;
  checks.push({
    id: 'image_presentation',
    label: 'Image framing & accessibility',
    passed: imagePresentationOk,
    detail: imagePresentationOk
      ? imageTags.length === 0
        ? 'No photographic images require framing checks.'
        : 'Images include alt text and explicit fit/frame rules.'
      : [
          !imageAltOk ? 'Add descriptive alt text to every image.' : '',
          !imageFitOk ? 'Set object-fit intentionally (contain for isolated products, cover for lifestyle imagery).' : '',
          !imageFrameOk ? 'Give image containers a deliberate aspect ratio or height.' : '',
        ].filter(Boolean).join(' '),
  });

  // Commerce and hospitality briefs should not silently ship as text-only pages.
  const expectsVisualProducts = /\\b(online shop|online store|e-?commerce|storefront|product catalog(?:ue)?|product listing|retail|marketplace|electronics|gadgets|fashion|clothing|apparel|restaurant|cafe|bakery|food truck|catering|menu)\\b/i.test(prompt);
  const commerceVisualsOk = !expectsVisualProducts || imageTags.length > 0;
  checks.push({
    id: 'industry_imagery',
    label: 'Industry-relevant imagery',
    passed: commerceVisualsOk,
    detail: commerceVisualsOk
      ? 'The page includes imagery where the business brief calls for visual product or food presentation, or uses a non-commerce layout.'
      : 'This business type normally needs visible product or food imagery; add relevant approved assets or explain that none are available.',
  });

  // 6. Basic keyboard and touch-accessibility signals. Static checks cannot
  // calculate rendered contrast or prove target dimensions, so they avoid
  // claiming a full accessibility audit.
  const hasFocusTreatment = /:focus-visible|:focus\\b/i.test(cssCode);
  checks.push({
    id: 'keyboard_focus',
    label: 'Keyboard focus visibility',
    passed: hasFocusTreatment,
    detail: hasFocusTreatment
      ? 'A focus or focus-visible style is present.'
      : 'Add a visible :focus-visible treatment for keyboard users.',
  });
  const hasTouchTargetSizing = /(?:min-height\\s*:\\s*(?:44|4[5-9]|[5-9]\\d|\\d{3,})px|padding\\s*:\\s*(?:1[2-9]|[2-9]\\d)px)/i.test(cssCode);
  checks.push({
    id: 'touch_targets',
    label: 'Touch-friendly controls',
    passed: hasTouchTargetSizing,
    detail: hasTouchTargetSizing
      ? 'The stylesheet includes a likely touch-friendly control size or spacing rule.'
      : 'Ensure primary buttons and navigation controls are at least 44px high or have equivalent touch spacing.',
  });

  // 7. JavaScript interactivity & syntax integrity
  const hasJsListeners =
    /addEventListener/i.test(jsCode) ||
    /onclick/i.test(jsCode) ||
    /onclick=/i.test(htmlCode);
  const usesBrowserDialogStubs = /\b(alert|confirm|prompt)\s*\(/.test(jsCode);
  const balancedSyntax = hasBalancedDelimiters(jsCode);
  const jsOk = jsCode.trim().length > 0 && hasJsListeners && balancedSyntax && !usesBrowserDialogStubs;
  checks.push({
    id: 'interactivity_js',
    label: 'Functional JS & syntax integrity',
    passed: jsOk,
    detail: !balancedSyntax
      ? 'Unbalanced braces, brackets, or parentheses detected in app.js.'
      : usesBrowserDialogStubs
      ? 'Avoid native alert()/confirm()/prompt(); render in-page modals or toast feedback.'
      : !hasJsListeners
      ? 'No interactive event listeners found in app.js.'
      : 'Balanced JavaScript syntax with active event listeners and clean UI feedback.',
  });

  // 8. Industry, manual-payment preference & Kenyan context alignment
  const lowerPrompt = prompt.toLowerCase();
  const expectsKenyan =
    KENYAN_PROMPT_KEYWORDS.some((kw) => lowerPrompt.includes(kw)) ||
    lowerPrompt.includes('till') ||
    lowerPrompt.includes('paybill');
  const prefersManualPayment =
    lowerPrompt.includes('manual payment') ||
    lowerPrompt.includes('manual m-pesa') ||
    lowerPrompt.includes('manual mpesa') ||
    lowerPrompt.includes('no daraja') ||
    lowerPrompt.includes('without daraja') ||
    (lowerPrompt.includes("don't have") && lowerPrompt.includes('daraja'));
  const combinedOutput = `${htmlCode}\n${jsCode}`.toLowerCase();
  const hasKenyanSignals =
    combinedOutput.includes('ksh') ||
    combinedOutput.includes('+254') ||
    combinedOutput.includes('m-pesa') ||
    combinedOutput.includes('mpesa') ||
    combinedOutput.includes('till') ||
    combinedOutput.includes('paybill') ||
    combinedOutput.includes('nairobi');
  const claimsAutomaticDaraja =
    combinedOutput.includes('stk push') ||
    combinedOutput.includes('daraja api') ||
    combinedOutput.includes('lipa na m-pesa online');

  let contextOk = true;
  if (prefersManualPayment && claimsAutomaticDaraja) contextOk = false;
  else if (expectsKenyan) contextOk = hasKenyanSignals;
  else contextOk = !combinedOutput.includes('m-pesa') && !combinedOutput.includes('+254');

  checks.push({
    id: 'market_context',
    label: 'Industry & market relevance',
    passed: contextOk,
    detail:
      prefersManualPayment && claimsAutomaticDaraja
        ? 'User requested manual payments without Safaricom Daraja, but output mentions automatic STK Push / Daraja API.'
        : contextOk && expectsKenyan
        ? 'Kenyan context (KSh / +254 / manual M-Pesa Till or Paybill) applied naturally.'
        : contextOk
        ? 'Market context matches the requested audience without unrelated localization.'
        : expectsKenyan
        ? 'Prompt implies Kenyan business context but output lacks local cues (KSh, +254, Till/Paybill).'
        : 'Unrequested Kenyan-specific payment/phone details injected into a non-Kenyan project.',
  });

  const failedChecks = checks.filter((c) => !c.passed);
  const passedCount = checks.length - failedChecks.length;
  const totalCount = checks.length;
  const allPassed = failedChecks.length === 0;
  const conciseSummary =
    `QA Audit (${passedCount}/${totalCount} checks passed)` +
    (failedChecks.length > 0
      ? `: needs attention on ${failedChecks.map((c) => c.label).join('; ')}`
      : ': structure, typography, responsive CSS, self-contained assets, JS syntax, and market context verified.');

  return {
    checks,
    passedCount,
    totalCount,
    failedChecks,
    allPassed,
    conciseSummary,
  };
}
