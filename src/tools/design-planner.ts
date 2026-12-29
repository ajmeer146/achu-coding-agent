/**
 * Phase 13 — Design Intelligence & Visual Quality Engine
 *
 * Analyses a UI task brief and produces a structured DesignSpec that guides
 * both code generation (scaffold templates) and visual verification
 * (expected sections, screenshot checks).
 *
 * All functions are pure / synchronous — no API calls, no file I/O.
 */

import {
  WEBSITE_DESIGN_GUIDE_VERSION,
  WEBSITE_50_PRINCIPLES_VERSION,
  buildQualityChecklist,
  evaluatePrinciplesApplicability,
  type QualityChecklistItem,
  type PrincipleEvaluation,
} from "../quality/website-design-guide.js";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ProductType =
  | "automotive"
  | "real_estate"
  | "restaurant_hospitality"
  | "luxury_fashion"
  | "healthcare_medical"
  | "education"
  | "finance_fintech"
  | "entertainment_media"
  | "travel_tourism"
  | "landing_page"
  | "portfolio"
  | "dashboard"
  | "ecommerce"
  | "blog"
  | "login_auth"
  | "saas_app"
  | "documentation"
  | "game_2d"
  | "experience_3d"
  | "generic_website";

export interface RequiredVisualAsset {
  slot: "hero" | "gallery" | "feature" | "showcase" | "detail" | "profile" | "background";
  description: string;
  query: string;
  aspectRatio: "16:9" | "4:3" | "1:1" | "21:9" | "3:4";
}

export type ColorScheme = "dark" | "light" | "auto";

export type DesignDirection =
  | "minimal_clean"
  | "bold_vibrant"
  | "professional_corporate"
  | "warm_organic"
  | "tech_cyberpunk"
  | "editorial_luxury"
  | "playful_colorful"
  | "dark_saas"
  | "luxury_brand"
  | "startup_growth"
  | "creative_agency"
  | "glassmorphism_dark"
  | "brutalist"
  | "modern_saas_light"
  | "editorial_magazine"
  | "neon_futuristic";

export interface DesignTokens {
  bgPrimary: string;
  bgSurface: string;
  bgCard: string;
  textPrimary: string;
  textSecondary: string;
  accentPrimary: string;
  accentHover: string;
  borderSubtle: string;
  shadowCard: string;
  radiusMd: string;
  radiusSm: string;
  gradientHero: string;
  gradientAccent: string;
}

export interface DesignTypography {
  fontStack: string;
  heroSize: string;
  h2Size: string;
  bodySize: string;
  monoStack?: string;
  fontDisplay?: string;
  googleFontsUrl?: string;
}

export interface DesignSpacing {
  heroVertical: string;
  sectionVertical: string;
  cardPadding: string;
}

export interface DesignSpec {
  productType: ProductType;
  direction: DesignDirection;
  colorScheme: ColorScheme;
  tokens: DesignTokens;
  typography: DesignTypography;
  spacing: DesignSpacing;
  /** Short prose description of intended layout and unique visual features */
  visualSummary: string;
  /** Key sections expected in the HTML — used for browser verification targets */
  expectedSections: string[];
  /** Whether to include entrance animations (prefers-reduced-motion must be respected) */
  useAnimations: boolean;
  /** Version of the website quality standard applied to this task */
  qualityGuideVersion: string;
  /** Version of the 50 Essential Principles framework */
  principlesVersion?: string;
  /** Task-specific, guide-derived acceptance checklist */
  qualityChecklist: QualityChecklistItem[];
  /** Tailored 50-principles evaluation */
  principlesEvaluations?: PrincipleEvaluation[];
  /** Industry category determining layout composition and storytelling */
  industry?: string;
  /** Required real visual photography specifications */
  visualAssets?: RequiredVisualAsset[];
}

// ---------------------------------------------------------------------------
// 1. analyseTaskBrief — infer ProductType from task text
// ---------------------------------------------------------------------------

/**
 * Page archetypes that can be named directly as the subject of a request.
 * The archetype named earliest inside the requested subject phrase wins, so a
 * component keyword that appears later in the brief never hijacks the type.
 */
const SUBJECT_ARCHETYPES: ReadonlyArray<{ type: ProductType; pattern: RegExp }> = [
  { type: "login_auth", pattern: /\b(login|log[\s-]?in|sign[\s-]?in|signin|sign[\s-]?up|signup|register|registration|authentication|auth|password)\b/ },
  { type: "game_2d", pattern: /\b(2d\s+game|browser\s+game|arcade|platformer|space\s+shooter|phaser|flappy|snake\s+game|pong|canvas\s+game|interactive\s+game)\b/ },
  { type: "experience_3d", pattern: /\b(3d\s+experience|3d\s+scene|three[\s-]?js|threejs|babylon[\s-]?js|babylonjs|webgl|3d\s+model|3d\s+viewer|3d\s+solar\s+system|3d\s+animation)\b/ },
  { type: "automotive", pattern: /\b(automotive|automobiles?\b|cars?\b|vehicles?\b|dealership|supercars?|sports\s+cars?|motors?\b|bmw|mercedes|audi|porsche|ferrari|lamborghini|tesla|mustang|m4\b|m3\b|amg)\b/ },
  { type: "real_estate", pattern: /\b(real\s+estate|realtor|propert(?:y|ies)|villas?\b|apartments?\b|penthouse|listing|brokerage|mansions?)\b/ },
  { type: "restaurant_hospitality", pattern: /\b(restaurants?|cafes?|bistros?|bakery|dining|bars?\b|cocktails?|menu\b|culinary|chef|steakhouses?|pizzerias?)\b/ },
  { type: "luxury_fashion", pattern: /\b(luxury\s+fashion|haute\s+couture|timepieces?|watches?\b|jewel(?:ry|lery)|apparel\s+brand)\b/ },
  { type: "healthcare_medical", pattern: /\b(healthcare|medical|clinics?|doctors?|dental|dentists?|hospitals?|pharmacy|telehealth)\b/ },
  { type: "education", pattern: /\b(education|academy|schools?|university|courses?|e-learning|bootcamp|tutors?)\b/ },
  { type: "finance_fintech", pattern: /\b(finance|fintech|banking|banks?\b|investments?|wealth|crypto|trading|insurance)\b/ },
  { type: "entertainment_media", pattern: /\b(entertainment|music|bands?\b|record\s+labels?|movies?|films?|cinemas?|podcasts?|gaming|game\s+studios?)\b/ },
  { type: "travel_tourism", pattern: /\b(travel|tourism|tours?\b|resorts?|hotels?|vacations?|destinations?|safari)\b/ },
  { type: "portfolio", pattern: /\b(portfolio|showcase|resume|curriculum|vitae)\b/ },
  { type: "ecommerce", pattern: /\b(e[\s-]?commerce|store|shop|catalog|cart|checkout|marketplace|food\s+delivery)\b/ },
  { type: "dashboard", pattern: /\b(dashboard|admin|kpi|analytics|metrics|reporting)\b/ },
  { type: "blog", pattern: /\b(blog|article|magazine|newsletter|cms)\b/ },
  { type: "documentation", pattern: /\b(docs|documentation|api\s+reference|developer\s+guide|readme|knowledge\s+base)\b/ },
  { type: "landing_page", pattern: /\b(landing|marketing|home\s?page|product\s+page|startup\s+page|hero\s+section)\b/ },
];

