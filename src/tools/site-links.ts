// Only for newly generated static pages. Existing user files, scripted controls,
// arbitrary links and code examples must never be rewritten to mask a defect.
export function repairSiteLinks(html:string) {
  if (html.length>500_000) return html;
  const home=/<(?:header|main|section|body)\b[^>]*\sid\s*=\s*["'](top|home|hero)["']/i.exec(html)?.[1];
  const protectedOrAnchor=/<!--[\s\S]*?-->|<(script|style|pre|code|textarea|template)\b[^>]*>[\s\S]*?<\/\1\s*>|<a\s+([^<>]{1,1024})>([\s\S]{0,8000}?)<\/a\s*>/gi;
  return html.replace(protectedOrAnchor,(original:string,_block:string|undefined,attrs:string|undefined,body:string)=>{
    if(!attrs || /\b(?:on\w+|role|data-[\w-]+|download)\s*=/i.test(attrs))return original;
    const href=/(?:^|\s)href\s*=\s*["']([^"']*)["']/i.exec(attrs)?.[1];
    if(href===undefined)return original;
    if(/^mailto:[^@\s]+@(?:example\.(?:com|org|net)|[a-z0-9.-]+\.(?:example|invalid))(?:\?|$)/i.test(href))return "";
    if(href.trim()!=="" && href!=="#")return original;
    const label=body.replace(/<[^>]+>/g,"").trim();
    if(/\b(?:wordmark|logo|brand|home-link)\b/i.test(attrs)||/^(?:home|back to top)$/i.test(label)){
      return original.replace(/(\shref\s*=\s*)["'][^"']*["']/i, (_match:string,start:string)=>start+'"'+(home?"#"+home:"./index.html")+'"');
    }
    const social=/^(?:instagram|facebook|twitter|linkedin|youtube|github|pinterest|tiktok|x)$/i;
    if(social.test(label)||social.test(/\baria-label\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1]??""))return "";
    return original;
  });
}
