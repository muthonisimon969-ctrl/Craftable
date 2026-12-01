import type { DesignTemplate, TemplateType } from '../types/project';

/**
 * Zuno's curated visual systems.
 * These are deliberately composition-led systems, not palette presets:
 * each one defines a different page rhythm, navigation model, hero geometry,
 * content architecture and interaction language.
 */
export const DESIGN_TEMPLATES: DesignTemplate[] = [
  {
    id: 'atelier-editorial',
    name: 'Atelier Editorial',
    badgeLabel: 'Luxury / Editorial',
    shortSummary: 'An art-directed, magazine-like experience for premium brands.',
    industries: ['luxury fashion', 'beauty', 'jewellery', 'premium products', 'editorial', 'designer brands'],
    visualDirection: 'Quiet luxury with art-gallery restraint: oversized editorial typography, asymmetrical image-led composition, tactile neutral surfaces, fine rules, restrained metallic accents and generous negative space. Never use neon gradients, generic SaaS cards or a centered startup hero.',
    colorSystem: 'Warm ivory canvas (#F4F0E8), ink-black typography (#171714), stone surfaces (#E7E0D5), muted bronze accent (#9B7950), hairline warm-grey borders. Use the accent sparingly.',
    typographyPairing: 'High-contrast editorial serif for display headlines paired with a precise modern grotesk sans for navigation, body copy and metadata. Large type with deliberate line breaks.',
    layoutBlueprint: 'Use an editorial masthead with compact wordmark and fine-line navigation. Hero is a full-bleed or near-full-bleed photographic spread with headline anchored to one edge, not a centered split panel. Follow with an asymmetrical two-column story, a narrow category rail, then a carefully art-directed product or work gallery with varied image proportions (not identical cards). Close with a strong typographic brand statement and restrained footer.',
    interactivePatterns: 'Quiet hover reveals, image zoom on hover, refined mega-menu, editorial carousel with visible controls, understated sticky navigation and clear product/detail transitions.',
    starterPrompt: 'Build using the Atelier Editorial visual system. Preserve its magazine-like asymmetry, restrained luxury palette, oversized serif display type, full-bleed visual storytelling and varied image proportions. Do not collapse it into a standard ecommerce grid.',
    defaultTemplateType: 'landing_page',
    canvasHex: '#F4F0E8',
    surfaceHex: '#E7E0D5',
    accentHex: '#9B7950',
  },
  {
    id: 'object-commerce',
    name: 'Object Commerce',
    badgeLabel: 'Product / Commerce',
    shortSummary: 'A precise product-first retail system with strong shopping utility.',
    industries: ['electronics', 'gadgets', 'product store', 'retail', 'ecommerce', 'commerce', 'catalogue', 'marketplace'],
    visualDirection: 'Premium product showroom: crisp neutral backgrounds, precise product photography, strong product scale, clear price hierarchy and disciplined utility. Avoid lifestyle editorial overload and avoid making every section a card grid.',
    colorSystem: 'Porcelain white (#F7F8FA), graphite (#15191F), cool mist surfaces (#E9EDF2), electric cobalt accent (#245BDB), neutral borders (#D9DEE7).',
    typographyPairing: 'Contemporary neo-grotesk sans throughout; compact bold display headlines, highly legible product names and tabular price numerals.',
    layoutBlueprint: 'Start with a slim utility strip and dense commerce navigation with search as a first-class control. Hero is a product-stage composition: large isolated product visual on one side and concise benefit-led copy with price/action on the other, with an optional dark stage panel. Next add a horizontal category index, a featured product rail with one oversized feature tile beside smaller products, then comparison/specification content, trust/delivery band and a compact footer. Product cards use consistent square image stages and explicit buying actions.',
    interactivePatterns: 'Live search suggestions, filter/sort drawer, variant selectors, quick-view modal, cart drawer, quantity controls and sticky mobile add-to-cart.',
    starterPrompt: 'Use the Object Commerce system as a product showroom. Keep product imagery dominant and square in product tiles, use a product-stage hero, useful search/filter controls and a varied featured-product composition. Do not use editorial fashion layouts or generic repeated grids.',
    defaultTemplateType: 'web_app',
    canvasHex: '#F7F8FA',
    surfaceHex: '#E9EDF2',
    accentHex: '#245BDB',
  },
  {
    id: 'form-and-function',
    name: 'Form & Function',
    badgeLabel: 'SaaS / Product',
    shortSummary: 'A confident software-product system built around interface proof.',
    industries: ['saas', 'software', 'startup', 'productivity', 'technology platform', 'web app', 'ai tool'],
    visualDirection: 'High-end software launch aesthetic: deep ink or clean white canvas, precise grids, purposeful interface screenshots, restrained glow, compact labels and strong product proof. Avoid generic gradient blobs and meaningless metric cards.',
    colorSystem: 'Midnight ink (#0C1020), raised navy surface (#171D31), soft white text (#F4F6FC), cool lavender (#AAB7FF), vivid indigo accent (#6657F5), subtle blue-grey borders.',
    typographyPairing: 'Modern geometric sans with a crisp display weight; compact uppercase eyebrow labels, short headline lines and highly readable product UI labels.',
    layoutBlueprint: 'Use a compact product nav with a single strong CTA. Hero is a left-aligned statement paired with a large, angled or layered product-interface preview that occupies at least half the visual field. Follow with a horizontal proof strip, a bento-like feature architecture with deliberately unequal tile sizes, a full-width workflow demonstration, integration band, pricing comparison and conversion-focused close. Do not create a stack of equal feature cards.',
    interactivePatterns: 'Tabbed product walkthrough, animated UI state preview, pricing toggle when meaningful, expandable feature details, keyboard-accessible command/search demo and clear signup flow.',
    starterPrompt: 'Use Form & Function: interface-led hero, bento feature architecture with unequal modules, workflow proof, integration and pricing sections. Keep the software product visible; do not turn this into a generic agency or ecommerce template.',
    defaultTemplateType: 'landing_page',
    canvasHex: '#0C1020',
    surfaceHex: '#171D31',
    accentHex: '#6657F5',
  },
  {
    id: 'urban-signal',
    name: 'Urban Signal',
    badgeLabel: 'Streetwear / Culture',
    shortSummary: 'A bold campaign-led system for youth, fashion and culture.',
    industries: ['streetwear', 'sneakers', 'youth fashion', 'music', 'culture', 'events', 'creative retail'],
    visualDirection: 'High-energy campaign art direction with oversized condensed type, hard-edged geometry, bold contrast, full-bleed photography and occasional graphic marks. Keep it intentional and premium, not chaotic or cluttered.',
    colorSystem: 'Near-black (#101010), chalk (#F2F0EB), signal red (#E53935), concrete grey (#77736F), optional acid-lime micro-accent (#C7E64A). Use one dominant accent, not all accents at once.',
    typographyPairing: 'Condensed heavy display sans for campaign headlines paired with neutral grotesk for product information and navigation.',
    layoutBlueprint: 'Use a narrow announcement ticker and compact utility navigation. Hero is a cinematic campaign image with oversized headline overlaid asymmetrically and a bold action anchored low. Follow with a horizontal drop ticker, split collection panels, one large campaign/editorial feature, then a disciplined product rail with strong image scale. End with a community/signup statement and compact dark footer. Avoid centered text blocks and soft rounded SaaS cards.',
    interactivePatterns: 'Drop countdown only when a real date is supplied, collection filters, horizontal product rail, image-led hover transitions, size selector and mobile slide-out navigation.',
    starterPrompt: 'Use Urban Signal: campaign-first full-bleed hero, condensed oversized type, asymmetric overlays, hard contrast, collection panels and a controlled product rail. Avoid soft luxury styling and generic centered layouts.',
    defaultTemplateType: 'web_app',
    canvasHex: '#101010',
    surfaceHex: '#242424',
    accentHex: '#E53935',
  },
  {
    id: 'terroir-hospitality',
    name: 'Terroir Hospitality',
    badgeLabel: 'Hospitality / Food',
    shortSummary: 'A sensory, place-led experience for restaurants and stays.',
    industries: ['restaurant', 'cafe', 'hotel', 'hospitality', 'travel', 'food', 'bar', 'resort'],
    visualDirection: 'Warm, sensory and place-led. Use beautiful food, interiors or destination imagery, earthy colors, confident serif headlines and calm service information. It should feel like a considered destination, not a retail catalogue.',
    colorSystem: 'Oat (#F2EBDD), deep olive (#303B2E), clay (#B96F4B), parchment (#E6DCCB), dark cocoa (#29231E).',
    typographyPairing: 'Characterful editorial serif for headings with a warm humanist sans for menus, hours, booking details and body copy.',
    layoutBlueprint: 'Begin with a simple wordmark navigation and a reservation/action button. Hero is a cinematic wide photograph with a small location/experience label and a large grounded headline. Follow with a short story and a signature menu/rooms section presented as a typographic list or image-and-caption spread, not product cards. Add a practical visit panel with hours/location/contact, then gallery, booking CTA and a compact location-rich footer.',
    interactivePatterns: 'Reservation enquiry form, menu or room tabs, gallery lightbox, map/directions link, accessible mobile nav and clear opening-hours display.',
    starterPrompt: 'Use Terroir Hospitality: cinematic destination hero, warm editorial typography, sensory image storytelling, menu/experience list, practical visit details and booking CTA. Do not use ecommerce product grids.',
    defaultTemplateType: 'landing_page',
    canvasHex: '#F2EBDD',
    surfaceHex: '#E6DCCB',
    accentHex: '#B96F4B',
  },
  {
    id: 'habitat-architecture',
    name: 'Habitat Architecture',
    badgeLabel: 'Property / Architecture',
    shortSummary: 'A spatial, image-led system for property and built environments.',
    industries: ['real estate', 'property', 'architecture', 'interior design', 'construction', 'homes', 'property listing'],
    visualDirection: 'Architectural precision with oversized photography, measured typography, fine grid lines and generous whitespace. Calm, confident and spatial; avoid generic real-estate portal clutter.',
    colorSystem: 'Limestone (#EDEBE5), charcoal (#242725), warm white (#FAF9F6), muted sage (#7B8977), soft stone border (#D5D2C9).',
    typographyPairing: 'Elegant modern serif for place/project names paired with a technical sans for specifications, addresses and navigation.',
    layoutBlueprint: 'Use a minimal top navigation with a clear enquiry action. Hero is a panoramic architectural photograph with project/location metadata placed in a narrow side rail or lower caption. Follow with a large project statement, then a property index with editorial horizontal rows (large image, key facts, price/status, action) rather than small cards. Add a floorplan/specification section, neighborhood/location story, gallery and enquiry footer.',
    interactivePatterns: 'Filterable property index, gallery viewer, floorplan tabs, save/favourite action and enquiry form with property context.',
    starterPrompt: 'Use Habitat Architecture: panoramic architectural hero, restrained project metadata, spacious property rows, specification/floorplan storytelling and enquiry flow. Avoid a generic listing-card wall.',
    defaultTemplateType: 'web_app',
    canvasHex: '#EDEBE5',
    surfaceHex: '#FAF9F6',
    accentHex: '#7B8977',
  },
  {
    id: 'field-notes',
    name: 'Field Notes',
    badgeLabel: 'African / Lifestyle',
    shortSummary: 'A contemporary, locally grounded system for people and place.',
    industries: ['african lifestyle', 'local brand', 'craft', 'community', 'culture', 'tourism', 'fashion', 'social enterprise'],
    visualDirection: 'Contemporary African visual storytelling without clichés: authentic local people, craft, landscape and product imagery; confident color blocking; editorial captions; warm material textures. Respect the specific country, community and audience in the brief.',
    colorSystem: 'Warm paper (#F3EEE4), forest green (#234C3B), burnt ochre (#C4773C), deep ink (#22241F), muted woven-sand (#D9C9AE).',
    typographyPairing: 'Expressive contemporary serif or humanist display face paired with a clear modern sans; strong captions and small editorial labels.',
    layoutBlueprint: 'Use a clear wordmark nav with a prominent shop/visit/join action. Hero is a split editorial story: one large authentic lifestyle image and a bold text block with a small place/context label. Follow with a horizontal category ribbon, then alternating image-led story bands with different alignments. Showcase products or initiatives in a curated mixed-size layout, add an origin/people section, then community action and a grounded footer. Avoid generic safari motifs or stereotyped imagery.',
    interactivePatterns: 'Story/category navigation, image gallery, product/initiative filters where needed, newsletter/community form and clear mobile menu.',
    starterPrompt: 'Use Field Notes: contemporary African editorial storytelling, authentic context-specific imagery, warm material palette, alternating story bands and curated mixed-size showcases. Avoid stereotypes and generic corporate card layouts.',
    defaultTemplateType: 'landing_page',
    canvasHex: '#F3EEE4',
    surfaceHex: '#D9C9AE',
    accentHex: '#C4773C',
  },
  {
    id: 'folio-atelier',
    name: 'Folio Atelier',
    badgeLabel: 'Portfolio / Creative',
    shortSummary: 'A distinctive portfolio system that puts the work first.',
    industries: ['portfolio', 'photography', 'design studio', 'agency', 'creative studio', 'artist', 'freelancer'],
    visualDirection: 'Art-directed creative portfolio with expressive typography, intentional whitespace, striking project imagery and a confident personal voice. The work itself is the interface.',
    colorSystem: 'Soft white (#F6F6F3), near-black (#171717), cool grey (#DADAD5), vivid vermilion (#E34A32) used only for key emphasis.',
    typographyPairing: 'Distinctive display grotesk or expressive serif paired with a neutral sans for project metadata and case-study copy.',
    layoutBlueprint: 'Use a minimal name-led masthead and a compact availability/contact marker. Hero is a typographic introduction with a featured project image breaking the grid. Present work as a numbered vertical index with alternating oversized image placements and concise project metadata, not equal cards. Add one deep case-study feature, a services/process section, short biography and a direct contact close.',
    interactivePatterns: 'Project hover previews, filter by discipline when useful, case-study navigation, subtle cursor-independent motion and accessible contact form.',
    starterPrompt: 'Use Folio Atelier: name-led masthead, typographic intro, oversized featured project, alternating numbered case-study rows and direct contact close. The portfolio work must dominate; do not use generic agency service cards.',
    defaultTemplateType: 'landing_page',
    canvasHex: '#F6F6F3',
    surfaceHex: '#E9E9E4',
    accentHex: '#E34A32',
  },
  {
    id: 'civic-institution',
    name: 'Civic Institution',
    badgeLabel: 'Professional / Services',
    shortSummary: 'A trustworthy information architecture for serious services.',
    industries: ['professional services', 'law', 'finance', 'consulting', 'healthcare', 'education', 'nonprofit', 'institution'],
    visualDirection: 'Institutional clarity with strong editorial hierarchy, calm color, structured information and unmistakable trust. Avoid flashy gradients, exaggerated claims and decorative dashboard cards.',
    colorSystem: 'Deep navy (#15283D), white (#FFFFFF), pale blue-grey (#EEF2F5), muted teal (#397D7A), clear neutral borders (#D8E0E6).',
    typographyPairing: 'Highly legible humanist sans for all content with a restrained serif display option for major institutional statements.',
    layoutBlueprint: 'Use a clear utility bar for contact/accessibility and a structured primary navigation. Hero is a concise two-column proposition with a real service image or calm abstract diagram. Follow with a service directory using typographic rows, a process/timeline section, expertise or team profiles, evidence/resources area and a strong enquiry panel. Prioritize scanning, clear labels and predictable page hierarchy over visual novelty.',
    interactivePatterns: 'Accessible mega-menu, service accordions, resource search/filter, step-by-step process navigation and validated enquiry form.',
    starterPrompt: 'Use Civic Institution: structured service navigation, clear two-column proposition, typographic service directory, process timeline, expertise and accessible enquiry flow. Prioritize clarity and trust over decorative effects.',
    defaultTemplateType: 'web_app',
    canvasHex: '#FFFFFF',
    surfaceHex: '#EEF2F5',
    accentHex: '#397D7A',
  },
  {
    id: 'playground-digital',
    name: 'Playground Digital',
    badgeLabel: 'Gaming / Entertainment',
    shortSummary: 'A high-impact immersive system for games and entertainment.',
    industries: ['gaming', 'esports', 'entertainment', 'streaming', 'digital events', 'media'],
    visualDirection: 'Immersive entertainment art direction with cinematic key art, dark atmospheric surfaces, vivid but controlled accent lighting, oversized condensed display type and strong content artwork.',
    colorSystem: 'Obsidian (#090B12), deep plum (#171326), bright violet (#8858F6), hot amber (#FF9B45), cool white (#F4F3FA).',
    typographyPairing: 'Heavy condensed display sans for campaign statements paired with a crisp UI sans for metadata, controls and content titles.',
    layoutBlueprint: 'Use a compact dark navigation with a strong play/watch action. Hero is a cinematic featured title with layered artwork, title metadata and primary action anchored to one side. Follow with a horizontal content shelf, a featured event or tournament panel, then a split editorial/news area and community CTA. Use landscape artwork tiles with clear category labels; avoid generic business landing-page sections.',
    interactivePatterns: 'Horizontal content shelves, game/media detail overlays, category filters, watch/play actions and responsive touch-friendly navigation.',
    starterPrompt: 'Use Playground Digital: cinematic dark hero with layered key art, content shelves, featured event panel and community CTA. Keep the entertainment artwork dominant and avoid SaaS bento layouts.',
    defaultTemplateType: 'landing_page',
    canvasHex: '#090B12',
    surfaceHex: '#171326',
    accentHex: '#8858F6',
  },
];