/**
 * Resolves the subject of a request — the noun phrase that follows the
 * creation verb (e.g. "create a responsive landing page ..." → "a responsive
 * landing page ..."). Keywords that appear later in the brief describe page
 * components, not the page itself, so they must not decide the product type.
 */
function resolveRequestedSubject(lower: string): string {
  const match = lower.match(
    /\b(?:create|build|design|make|generate|develop|scaffold)\s+(?:a|an|the)?\s*([a-z0-9][a-z0-9\s_+,\-]{0,60})/
  );
  return match ? match[1] : "";
}

/** Returns the archetype named earliest inside the requested subject phrase. */
function resolveSubjectArchetype(subject: string): ProductType | null {
  let best: { type: ProductType; index: number } | null = null;
  for (const { type, pattern } of SUBJECT_ARCHETYPES) {
    const match = pattern.exec(subject);
    if (!match) continue;
    if (!best || match.index < best.index) {
      best = { type, index: match.index };
    }
  }
  return best ? best.type : null;
}

export function analyseTaskBrief(task: string): ProductType {
  const lower = task.toLowerCase();

  // The requested subject decides the product type. A brief such as
  // "landing page for a SaaS analytics product with ... a signup form" is a
  // landing page — the signup form is one of its sections, not its identity.
  const subjectArchetype = resolveSubjectArchetype(resolveRequestedSubject(lower));
  if (subjectArchetype) {
    return subjectArchetype;
  }

  // Ordered from most specific to most generic
  if (/\b(2d\s+game|browser\s+game|arcade|platformer|space\s+shooter|phaser|flappy|snake\s+game|pong|canvas\s+game|interactive\s+game)\b/.test(lower))
    return "game_2d";

  if (/\b(3d\s+experience|3d\s+scene|three[\s-]?js|threejs|babylon[\s-]?js|babylonjs|webgl|3d\s+model|3d\s+viewer|3d\s+solar\s+system|3d\s+animation)\b/.test(lower))
    return "experience_3d";

  if (/\b(login|sign[\s-]?in|sign[\s-]?up|register|auth|password|forgot\s+password)\b/.test(lower))
    return "login_auth";

  if (/\b(portfolio|projects\s+showcase|my\s+work|resume|curriculum\s+vitae|cv\b|personal\s+site)\b/.test(lower))
    return "portfolio";

  if (/\b(dashboard|analytics|metrics|admin\s+panel|kpi|reporting|data\s+viz)\b/.test(lower))
    return "dashboard";

  if (/\b(e[\s-]?commerce|online\s+store|shop|shopping\s+cart|product\s+list|buy\s+now|shopnova|store|catalog|cart|checkout)\b/.test(lower))
    return "ecommerce";

  if (/\b(blog|article|post|news|cms|magazine|editorial)\b/.test(lower))
    return "blog";

  if (/\b(docs|documentation|api\s+reference|developer\s+guide|readme|technical\s+guide)\b/.test(lower))
    return "documentation";

  if (/\b(automotive|automobiles?\b|cars?\b|vehicles?\b|dealership|supercars?|sports\s+cars?|motors?\b|bmw|mercedes|audi|porsche|ferrari|lamborghini|tesla|mustang|m4\b|m3\b|amg)\b/.test(lower))
    return "automotive";

  if (/\b(real\s+estate|realtor|propert(?:y|ies)|villas?\b|apartments?\b|penthouse|listing|brokerage|mansions?)\b/.test(lower))
    return "real_estate";

  if (/\b(restaurants?|cafes?|bistros?|bakery|dining|bars?\b|cocktails?|menu\b|culinary|chef|steakhouses?|pizzerias?)\b/.test(lower))
    return "restaurant_hospitality";

  if (/\b(luxury\s+fashion|haute\s+couture|timepieces?|watches?\b|jewel(?:ry|lery)|apparel\s+brand)\b/.test(lower))
    return "luxury_fashion";

  if (/\b(healthcare|medical|clinics?|doctors?|dental|dentists?|hospitals?|pharmacy|telehealth)\b/.test(lower))
    return "healthcare_medical";

  if (/\b(education|academy|schools?|university|courses?|e-learning|bootcamp|tutors?)\b/.test(lower))
    return "education";

  if (/\b(finance|fintech|banking|banks?\b|investments?|wealth|crypto|trading|insurance)\b/.test(lower))
    return "finance_fintech";

  if (/\b(entertainment|music|bands?\b|record\s+labels?|movies?|films?|cinemas?|podcasts?|gaming|game\s+studios?)\b/.test(lower))
    return "entertainment_media";

  if (/\b(travel|tourism|tours?\b|resorts?|hotels?|vacations?|destinations?|safari)\b/.test(lower))
    return "travel_tourism";

  if (/\b(saas|app\b|platform|workspace|productivity|tool|software)\b/.test(lower) &&
      !/\blanding\b/.test(lower))
    return "saas_app";

  if (/\b(landing\s+page|landing|hero\s+section|startup|product\s+page|marketing\s+page|features\s+page)\b/.test(lower))
    return "landing_page";

  if (/\b(website|web\s+app|site\b)\b/.test(lower))
    return "generic_website";

  return "generic_website";
}

// ---------------------------------------------------------------------------
// 2. selectDesignDirection — pick a visual direction
// ---------------------------------------------------------------------------

