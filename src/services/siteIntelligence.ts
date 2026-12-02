/**
 * Zuno Site Intelligence v1
 *
 * A versioned, deterministic brief contract shared by the existing build and
 * refinement requests. This deliberately enriches the current pipeline rather
 * than introducing another renderer, template engine, or autonomous agent.
 */

export type SiteIntentArchetype =
  | 'catalog-first'
  | 'editorial-flagship'
  | 'guided-problem-solution';

export interface SiteIntentV1 {
  schemaVersion: 'zuno.site-intent.v1';
  business: {
    brief: string;
    market: 'kenya' | 'global' | 'unspecified';
    commerce: boolean;
    primaryGoal: 'sell' | 'inform' | 'generate-leads' | 'showcase' | 'custom';
    audienceHint: string;
  };
  creative: {
    direction: 'user-defined';
    premiumStandard: true;
    avoidGenericPatterns: true;
    preserveBrandSpecificity: true;
  };
  spatial: {
    mobileFirst: true;
    responsiveViewports: number[];
    heroPriority: 'dominant';
    contentWidth: 'fluid-with-readable-max';
    productImagePolicy: 'preserve-source-ratio';
    preferredArchetypes: SiteIntentArchetype[];
  };
  constraints: {
    hard: string[];
    soft: string[];
    protectedBehaviors: string[];
  };
  truth: {
    userProvidedFactsOnly: true;
    prohibitedUnverifiedClaims: string[];
    markAssumptionsAsPlaceholders: true;
  };
  evaluation: {
    requiredChecks: string[];
    repairPolicy: 'minimal-scoped-change';
    maxRepairPasses: 2;
  };
}

const HIGH_RISK_CLAIMS = [
  'specific prices and discounts',
  'stock and availability',
  'warranty length or coverage',
  'delivery areas, timing, and fees',
  'returns and refund promises',
  'ratings, reviews, customer counts, and sales statistics',
  'authorised-dealer or certification claims',
];

function hasAny(text: string, terms: string[]): boolean {
  return terms.some((term) => text.includes(term));
}

function inferMarket(brief: string): SiteIntentV1['business']['market'] {
  const lower = brief.toLowerCase();
  return hasAny(lower, ['kenya', 'kenyan', 'nairobi', 'm-pesa', 'mpesa', 'ksh', 'kes', 'eldoret', 'nakuru'])
    ? 'kenya'
    : hasAny(lower, ['international', 'global', 'worldwide', 'united states', ' uk ', 'europe'])
      ? 'global'
      : 'unspecified';
}

function inferGoal(brief: string, commerce: boolean): SiteIntentV1['business']['primaryGoal'] {
  const lower = brief.toLowerCase();
  if (commerce || hasAny(lower, ['sell', 'shop', 'store', 'checkout', 'buy now'])) return 'sell';
  if (hasAny(lower, ['booking', 'appointment', 'quote', 'contact', 'leads'])) return 'generate-leads';
  if (hasAny(lower, ['portfolio', 'showcase', 'gallery', 'launch'])) return 'showcase';
  if (hasAny(lower, ['learn', 'guide', 'documentation', 'explain'])) return 'inform';
  return 'custom';
}