const MATCH_RULES: Array<{ id: string; terms: string[] }> = [
  { id: 'terroir-hospitality', terms: ['restaurant', 'cafe', 'café', 'hotel', 'resort', 'menu', 'chef', 'food', 'bakery', 'bar', 'accommodation', 'booking a stay'] },
  { id: 'habitat-architecture', terms: ['real estate', 'property', 'properties', 'apartment', 'apartments', 'house for sale', 'architecture', 'architect', 'interior design', 'construction'] },
  { id: 'playground-digital', terms: ['game', 'gaming', 'esports', 'e-sports', 'streaming', 'tournament', 'entertainment'] },
  { id: 'urban-signal', terms: ['streetwear', 'sneaker', 'sneakers', 'urban fashion', 'drop culture', 'youth fashion', 'hip hop'] },
  { id: 'atelier-editorial', terms: ['luxury', 'premium fashion', 'jewellery', 'jewelry', 'designer fashion', 'haute couture', 'boutique fashion', 'skincare'] },
  { id: 'object-commerce', terms: ['shop', 'store', 'ecommerce', 'e-commerce', 'marketplace', 'sell products', 'electronics', 'gadgets', 'phone', 'laptop', 'headphones', 'product catalogue', 'product catalog'] },
  { id: 'form-and-function', terms: ['saas', 'software', 'platform', 'dashboard', 'productivity', 'ai tool', 'web app', 'subscription software', 'crm', 'project management'] },
  { id: 'folio-atelier', terms: ['portfolio', 'photographer', 'photography', 'designer', 'design studio', 'creative agency', 'artist', 'freelancer'] },
  { id: 'field-notes', terms: ['african', 'kenyan', 'kenya', 'local brand', 'craft', 'community', 'cultural', 'tourism', 'social enterprise', 'ethical fashion'] },
  { id: 'civic-institution', terms: ['law firm', 'lawyer', 'consulting', 'consultant', 'accounting', 'finance', 'financial', 'clinic', 'hospital', 'school', 'university', 'nonprofit', 'ngo', 'professional services'] },
];

export function findTemplateById(id: string): DesignTemplate | undefined {
  return DESIGN_TEMPLATES.find((template) => template.id === id);
}

/** Selects a tested composition from the user's actual brief, never randomly. */
export function selectDesignTemplate(prompt: string, _templateType?: TemplateType): DesignTemplate {
  const normalized = prompt.toLowerCase();
  let bestId = 'civic-institution';
  let bestScore = 0;

  for (const rule of MATCH_RULES) {
    const score = rule.terms.reduce((total, term) => total + (normalized.includes(term) ? (term.includes(' ') ? 3 : 2) : 0), 0);
    if (score > bestScore) {
      bestScore = score;
      bestId = rule.id;
    }
  }

  // A broad shop request defaults to product-led commerce; otherwise use a
  // disciplined professional system instead of an arbitrary visual style.
  return findTemplateById(bestId) ?? DESIGN_TEMPLATES[0];
}