export function selectDesignDirection(productType: ProductType, task: string): DesignDirection {
  const lower = task.toLowerCase();

  switch (productType) {
    case "automotive":
      if (/\b(tech|cyber|electric|ev|futur|neon)\b/.test(lower))
        return "tech_cyberpunk";
      if (/\b(bold|race|track|vibrant|sport|red|orange)\b/.test(lower))
        return "bold_vibrant";
      return "luxury_brand"; // Automotive default is high-end luxury brand

    case "real_estate":
      if (/\b(luxury|estate|villa|penthouse|mansion|exclusive)\b/.test(lower))
        return "editorial_luxury";
      if (/\b(clean|white|minimal)\b/.test(lower))
        return "minimal_clean";
      return "editorial_luxury";

    case "restaurant_hospitality":
      if (/\b(luxury|fine\s+dining|michelin|upscale)\b/.test(lower))
        return "luxury_brand";
      return "warm_organic";

    case "luxury_fashion":
      return "luxury_brand";

    case "healthcare_medical":
      if (/\b(clean|minimal|modern)\b/.test(lower))
        return "minimal_clean";
      return "professional_corporate";

    case "education":
      if (/\b(playful|kids|fun|children)\b/.test(lower))
        return "playful_colorful";
      if (/\b(modern|tech|bootcamp|code|coding|online)\b/.test(lower))
        return "modern_saas_light";
      return "professional_corporate";

    case "finance_fintech":
      if (/\b(crypto|web3|dark|trading)\b/.test(lower))
        return "dark_saas";
      return "professional_corporate";

    case "entertainment_media":
      if (/\b(cyber|futur|neon|synth)\b/.test(lower))
        return "neon_futuristic";
      return "bold_vibrant";

    case "travel_tourism":
      if (/\b(luxury|exclusive|resort)\b/.test(lower))
        return "editorial_luxury";
      return "warm_organic";

    case "portfolio":
      if (/\b(creative\s+agency|agency|design\s+studio|studio)\b/.test(lower))
        return "creative_agency";
      if (/\b(luxury|high[\s-]?end|exclusive|refined)\b/.test(lower))
        return "luxury_brand";
      if (/\b(editorial|magazine)\b/.test(lower))
        return "editorial_luxury";
      if (/\b(brutalist|brutalism)\b/.test(lower))
        return "brutalist";
      if (/\b(minimal|clean|white|simple|understated)\b/.test(lower))
        return "minimal_clean";
      return "editorial_luxury"; // portfolios default to editorial feel

    case "landing_page":
      if (/\b(luxury|high[- ]end|premium\s+brand|boutique|exclusive)\b/.test(lower))
        return "luxury_brand";
      if (/\b(growth|founder|vc|pitch|scale|startup[\s_]growth)\b/.test(lower))
        return "startup_growth";
      if (/\b(creative\s+agency|design\s+studio|branding\s+agency)\b/.test(lower))
        return "creative_agency";
      if (/\b(glassmorphism|glass|frosted)\b/.test(lower))
        return "glassmorphism_dark";
      if (/\b(brutalist|brutalism|brutal|raw\s+design)\b/.test(lower))
        return "brutalist";
      if (/\b(saas\s+light|clean\s+saas|light\s+mode|product\s+hunt)\b/.test(lower))
        return "modern_saas_light";
      if (/\b(neon|cyberpunk|futur)\b/.test(lower))
        return "neon_futuristic";
      if (/\b(dark|midnight|night|black)\b/.test(lower) && /\b(saas|startup|tech|software)\b/.test(lower))
        return "dark_saas";
      if (/\b(bold|vibrant|energetic|bright|colorful|vivid)\b/.test(lower))
        return "bold_vibrant";
      if (/\b(minimal|clean|white|simple)\b/.test(lower))
        return "minimal_clean";
      if (/\b(startup|tech|software|api|developer)\b/.test(lower))
        return "dark_saas";
      return "bold_vibrant";

    case "dashboard":
      return "dark_saas";

    case "ecommerce":
      if (/\b(restaurant|cafe|food|coffee|bakery|bistro|kitchen|dining|warm|organic)\b/.test(lower))
        return "warm_organic";
      if (/\b(luxury|high[- ]end|premium|boutique|jewellery|jewelry|exclusive)\b/.test(lower))
        return "luxury_brand";
      if (/\b(minimal|elegant|clean)\b/.test(lower))
        return "minimal_clean";
      if (/\b(bold|sale|discount|flash|bright|fun)\b/.test(lower))
        return "bold_vibrant";
      return "minimal_clean";

    case "blog":
      return "editorial_luxury";

    case "login_auth":
      if (/\b(dark|night|midnight)\b/.test(lower))
        return "dark_saas";
      return "professional_corporate";

    case "saas_app":
      if (/\b(dark|night|midnight|black)\b/.test(lower))
        return "dark_saas";
      if (/\b(playful|fun|friendly|casual)\b/.test(lower))
        return "playful_colorful";
      return "dark_saas";

    case "documentation":
      return "minimal_clean";

    case "game_2d":
      if (/\b(playful|arcade|retro|pixel|cartoon|kids)\b/.test(lower))
        return "playful_colorful";
      return "neon_futuristic";

    case "experience_3d":
      if (/\b(cyber|space|scifi|sci-fi|neon|dark)\b/.test(lower))
        return "tech_cyberpunk";
      return "neon_futuristic";

    case "generic_website":
      if (/\b(restaurant|cafe|food|coffee|bakery|bistro|kitchen|eat|dining)\b/.test(lower))
        return "warm_organic";
      if (/\b(tech|cyber|hack|neon|futur)\b/.test(lower))
        return "tech_cyberpunk";
      if (/\b(playful|fun|children|kids|game|cartoon)\b/.test(lower))
        return "playful_colorful";
      if (/\b(corporate|enterprise|professional|business|law|finance|consult)\b/.test(lower))
        return "professional_corporate";
      if (/\b(luxury|high[- ]end|premium|boutique|jewellery|jewelry|exclusive)\b/.test(lower))
        return "luxury_brand";
      if (/\b(startup|growth|founder|vc|pitch|saas\s+landing)\b/.test(lower))
        return "startup_growth";
      if (/\b(creative\s+agency|design\s+studio|branding\s+agency)\b/.test(lower))
        return "creative_agency";
      if (/\b(glassmorphism|glass|frosted)\b/.test(lower))
        return "glassmorphism_dark";
      if (/\b(brutalist|brutalism|brutal|raw\s+design)\b/.test(lower))
        return "brutalist";
      if (/\b(saas\s+light|clean\s+saas|product\s+hunt)\b/.test(lower))
        return "modern_saas_light";
      if (/\b(magazine|editorial|journalism|newspaper)\b/.test(lower))
        return "editorial_magazine";
      if (/\b(neon|cyberpunk)\b/.test(lower))
        return "neon_futuristic";
      return "professional_corporate";

    default:
      return "professional_corporate";
  }
}

// ---------------------------------------------------------------------------
// 3. buildDesignTokens — distinct palette per direction
// ---------------------------------------------------------------------------

