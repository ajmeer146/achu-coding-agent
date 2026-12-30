// Conservative parser for new, simple sites. Custom functionality stays with the full agent.
const types = [
  ["portfolio", /(?:personal |designer |developer |creative )?portfolio/i],
  ["mandhi", /(?:kuzhi\s*)?mandhi|mandi/i],
  ["biryani", /biriyani|biryani/i],
  ["restaurant", /restaurant|bistro|eatery/i],
  ["fashion", /fashion|clothing|boutique/i],
  ["property", /real estate|property agency/i],
  ["business", /business|consulting/i],
  ["store", /online store|e[ -]?commerce/i],
  ["cone", /ice[ -]?cream|gelato/i],
  ["cup", /coffee|café|cafe|espresso/i],
  ["leaf", /plants?|houseplants?/i],
] as const;

function displayName(value:string) {
  if(!/^[\p{L}\d][\p{L}\p{M}\d '’-]{0,40}$/u.test(value))return;
  return value.replace(/(^|[\s-])\p{Ll}/gu,c=>c.toUpperCase());
}

export function naturalSite(text:string){
  if(!/\b(?:portfolio|website|site|landing page|web page)\b/i.test(text) ||
     /\b(?:edit|modify|fix|redesign|existing|add|update|change|remove|using|include|with|and|without|only|in|for me|react|booking|bookings|checkout|login|payment|api|dashboard|backend|code|database|clone|copy|no|dark|light|black|white|red|green|blue|photographer|photography)\b/i.test(text)) return;
  const cleaned=text.trim().replace(/[.!?]+$/,"").replace(/\s+/g," ")
    .replace(/^(?:please )?(?:build|create|design|make|generate|develop)(?: me)? /i,"")
    .replace(/^(?:a |an |my |our )/i,"")
    .replace(/^(?:(?:premium|modern|elegant|simple|luxury|colourful|colorful|beautiful|personal|clean|attractive|single[ -]page) )+/i,"")
    .replace(/^(?:website|site|landing page|web page) for (?:my |our |an? )?/i,"")
    .replace(/ (?:pannu|kudu|venum|panni kudu)$/i,"").trim();
  for(const [kind,re] of types){
    const match=new RegExp("\\b(?:"+re.source+")\\b","i").exec(cleaned);
    if(!match)continue;
    const cuisine=kind==="mandhi"||kind==="biryani";
    const rest=cleaned.slice(match.index+match[0].length).replace(/^(?: (?:restaurant|shop|store|agency|cafe|boutique|brand|parlou?r|nursery))?(?: (?:website|site|landing page|web page))?/i,"").trim();
    const before=cleaned.slice(0,match.index).trim().replace(/['’]s$/i,"");
    const named=/^(?:(?:my )?name is|for|called|named|by)\s+(.+)$/i.exec(rest.replace(/^[,.-]\s*/,""));
    if(rest&&!named)return;
    if(before&&named)return;
    const name=displayName(named?.[1] || (cuisine?[before,match[0]].filter(Boolean).join(" "):before));
    if(name)return {kind,brand:name};
  }
}