export function createSiteIntentV1(brief: string): SiteIntentV1 {
  const normalized = brief.trim().slice(0, 12000);
  const lower = normalized.toLowerCase();
  const commerce = hasAny(lower, [
    'e-commerce', 'ecommerce', 'online store', 'online shop', 'shopify',
    'storefront', 'product catalog', 'sell products', 'retail store',
    'add to cart', 'checkout',
  ]);
  const kenya = inferMarket(normalized) === 'kenya';

  return {
    schemaVersion: 'zuno.site-intent.v1',
    business: {
      brief: normalized,
      market: inferMarket(normalized),
      commerce,
      primaryGoal: inferGoal(normalized, commerce),
      audienceHint: 'Infer from the user brief; do not invent demographics.',
    },
    creative: {
      direction: 'user-defined',
      premiumStandard: true,
      avoidGenericPatterns: true,
      preserveBrandSpecificity: true,
    },
    spatial: {
      mobileFirst: true,
      responsiveViewports: [375, 390, 768, 1440],
      heroPriority: 'dominant',
      contentWidth: 'fluid-with-readable-max',
      productImagePolicy: 'preserve-source-ratio',
      preferredArchetypes: ['catalog-first', 'editorial-flagship', 'guided-problem-solution'],
    },
    constraints: {
      hard: [
        'Follow the exact user brief and any selected curated design blueprint.',
        'Keep the hero visually dominant and proportionate on phone and desktop.',
        'Keep all visible controls usable, keyboard accessible, and unobstructed.',
        'Use only approved image-library URLs supplied by the server; never invent image URLs.',
        ...(kenya ? ['Use KSh and Kenyan commerce conventions only where relevant to the requested business.'] : []),
      ],
      soft: [
        'Choose a distinctive section sequence and composition suited to the business.',
        'Use a restrained palette, deliberate typography, consistent spacing, and intentional image framing.',
        'Prefer a purposeful layout over repeated generic cards or decorative filler.',
      ],
      protectedBehaviors: [
        'Preserve existing links, form actions, event handlers, product filters, cart and checkout behavior during visual edits.',
        'Do not cover primary actions with overlays, sticky panels, badges, or decorative layers.',
      ],
    },
    truth: {
      userProvidedFactsOnly: true,
      prohibitedUnverifiedClaims: HIGH_RISK_CLAIMS,
      markAssumptionsAsPlaceholders: true,
    },
    evaluation: {
      requiredChecks: [
        'semantic structure and clear primary action',
        'mobile and desktop hierarchy and horizontal overflow',
        'image relevance, source fidelity, aspect ratio and crop',
        'readable contrast, typography and spacing rhythm',
        'working links, forms, filters, menus and purchase actions',
        'no fabricated business policies, prices, testimonials or metrics',
      ],
      repairPolicy: 'minimal-scoped-change',
      maxRepairPasses: 2,
    },
  };
}

export function buildSiteIntentPrompt(brief: string, categoryHint?: string): string {
  const intent = createSiteIntentV1(brief);
  return [
    'ZUNO WEBSITE INTELLIGENCE CONTRACT — SHARED SITE INTENT',
    'This is the versioned contract for this build/refinement. Use it as structured intent, not as a rigid template.',
    categoryHint ? 'Existing builder category: ' + categoryHint + '.' : '',
    JSON.stringify(intent, null, 2),
    '',
    'REASONING PASSES (perform sequentially inside this request; do not spawn agents):',
    '1. STRATEGY: identify the business goal, audience, key user journey and conversion priority from the brief.',
    '2. CREATIVE DIRECTION: choose a distinctive art direction, palette roles, typography pairing, imagery treatment and motion language. Premium means deliberate craft, not excessive effects.',
    '3. SPATIAL DESIGN: choose the information architecture, section order, grid rhythm, responsive behavior and mobile first-viewport composition.',
    '4. EXECUTION: implement with the existing Zuno HTML/CSS/JS output contract and existing approved asset rules.',
    '5. EVALUATION: inspect the output against every applicable evaluation check and correct obvious issues before returning it.',
    '',
    'STRUCTURAL VARIETY: consider catalog-first, editorial-flagship and guided-problem-solution structures when appropriate. These must differ in information architecture and section cadence, not merely colors. Select the strongest fit for this request; do not add extra generations or cost unless the user explicitly asks for multiple concepts.',
    '',
    'BUSINESS TRUTH: Treat only facts explicitly supplied in the brief or approved merchant data as verified. Never invent exact prices, stock, discounts, warranty terms, delivery promises, return policies, ratings, testimonials, sales counts, certifications or authorised-dealer status. If a detail is necessary but unknown, use neutral wording or a clearly labelled editable placeholder.',
    '',
    'PREMIUM QUALITY GATE: the result must look art-directed and commercially credible, with a distinctive first viewport, strong hierarchy, excellent spacing, high-quality image composition, refined responsive behavior, accessible contrast and fully working interactions. Do not settle for a generic AI template.',
    'REPAIR DISCIPLINE: make the smallest scoped correction that fixes a defect. Preserve working behavior and user-authored content. Never rewrite unrelated sections just to fix one visual issue.',
  ].filter(Boolean).join('\n');
}