export function buildDesignTokens(direction: DesignDirection, colorScheme: ColorScheme): DesignTokens {
  // Note: colorScheme "light" overrides dark-direction tokens where it makes sense.
  // For now, most directions already encode their own light/dark preference.

  switch (direction) {
    case "minimal_clean":
      return {
        bgPrimary: colorScheme === "dark" ? "#0f172a" : "#ffffff",
        bgSurface: colorScheme === "dark" ? "#1e293b" : "#f8fafc",
        bgCard: colorScheme === "dark" ? "#334155" : "#f1f5f9",
        textPrimary: colorScheme === "dark" ? "#f8fafc" : "#0f172a",
        textSecondary: colorScheme === "dark" ? "#94a3b8" : "#475569",
        accentPrimary: "#6366f1",
        accentHover: "#4f46e5",
        borderSubtle: colorScheme === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)",
        shadowCard: "0 4px 16px -4px rgba(99,102,241,0.15), 0 2px 8px -2px rgba(0,0,0,0.1)",
        radiusMd: "16px",
        radiusSm: "8px",
        gradientHero: "linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)",
        gradientAccent: "linear-gradient(90deg, #6366f1, #4f46e5)",
      };

    case "bold_vibrant":
      return {
        bgPrimary: "#060B18",
        bgSurface: "#0D1526",
        bgCard: "#162030",
        textPrimary: "#ffffff",
        textSecondary: "#a8b4c8",
        accentPrimary: "#FF6B35",
        accentHover: "#ff8c5a",
        borderSubtle: "rgba(255,107,53,0.15)",
        shadowCard: "0 8px 32px -8px rgba(255,107,53,0.3), 0 4px 12px -4px rgba(0,0,0,0.4)",
        radiusMd: "6px",
        radiusSm: "4px",
        gradientHero: "linear-gradient(135deg, #FF6B35 0%, #ff2d78 100%)",
        gradientAccent: "linear-gradient(90deg, #FF6B35, #ff8c5a)",
      };

    case "professional_corporate":
      return {
        bgPrimary: colorScheme === "dark" ? "#1a202c" : "#f0f4f8",
        bgSurface: colorScheme === "dark" ? "#2d3748" : "#ffffff",
        bgCard: colorScheme === "dark" ? "#4a5568" : "#ffffff",
        textPrimary: colorScheme === "dark" ? "#f7fafc" : "#1e293b",
        textSecondary: colorScheme === "dark" ? "#a0aec0" : "#64748b",
        accentPrimary: "#2563eb",
        accentHover: "#1d4ed8",
        borderSubtle: colorScheme === "dark" ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)",
        shadowCard: "0 2px 8px -2px rgba(37,99,235,0.12), 0 1px 4px -1px rgba(0,0,0,0.08)",
        radiusMd: "8px",
        radiusSm: "4px",
        gradientHero: "linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)",
        gradientAccent: "linear-gradient(90deg, #2563eb, #1d4ed8)",
      };

    case "warm_organic":
      return {
        bgPrimary: "#FEF9F0",
        bgSurface: "#FDF3E3",
        bgCard: "#FFFFFF",
        textPrimary: "#3D2B1F",
        textSecondary: "#7A5C4A",
        accentPrimary: "#D97706",
        accentHover: "#B45309",
        borderSubtle: "rgba(61,43,31,0.1)",
        shadowCard: "0 4px 16px -4px rgba(217,119,6,0.2), 0 2px 8px -2px rgba(0,0,0,0.08)",
        radiusMd: "20px",
        radiusSm: "12px",
        gradientHero: "linear-gradient(135deg, #D97706 0%, #B45309 100%)",
        gradientAccent: "linear-gradient(90deg, #D97706, #f59e0b)",
      };

    case "tech_cyberpunk":
      return {
        bgPrimary: "#05070F",
        bgSurface: "#0A0E1A",
        bgCard: "#0F1525",
        textPrimary: "#E0F2FE",
        textSecondary: "#7DD3FC",
        accentPrimary: "#22D3EE",
        accentHover: "#06B6D4",
        borderSubtle: "rgba(34,211,238,0.2)",
        shadowCard: "0 0 20px rgba(34,211,238,0.2), 0 4px 16px rgba(0,0,0,0.5)",
        radiusMd: "4px",
        radiusSm: "2px",
        gradientHero: "linear-gradient(135deg, #22D3EE 0%, #0891b2 100%)",
        gradientAccent: "linear-gradient(90deg, #22D3EE, #06B6D4)",
      };

    case "editorial_luxury":
      return {
        bgPrimary: "#FAFAF5",
        bgSurface: "#F5F5EE",
        bgCard: "#FFFFFF",
        textPrimary: "#1C1C1E",
        textSecondary: "#6B6B6B",
        accentPrimary: "#B8963E",
        accentHover: "#9A7B2E",
        borderSubtle: "rgba(28,28,30,0.1)",
        shadowCard: "0 4px 24px -6px rgba(184,150,62,0.15), 0 2px 8px rgba(0,0,0,0.06)",
        radiusMd: "4px",
        radiusSm: "2px",
        gradientHero: "linear-gradient(135deg, #B8963E 0%, #9A7B2E 100%)",
        gradientAccent: "linear-gradient(90deg, #B8963E, #d4a853)",
      };

    case "playful_colorful":
      return {
        bgPrimary: "#FFFFFF",
        bgSurface: "#F0FFF4",
        bgCard: "#FFFFFF",
        textPrimary: "#1A1A2E",
        textSecondary: "#4A5568",
        accentPrimary: "#FF6B6B",
        accentHover: "#FF4040",
        borderSubtle: "rgba(255,107,107,0.2)",
        shadowCard: "0 8px 24px -6px rgba(255,107,107,0.25), 0 4px 12px rgba(0,0,0,0.08)",
        radiusMd: "24px",
        radiusSm: "16px",
        gradientHero: "linear-gradient(135deg, #FF6B6B 0%, #4ecdc4 100%)",
        gradientAccent: "linear-gradient(90deg, #FF6B6B, #FF4040)",
      };

    case "dark_saas":
      return {
        bgPrimary: "#0F1117",
        bgSurface: "#1A1F2E",
        bgCard: "#232938",
        textPrimary: "#f8fafc",
        textSecondary: "#94a3b8",
        accentPrimary: "#60a5fa",
        accentHover: "#3b82f6",
        borderSubtle: "rgba(255,255,255,0.06)",
        shadowCard: "0 8px 24px -6px rgba(96,165,250,0.15), 0 4px 12px rgba(0,0,0,0.3)",
        radiusMd: "10px",
        radiusSm: "6px",
        gradientHero: "linear-gradient(135deg, #60a5fa 0%, #818cf8 100%)",
        gradientAccent: "linear-gradient(90deg, #60a5fa, #3b82f6)",
      };

    case "luxury_brand":
      return {
        bgPrimary: "#0a0a0a",
        bgSurface: "#121212",
        bgCard: "#1a1410",
        textPrimary: "#F5F5F0",
        textSecondary: "#A8945C",
        accentPrimary: "#C9A84C",
        accentHover: "#E8C97C",
        borderSubtle: "rgba(201,168,76,0.15)",
        shadowCard: "0 4px 24px -6px rgba(201,168,76,0.15), 0 2px 8px rgba(0,0,0,0.06)",
        radiusMd: "4px",
        radiusSm: "2px",
        gradientHero: "linear-gradient(135deg, #C9A84C 0%, #8B6914 100%)",
        gradientAccent: "linear-gradient(90deg, #C9A84C, #E8C97C)",
      };

    case "startup_growth":
      return {
        bgPrimary: "#0f0c1a",
        bgSurface: "#1a1530",
        bgCard: "#241e40",
        textPrimary: "#ffffff",
        textSecondary: "#e2d5f1",
        accentPrimary: "#f093fb",
        accentHover: "#f5576c",
        borderSubtle: "rgba(240,147,251,0.2)",
        shadowCard: "0 8px 32px -8px rgba(240,147,251,0.3), 0 4px 12px -4px rgba(0,0,0,0.4)",
        radiusMd: "6px",
        radiusSm: "4px",
        gradientHero: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        gradientAccent: "linear-gradient(90deg, #f093fb, #f5576c)",
      };

    case "creative_agency":
      return {
        bgPrimary: "#000000",
        bgSurface: "#111111",
        bgCard: "#0a0a0a",
        textPrimary: "#ffffff",
        textSecondary: "#e0e0e0",
        accentPrimary: "#FFD60A",
        accentHover: "#FFB800",
        borderSubtle: "rgba(255,214,10,0.2)",
        shadowCard: "0 8px 32px -8px rgba(255,214,10,0.3), 0 4px 12px -4px rgba(0,0,0,0.4)",
        radiusMd: "4px",
        radiusSm: "2px",
        gradientHero: "linear-gradient(135deg, #FFD60A 0%, #FF6B00 100%)",
        gradientAccent: "linear-gradient(90deg, #FFD60A, #FFB800)",
      };

    case "glassmorphism_dark":
      return {
        bgPrimary: "#0f0c29",
        bgSurface: "#302b63",
        bgCard: "#24243e",
        textPrimary: "#ffffff",
        textSecondary: "#d0d4f0",
        accentPrimary: "#bf5af2",
        accentHover: "#ff2d78",
        borderSubtle: "rgba(255,255,255,0.1)",
        shadowCard: "0 4px 24px -6px rgba(191,90,242,0.15), 0 2px 8px rgba(0,0,0,0.06)",
        radiusMd: "8px",
        radiusSm: "4px",
        gradientHero: "linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%)",
        gradientAccent: "linear-gradient(90deg, #bf5af2, #ff2d78)",
      };

    case "brutalist":
      return {
        bgPrimary: "#ffffff",
        bgSurface: "#f0f0f0",
        bgCard: "#f5f5f5",
        textPrimary: "#000000",
        textSecondary: "#333333",
        accentPrimary: "#FF0000",
        accentHover: "#CC0000",
        borderSubtle: "rgba(255,0,0,0.15)",
        shadowCard: "4px 4px 0px #000000",
        radiusMd: "0px",
        radiusSm: "0px",
        gradientHero: "none",
        gradientAccent: "none",
      };

    case "modern_saas_light":
      return {
        bgPrimary: "#f8fafc",
        bgSurface: "#e2e8f0",
        bgCard: "#ffffff",
        textPrimary: "#0f172a",
        textSecondary: "#64748b",
        accentPrimary: "#3b82f6",
        accentHover: "#60a5fa",
        borderSubtle: "rgba(59,130,246,0.1)",
        shadowCard: "0 4px 16px -4px rgba(59,130,246,0.12), 0 1px 4px -1px rgba(0,0,0,0.08)",
        radiusMd: "12px",
        radiusSm: "6px",
        gradientHero: "linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)",
        gradientAccent: "linear-gradient(90deg, #3b82f6, #60a5fa)",
      };

    case "editorial_magazine":
      return {
        bgPrimary: "#f5f5f0",
        bgSurface: "#ebe9e0",
        bgCard: "#ffffff",
        textPrimary: "#1a1a1a",
        textSecondary: "#333333",
        accentPrimary: "#c0392b",
        accentHover: "#e74c3c",
        borderSubtle: "rgba(26,26,26,0.1)",
        shadowCard: "0 4px 16px -4px rgba(26,26,26,0.1), 0 2px 8px rgba(0,0,0,0.05)",
        radiusMd: "4px",
        radiusSm: "2px",
        gradientHero: "linear-gradient(135deg, #1a1a1a 0%, #c0392b 100%)",
        gradientAccent: "linear-gradient(90deg, #c0392b, #e74c3c)",
      };

    case "neon_futuristic":
      return {
        bgPrimary: "#050508",
        bgSurface: "#0d0520",
        bgCard: "#100a18",
        textPrimary: "#e8d4f0",
        textSecondary: "#bf5af2",
        accentPrimary: "#bf5af2",
        accentHover: "#ff2d78",
        borderSubtle: "rgba(191,90,242,0.2)",
        shadowCard: "0 0 20px rgba(191,90,242,0.3), 0 4px 16px rgba(0,0,0,0.5)",
        radiusMd: "6px",
        radiusSm: "4px",
        gradientHero: "linear-gradient(135deg, #bf5af2 0%, #ff2d78 100%)",
        gradientAccent: "linear-gradient(90deg, #bf5af2, #ff2d78)",
      };

    default:
      return {
        bgPrimary: "#0F1117",
        bgSurface: "#1A1F2E",
        bgCard: "#232938",
        textPrimary: "#f8fafc",
        textSecondary: "#94a3b8",
        accentPrimary: "#60a5fa",
        accentHover: "#3b82f6",
        borderSubtle: "rgba(255,255,255,0.06)",
        shadowCard: "0 8px 24px -6px rgba(96,165,250,0.15), 0 4px 12px rgba(0,0,0,0.3)",
        radiusMd: "10px",
        radiusSm: "6px",
        gradientHero: "linear-gradient(135deg, #60a5fa 0%, #818cf8 100%)",
        gradientAccent: "linear-gradient(90deg, #60a5fa, #3b82f6)",
      };
  }
}

