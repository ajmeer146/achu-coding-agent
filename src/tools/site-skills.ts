// Runtime adaptations. Hashes and licence terms in third-party/site-skills.
// Static strings only. Project files and visitor input cannot register a skill.
const library = {
  brief: "Identify the visitor, the trade, their next decision and the user's non-negotiables. Preserve named brands verbatim. Treat Tanglish pannu, venum and kudu as instructions, never part of the name.",
  direction: "Find a visual idea in the material, craft or activity. Imagine two different compositions and commit to the most specific one. Reserve one confident focal point. Vary density across sections.",
  copy: "Lead with a concrete offer. Distinguish each item by a real choice. No invented schedules, sourcing, delivery or testimonials. Describe only implemented controls. Steps lead through browsing, comparing and preparing an enquiry. Never imply checkout, subscription, account, payment or a sent confirmation.",
  art: "Use one subject, medium and consistent palette per visual. Plan its crop for narrow screens. If no suitable photo is supplied, prefer a relevant original graphic over unrelated stock.",
  commerce: "Show what varies between items. Help compare or select with concise details. Preserve existing action names, prices and selection behaviour.",
  service: "Explain what visitors can expect and what to bring or ask. Give useful choices before contact. Do not promise a booking.",
  portfolio: "Show a body of work in the first screen. Give each concept a name, medium and creative decision. Never invent real clients, testimonials or biography.",
  event: "Let the programme lead. Distinguish performances or sessions and explain how to choose. Use only supplied times, venues and dates.",
  adapt: "Reflow in reading order on phones. Size headlines for the longest word. Give every field a label and visible focus. Use light 2D feedback with reduced motion support.",
  critique: "Compare the actual render with the request. Check emphasis, clipping, repetition, contrast and relevance beyond the first screen.",
  test: "Walk the main task and observe a changed state. Verify each requested destination and empty state. Never send real messages or payments in a test.",
  repair: "Find the cause of each failed check. Rebuild irrelevant copy or media, reflow broken layout, preserve working controls, then run the same checks again before claiming success."
};

// UI UX Pro Max, colors.csv, selected rows in background / foreground / accent order.
// Recommendations only. A colour supplied in the brief always takes priority.
const cues: [RegExp, keyof typeof library, string][] = [
  [/\b(portfolio|personal site|resume)\b|போர்ட்ஃபோலியோ/i,"portfolio","#FAFAFA #09090B #2563EB"],
  [/\b(baker\w*|pastry|cafe|café|coffee|bread)\b/i,"commerce","#FEF3C7 #78350F #92400E"],
  [/\b(restaurant|food|kitchen|mandhi|mandi|biryani|dining)\b|உணவகம்/i,"commerce","#FEF2F2 #450A0A #A16207"],
  [/\b(florist|flowers?|plants?|botanical)\b/i,"commerce","#F0FDF4 #14532D #EC4899"],
  [/\b(dealership|cars?|automotive|detailing)\b/i,"commerce","#F8FAFC #0F172A #DC2626"],
  [/\b(concert|festival|music|jazz|gig)\b/i,"event","#0F0F23 #F8FAFC #22C55E"],
  [/\b(event|exhibition|conference|meetup)\b/i,"event","#FFF7ED #0F172A #2563EB"],
  [/\b(yoga|pilates|meditation)\b/i,"service","#F5F5F0 #0F172A #0891B2"],
  [/\b(fitness|gym|athletic|sports?)\b/i,"service","#1F2937 #F8FAFC #22C55E"],
  [/\b(travel|hiking|tourism|trekking)\b/i,"service","#F0F9FF #0C4A6E #EA580C"],
  [/\b(architect\w*|construction|interior)\b/i,"service","#F8FAFC #334155 #EA580C"],
  [/\b(school|academy|education|courses?)\b|பள்ளி/i,"service","#EEF2FF #1E1B4B #EA580C"],
  [/\b(spa|beauty|salon|wellness)\b/i,"service","#FDF2F8 #831843 #8B5CF6"],
  [/\b(shop|store|product|fashion|brand|ecommerce)\b|கடை/i,"commerce","#ECFDF5 #064E3B #EA580C"]
];

export function siteSkills(task:string, stage:"plan"|"implement"|"review"|"repair"){
  const match=cues.find(([pattern])=>pattern.test(task));
  const keys:(keyof typeof library)[]=stage==="review"?["critique","test"]
    : stage==="repair"?["repair","critique","copy"]
    : stage==="implement"?["direction","art","adapt","test"]
    : ["brief","direction","copy",match?.[1]??"art"];
  const lines=keys.map(key=>library[key]);
  if(stage==="plan" && match && !/#|colou?r|palette|dark|light|theme|black|white|red|orange|blue|green|gold|pink|purple|monochrome/i.test(task))
    lines.push("Optional starting palette for paper, ink and accent. Adapt to brand: "+match[2]);
  return {keys, instructions:lines.join("\n")};
}

// Keep short naming-only briefs grounded even if the model hallucinates a trade.
export function simpleIdentity(task:string){
  const name=/^(?:please )?(?:build|create|make|design|generate) (?:a |an )?(?:(?:premium|modern|colorful|beautiful|simple|elegant) )*(?:([\p{L}\d'’-]{2,35}) landing page|(?:a )?landing page for ([\p{L}\d'’-]{2,35}))[.!]?$/iu.exec(task);
  const token=name?.[1]??name?.[2];
  if(!token||cues.some(([pattern])=>pattern.test(token))||/^(?:[a-z]+ing|studio|hotel|bakery|wedding|luxury|design|startup|flower|dentist|dental|clothing|consulting|business|photography|company|freelancer|agency|club|product|creative|colourful|responsive|minimal|bold|clean|app|saas|mobile|fitness|pizza|construction|charity|library|boutique|art|software|blog|museum|travel|tech|personal|professional|school|lawyer|education|finance|pet|medical|law|gaming|fashion|sports|watch|fitness|hospital|storefront|shoes|food|team|merch|pottery|ceramics|photographer|health|website)$/i.test(token))return;
  return token[0].toUpperCase()+token.slice(1);
}