// ---------------------------------------------------------------------------
// 4. buildTypography — distinct font stacks per direction
// ---------------------------------------------------------------------------

export function buildTypography(direction: DesignDirection): DesignTypography {
  switch (direction) {
    case "editorial_luxury":
      return {
        fontStack: 'Georgia, "Palatino Linotype", Palatino, serif',
        heroSize: "3.5rem",
        h2Size: "2.25rem",
        bodySize: "1.1rem",
        fontDisplay: "'Cormorant Garamond', Georgia, serif",
        googleFontsUrl: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;500;600&family=Montserrat:wght@300;400;500;600&display=swap",
      };

    case "minimal_clean":
      return {
        fontStack: '"Inter", "SF Pro Display", system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
        heroSize: "3rem",
        h2Size: "2rem",
        bodySize: "1rem",
      };

    case "bold_vibrant":
      return {
        fontStack: '"Arial Black", Impact, "Haettenschweiler", system-ui, sans-serif',
        heroSize: "4rem",
        h2Size: "2.5rem",
        bodySize: "1rem",
      };

    case "professional_corporate":
      return {
        fontStack: '"Segoe UI", Arial, Helvetica, "Noto Sans", sans-serif',
        heroSize: "2.5rem",
        h2Size: "1.875rem",
        bodySize: "1rem",
      };

    case "warm_organic":
      return {
        fontStack: 'Georgia, Palatino, "Bookman Old Style", serif',
        heroSize: "2.75rem",
        h2Size: "2rem",
        bodySize: "1.05rem",
      };

    case "tech_cyberpunk":
      return {
        fontStack: '"Courier New", Consolas, "Lucida Console", monospace',
        heroSize: "3.5rem",
        h2Size: "2.25rem",
        bodySize: "0.95rem",
        monoStack: '"Courier New", monospace',
      };

    case "playful_colorful":
      return {
        fontStack: '"Trebuchet MS", "Lucida Grande", Verdana, system-ui, sans-serif',
        heroSize: "3rem",
        h2Size: "2rem",
        bodySize: "1.05rem",
      };

    case "dark_saas":
      return {
        fontStack: '"Inter", "SF Pro Display", "Helvetica Neue", system-ui, sans-serif',
        heroSize: "3.25rem",
        h2Size: "2.125rem",
        bodySize: "1rem",
        fontDisplay: '"Inter", system-ui, sans-serif',
        googleFontsUrl: "https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap",
      };

    case "luxury_brand":
      return {
        fontStack: '"Playfair Display", Georgia, serif',
        heroSize: "4rem",
        h2Size: "2.5rem",
        bodySize: "1rem",
        fontDisplay: '"Playfair Display", Georgia, serif',
        googleFontsUrl: "https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=Jost:wght@300;400;500&display=swap",
      };

    case "startup_growth":
      return {
        fontStack: '"Plus Jakarta Sans", "Inter", system-ui, sans-serif',
        heroSize: "3.75rem",
        h2Size: "2.25rem",
        bodySize: "1.05rem",
        fontDisplay: '"Plus Jakarta Sans", system-ui, sans-serif',
        googleFontsUrl: "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap",
      };

    case "creative_agency":
      return {
        fontStack: '"Space Grotesk", "Arial Black", system-ui, sans-serif',
        heroSize: "5rem",
        h2Size: "3rem",
        bodySize: "1.05rem",
        fontDisplay: '"Space Grotesk", system-ui, sans-serif',
        googleFontsUrl: "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&display=swap",
      };

    case "glassmorphism_dark":
      return {
        fontStack: '"Outfit", "Inter", system-ui, sans-serif',
        heroSize: "3.5rem",
        h2Size: "2.25rem",
        bodySize: "1rem",
        fontDisplay: '"Outfit", system-ui, sans-serif',
        googleFontsUrl: "https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap",
      };

    case "brutalist":
      return {
        fontStack: '"Bebas Neue", "Arial Black", Impact, sans-serif',
        heroSize: "6rem",
        h2Size: "3.5rem",
        bodySize: "1rem",
        fontDisplay: '"Bebas Neue", Impact, sans-serif',
        googleFontsUrl: "https://fonts.googleapis.com/css2?family=Bebas+Neue&family=IBM+Plex+Mono:wght@400;500&display=swap",
        monoStack: '"IBM Plex Mono", monospace',
      };

    case "modern_saas_light":
      return {
        fontStack: '"Geist", "Inter", system-ui, sans-serif',
        heroSize: "3.25rem",
        h2Size: "2rem",
        bodySize: "1rem",
        fontDisplay: '"Geist", "Inter", system-ui, sans-serif',
        googleFontsUrl: "https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap",
      };

    case "editorial_magazine":
      return {
        fontStack: '"Libre Baskerville", Georgia, serif',
        heroSize: "4rem",
        h2Size: "2.5rem",
        bodySize: "1.1rem",
        fontDisplay: '"Libre Baskerville", Georgia, serif',
        googleFontsUrl: "https://fonts.googleapis.com/css2?family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&family=Source+Sans+3:wght@300;400;600&display=swap",
      };

    case "neon_futuristic":
      return {
        fontStack: '"Orbitron", "Courier New", monospace',
        heroSize: "3.5rem",
        h2Size: "2.25rem",
        bodySize: "0.95rem",
        fontDisplay: '"Orbitron", monospace',
        googleFontsUrl: "https://fonts.googleapis.com/css2?family=Orbitron:wght@400;500;700;900&family=Share+Tech+Mono&display=swap",
        monoStack: '"Share Tech Mono", monospace',
      };

    default:
      return {
        fontStack: '"Inter", "SF Pro Display", "Helvetica Neue", system-ui, sans-serif',
        heroSize: "3.25rem",
        h2Size: "2.125rem",
        bodySize: "1rem",
      };
  }
}

// ---------------------------------------------------------------------------
// 5. buildSpacing — spacing scale per product type
// ---------------------------------------------------------------------------

export function buildSpacing(productType: ProductType): DesignSpacing {
  switch (productType) {
    case "automotive":
    case "luxury_fashion":
      return { heroVertical: "6rem", sectionVertical: "5.5rem", cardPadding: "2.25rem" };

    case "real_estate":
    case "travel_tourism":
      return { heroVertical: "5.5rem", sectionVertical: "4.5rem", cardPadding: "2rem" };

    case "restaurant_hospitality":
      return { heroVertical: "5rem", sectionVertical: "4.5rem", cardPadding: "2rem" };

    case "healthcare_medical":
    case "finance_fintech":
    case "education":
      return { heroVertical: "4rem", sectionVertical: "3.5rem", cardPadding: "1.75rem" };

    case "entertainment_media":
      return { heroVertical: "5.5rem", sectionVertical: "4.5rem", cardPadding: "2rem" };

    case "portfolio":
    case "blog":
      return { heroVertical: "6rem", sectionVertical: "5rem", cardPadding: "2.5rem" };

    case "dashboard":
    case "saas_app":
      return { heroVertical: "3rem", sectionVertical: "3rem", cardPadding: "1.5rem" };

    case "login_auth":
      return { heroVertical: "2rem", sectionVertical: "2rem", cardPadding: "2rem" };

    case "documentation":
      return { heroVertical: "3rem", sectionVertical: "3rem", cardPadding: "1.75rem" };

    case "game_2d":
    case "experience_3d":
      return { heroVertical: "1.5rem", sectionVertical: "2rem", cardPadding: "1.25rem" };

    case "ecommerce":
      return { heroVertical: "4rem", sectionVertical: "3.5rem", cardPadding: "1.5rem" };

    default:
      return { heroVertical: "5rem", sectionVertical: "4rem", cardPadding: "2rem" };
  }
}

// ---------------------------------------------------------------------------
// 6. expectedSections — sections for browser verification
// ---------------------------------------------------------------------------

function buildExpectedSections(productType: ProductType): string[] {
  switch (productType) {
    case "automotive":
      return ["Navigation", "Vehicle Hero", "Key Specifications", "Exterior & Interior", "Vehicle Gallery", "Test Drive Enquiry", "Footer"];
    case "real_estate":
      return ["Navigation", "Property Hero", "Featured Properties", "Property Details", "Amenities & Floor Plan", "Agent Contact", "Footer"];
    case "restaurant_hospitality":
      return ["Navigation", "Atmosphere Hero", "Curated Menu", "Chef's Story", "Dining Gallery", "Reservation Form", "Hours & Location", "Footer"];
    case "luxury_fashion":
      return ["Navigation", "Editorial Hero", "Collection Showcase", "Craftsmanship", "Product Spotlight", "Client Services", "Footer"];
    case "healthcare_medical":
      return ["Navigation", "Medical Hero", "Care Services", "Doctor Profiles", "Patient Reviews", "Book Appointment", "Footer"];
    case "education":
      return ["Navigation", "Academy Hero", "Curriculum", "Instructor Profiles", "Student Outcomes", "Enrollment CTA", "Footer"];
    case "finance_fintech":
      return ["Navigation", "Fintech Hero", "Financial Solutions", "Security Standards", "Rate Calculator", "Open Account Form", "Footer"];
    case "entertainment_media":
      return ["Navigation", "Media Hero", "Featured Releases", "Event Schedule", "Media Gallery", "VIP Tickets", "Footer"];
    case "travel_tourism":
      return ["Navigation", "Destination Hero", "Featured Itineraries", "Experience Highlights", "Guest Reviews", "Booking Enquiry", "Footer"];
    case "landing_page": return ["Navigation", "Hero", "Features", "Call to Action", "Footer"];
    case "portfolio":    return ["Navigation", "About", "Projects", "Skills", "Contact"];
    case "dashboard":    return ["Sidebar", "Stats", "Data Table", "Charts"];
    case "ecommerce":    return ["Navigation", "Hero", "Products", "Cart"];
    case "blog":         return ["Navigation", "Hero", "Articles", "Categories"];
    case "login_auth":   return ["Login Form", "Email Input", "Password Input", "Submit Button"];
    case "saas_app":     return ["Navigation", "Hero", "Features", "Pricing", "Footer"];
    case "documentation":return ["Sidebar Navigation", "Content", "Code Examples"];
    case "game_2d":      return ["Game Canvas Container", "Score and Status HUD", "Control Guide / Instructions", "Restart / Pause Controls"];
    case "experience_3d":return ["3D WebGL Canvas", "Interactive Controls Panel", "Scene Information Overlay", "Performance / Quality Toggle"];
    default:             return ["Navigation", "Hero", "Content", "Footer"];
  }
}

export function buildRequiredVisualAssets(productType: ProductType, task: string): RequiredVisualAsset[] {
  const lower = task.toLowerCase();

  switch (productType) {
    case "automotive": {
      const isBmw = /bmw|m4|m3/.test(lower);
      const isPorsche = /porsche|911/.test(lower);
      const brand = isBmw ? "BMW M4" : isPorsche ? "Porsche 911" : "luxury sports car";
      return [
        { slot: "hero", description: `Full-width dramatic exterior ${brand} hero photography`, query: `${brand} exterior`, aspectRatio: "16:9" },
        { slot: "feature", description: `${brand} front fascia aerodynamic styling and headlights`, query: `${brand} front`, aspectRatio: "4:3" },
        { slot: "detail", description: `${brand} cockpit sport seats, steering wheel and digital display`, query: `${brand} interior`, aspectRatio: "4:3" },
        { slot: "gallery", description: `${brand} rear diffuser, wheels and quad exhaust`, query: `${brand} rear`, aspectRatio: "4:3" },
        { slot: "showcase", description: `Showroom vehicle collection models (coupe, roadster, track edition)`, query: `luxury sports car collection`, aspectRatio: "4:3" },
      ];
    }
    case "real_estate":
      return [
        { slot: "hero", description: "Architectural luxury villa or penthouse exterior with pool", query: "luxury villa modern architecture", aspectRatio: "16:9" },
        { slot: "feature", description: "Spacious contemporary open-plan living room", query: "contemporary luxury living room", aspectRatio: "4:3" },
        { slot: "detail", description: "Custom gourmet kitchen and island", query: "designer kitchen luxury", aspectRatio: "4:3" },
      ];
    case "restaurant_hospitality":
      return [
        { slot: "hero", description: "Sophisticated fine dining restaurant ambiance", query: "fine dining restaurant interior", aspectRatio: "16:9" },
        { slot: "feature", description: "Master culinary plated dish with artistic presentation", query: "gourmet plated dish", aspectRatio: "1:1" },
        { slot: "detail", description: "Executive chef preparing artisanal culinary creations", query: "chef cooking restaurant kitchen", aspectRatio: "4:3" },
      ];
    case "luxury_fashion":
      return [
        { slot: "hero", description: "Haute horlogerie or luxury fashion editorial hero showcase", query: "luxury timepiece watch", aspectRatio: "16:9" },
        { slot: "detail", description: "Macro craftsmanship detail of mechanical movement or materials", query: "luxury watch dial detail", aspectRatio: "1:1" },
      ];
    case "portfolio":
      return [
        { slot: "hero", description: "Creative workspace setup and design studio showcase", query: "minimal designer workspace", aspectRatio: "16:9" },
      ];
    default:
      return [
        { slot: "hero", description: "High-performance modern workspace and digital environment", query: "modern tech workspace", aspectRatio: "16:9" },
      ];
  }
}

// ---------------------------------------------------------------------------
// 7. generateDesignSpec — compose the full spec
// ---------------------------------------------------------------------------

// Prefer product illustration over stock photos of unrelated products.
export function visualConcept(task: string): {
  direction: DesignDirection;
  palette: [string, string, string, string];
  composition: string;
  sections: string[];
} | null {
  task = task.split("\n\nVerification suggestion within the requested scope only:")[0];
  if (/\b(photo(?:graphy|graphs?|s|realistic)?|images?|pictures?|existing|uploaded|provided|dashboard|login|admin|analytics|backend|api|game)\b/i.test(task)) return null;
  if (/\b(ice[ -]?cream|gelato|desserts?|cupcakes?|donuts?|doughnuts?|candy|popsicles?)\b|ஐஸ்கிரீம்/i.test(task)) return {
    direction: "playful_colorful", palette: ["#FFF5DB", "#381734", "#AC1453", "#FFC8DD"],
    composition: "Playful confectionery packaging. Pair a short chunky headline with a large original inline SVG of the actual dessert. Draw layers, texture, highlights and a contact shadow. Repeat a scalloped motif once. Give each flavour its own colour and make selection update the featured illustration and description.",
    sections: ["Wordmark and anchor navigation", "Product hero", "Interactive flavour menu", "Visit or contact", "Footer"],
  };
  if (/\b(coffee|bakery|pastry|croissants?|tea shop|cafe|patisserie)\b/i.test(task)) return {
    direction: "warm_organic", palette: ["#FFF4DE", "#381B10", "#913618", "#F3C773"],
    composition: "Independent neighbourhood cafe. Oversized editorial serif, asymmetric cream and ochre panels, hand-drawn inline SVG of the signature product with tactile linework. Use a typeset menu with functional category filters.",
    sections: ["Wordmark", "Signature product", "Filterable menu", "Visit", "Footer"],
  };
  if (/\b(florists?|flower shop|plant shop|plant nursery|botanical|houseplants?)\b/i.test(task)) return {
    direction: "warm_organic", palette: ["#F4F5DC", "#103631", "#135B46", "#FBC1A2"],
    composition: "Botanical print catalogue. Tall serif type next to an original layered inline SVG with overlapping leaves, stems and fine veins. Alternate large specimens with compact labelled entries and a working care or occasion selector.",
    sections: ["Navigation", "Featured specimen", "Collection", "Care or occasion selector", "Contact"],
  };
  return null;
}

export function generateDesignSpec(task: string): DesignSpec {
  task = task.split("\n\nVerification suggestion within the requested scope only:")[0];
  const productType = analyseTaskBrief(task);
  const art = visualConcept(task);
  const usePalette = art && !/\b(dark|black|light|minimal|luxury|monochrome|corporate|neutral|red|blue|green|purple|pink)\b|#[\da-f]{3,8}\b/i.test(task);
  const direction = usePalette ? art.direction : selectDesignDirection(productType, task);
  const lower = task.toLowerCase();
  let colorScheme: ColorScheme = "dark";
  if (/\b(light\s+(theme|mode)|white\s+theme|bright\s+theme|day\s+mode)\b/.test(lower)) {
    colorScheme = "light";
  } else if (direction === "editorial_luxury" || direction === "warm_organic" ||
             direction === "minimal_clean" || direction === "playful_colorful" ||
             direction === "professional_corporate" || direction === "modern_saas_light" ||
             direction === "editorial_magazine" || direction === "brutalist") {
    // These directions have their own light defaults
    colorScheme = "light";
  }

  const tokens = buildDesignTokens(direction, colorScheme);
  const typography = buildTypography(direction);
  const spacing = buildSpacing(productType);
  const expectedSections = buildExpectedSections(productType);

  const directionLabels: Record<DesignDirection, string> = {
    minimal_clean: "Minimal & Clean — generous whitespace, indigo accent, elegant type",
    bold_vibrant: "Bold & Vibrant — dark canvas with vivid orange accent, heavy typography",
    professional_corporate: "Professional Corporate — structured grid, muted blue accent, formal",
    warm_organic: "Warm & Organic — cream background, earthy terracotta tones, serif type",
    tech_cyberpunk: "Tech / Cyberpunk — near-black with cyan neon accents, monospace",
    editorial_luxury: "Editorial Luxury — off-white, gold accent, serif typography, refined spacing",
    playful_colorful: "Playful & Colourful — white canvas, coral/teal accents, rounded corners",
    dark_saas: "Dark SaaS — deep surface, blue/violet accents, utility-focused layout",
    luxury_brand: "Luxury Brand — near-black with gold accents, Playfair Display, ultra-premium feel",
    startup_growth: "Startup Growth — deep purple gradient, vibrant accent, Plus Jakarta Sans",
    creative_agency: "Creative Agency — pure black with yellow accent, bold Space Grotesk, high contrast",
    glassmorphism_dark: "Glassmorphism Dark — deep purple backdrop, frosted glass cards, purple/pink accent",
    brutalist: "Brutalist — stark white/black, red accent, Bebas Neue, zero radius, raw borders",
    modern_saas_light: "Modern SaaS Light — clean white, blue accent, Inter, Product Hunt-style polish",
    editorial_magazine: "Editorial Magazine — warm off-white, Libre Baskerville, red accent, newspaper grid",
    neon_futuristic: "Neon Futuristic — near-black, Orbitron font, purple/pink neon glow effects",
  };

  const visualAssets = art ? [] : buildRequiredVisualAssets(productType, task);
  if (usePalette) {
    const [paper, ink, accent, highlight] = art.palette;
    Object.assign(tokens, {
      bgPrimary: paper, bgSurface: highlight, textPrimary: ink, accentPrimary: accent,
      accentHover: ink, gradientHero: paper, gradientAccent: accent,
      borderSubtle: ink + "24", shadowCard: "0 10px 28px " + ink + "12",
    });
  }

  return {
    productType,
    direction,
    colorScheme,
    tokens,
    typography,
    spacing,
    visualSummary: art ? art.composition : directionLabels[direction],
    expectedSections: art && !/\b(cart|checkout|ecommerce|e-commerce|delivery|online store)\b/i.test(task) ? art.sections : expectedSections,
    useAnimations: true,
    qualityGuideVersion: WEBSITE_DESIGN_GUIDE_VERSION,
    principlesVersion: WEBSITE_50_PRINCIPLES_VERSION,
    qualityChecklist: buildQualityChecklist(productType, task),
    principlesEvaluations: evaluatePrinciplesApplicability(task, productType).evaluations,
    industry: productType,
    visualAssets,
  };
}

// ---------------------------------------------------------------------------
// 8. formatDesignSpecForPrompt — human-readable string for system prompt
// ---------------------------------------------------------------------------

export function formatDesignSpecForPrompt(spec: DesignSpec): string {
  const t = spec.tokens;
  const ty = spec.typography;
  const sp = spec.spacing;

  const googleFontsSection = ty.googleFontsUrl
    ? `**Google Fonts Import (add to HTML <head>):**
   <link rel="preconnect" href="https://fonts.googleapis.com">
   <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
   <link href="${ty.googleFontsUrl}" rel="stylesheet>`
    : "";

  const assetsSection = spec.visualAssets && spec.visualAssets.length > 0
    ? `\n**Required Real Photography Assets (MANDATORY — DO NOT USE ABSTRACT SVG SHAPES FOR REAL OBJECTS):**\n` +
      spec.visualAssets.map((a, i) => `  ${i + 1}. [${a.slot.toUpperCase()}] ${a.description} (Recommended query: "${a.query}", aspect-ratio: ${a.aspectRatio})`).join("\n") +
      `\n  * Real Photography Rule: For vehicles, properties, culinary dishes, and luxury items, genuine photographic assets must be provisioned and verified.` +
      `\n  * Asset Path Rule: When referencing downloaded image assets in HTML/JSX, use relative paths matching the asset manifest (e.g. 'images/<name>.jpg' or '/images/<name>.jpg'). NEVER invent fictitious non-existent paths. NEVER use placeholder alt text like 'Sports car model 1'. Provide authentic, accessible alt text describing the vehicle or scene.`
    : "";

  return `
**Product Type:** ${spec.productType.replace(/_/g, " ")}
**Design Direction:** ${spec.direction.replace(/_/g, " ")} — ${spec.visualSummary}
**Color Scheme:** ${spec.colorScheme}
**Quality Guide Version:** ${spec.qualityGuideVersion}
**50 Principles Framework Version:** ${spec.principlesVersion ?? WEBSITE_50_PRINCIPLES_VERSION}

**CSS Design Tokens (use in :root):**
  --bg-primary:      ${t.bgPrimary}
  --bg-surface:      ${t.bgSurface}
  --bg-card:         ${t.bgCard}
  --text-primary:    ${t.textPrimary}
  --text-secondary:  ${t.textSecondary}
  --accent-primary:  ${t.accentPrimary}
  --accent-hover:    ${t.accentHover}
  --border-subtle:   ${t.borderSubtle}
  --shadow-card:     ${t.shadowCard}
  --radius-md:       ${t.radiusMd}
  --radius-sm:       ${t.radiusSm}
  --gradient-hero:   ${t.gradientHero}
  --gradient-accent: ${t.gradientAccent}

**Typography:**
  Font stack:  ${ty.fontStack}
  Hero:        ${ty.heroSize}
  H2:          ${ty.h2Size}
  Body:        ${ty.bodySize}${ty.monoStack ? `\n  Mono:        ${ty.monoStack}` : ""}${ty.fontDisplay ? `\n  Display:     ${ty.fontDisplay}` : ""}

**Spacing:**
  Hero vertical padding:    ${sp.heroVertical}
  Section vertical padding: ${sp.sectionVertical}
  Card padding:             ${sp.cardPadding}

**Responsive Layout Rules (MANDATORY for 320px to 1920px viewports):**
  Container: .container { width: 100%; max-width: 1200px; margin: 0 auto; padding: 0 1rem; }
  Mobile Container: @media (max-width: 480px) { .container { padding: 0 0.75rem; } } (never 2rem/32px on mobile)
  Fluid Heading: h1 { font-size: clamp(2rem, 5vw, ${ty.heroSize}); word-break: break-word; overflow-wrap: break-word; }
  Adaptive Grid: grid-template-columns: repeat(auto-fill, minmax(min(260px, 100%), 1fr)); (fits 320px screens)
  Mobile Navigation: @media (max-width: 768px) { .navbar .container { flex-wrap: wrap; } .nav-links { pointer-events: none; visibility: hidden; } .nav-links.open { pointer-events: auto; visibility: visible; transform: translateY(0); } }
  CSS Nesting: Never nest @media blocks inside other @media blocks in standard CSS.

**Expected Sections (verify these exist):**
  ${spec.expectedSections.join(", ")}

**Animations:** ${spec.useAnimations ? "Enabled — add entrance/hover transitions. ALWAYS include:\n  @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; } }" : "Disabled"}

${googleFontsSection}
${assetsSection}
`.trim();
}

// ---------------------------------------------------------------------------
// 9. isUITask — detect whether a task involves UI work
// ---------------------------------------------------------------------------

export function shortSiteBrief(task: string): boolean {
  const brief = task.split("\n\nVerification suggestion within the requested scope only:")[0].trim();
  return brief.length < 120 && /\b(website|portfolio|landing page|storefront)\b|இணையதளம்|வலைத்தளம்/i.test(brief)
    && !/\b(test|fix|debug|review|explain|audit|delete|deploy|check|why|how|edit|change|update|existing|remove|don't|do not|no|stop|open|inspect)\b|[?]/i.test(brief)
    && (/\b(pannu|kudu|uruvakku|build|design|make|create|generate)\b|உருவாக்கு/i.test(brief) ||
      /^[\w &'-]+ (website|portfolio|landing page|storefront)$/i.test(brief));
}

export function isUITask(task: string): boolean {
  if (shortSiteBrief(task)) return true;
  return /\b(build|create|design|make|scaffold|generate|implement|add)\b.*\b(website|web\s*app|landing\s*page|landing|page|portfolio|dashboard|login|sign[\s-]?up|site|app\b|ui\b|frontend|interface|hero|navbar|header|footer|section|component|form|game|experience|canvas|scene|3d|2d)\b/i
    .test(task);
}
