import type {Direction} from "./art-direction.js";
import { naturalSite, siteBriefText } from "./site-intent.js";
import { randomInt } from "node:crypto";
import { z } from "zod";
import type OpenAI from "openai";
import { editorial, editorialBrief, editionStyle } from "./editorial.js";

const line = (max: number) => z.string().trim().min(2).max(max).regex(/^[^<>&{}\x00-\x1f]+$/);
const collection = z.object({
  artwork: z.object({
    sky: z.string().regex(/^#[a-f0-9]{6}$/i),
    motif: z.string().max(360).regex(/^M[MLQCSZ0-9 ,.\-]+Z$/i)
  }).optional(),
  headline: line(40), intro: line(110),
  items: z.array(z.object({name: line(28), note: line(78)})).length(3)
}).refine(c => new Set(c.items.map(i => i.name.toLowerCase())).size === 3);

export function shopBrief(task: string) {
  const raw = siteBriefText(task);
  const text = raw.replace(/\bmulti[ -]?page\s+/i,"").replace(/\s+(?:with|including) (?:home|about|menu|gallery|contact)(?:[,\s]+(?:and\s+)?(?:home|about|menu|gallery|contact))+(?: pages?)?[.!]?$/i,"");
  const match = /^(?:(?:build|make|create|design|generate)\s+)?(?:an?\s+)?(?:(?:website|landing page) for (?:an? )?)?(?:(?:colorful|colourful|artisan|premium|elegant|modern|cute|beautiful|attractive|simple|local|small) )*(ice[ -]?cream|gelato|coffee|plant|houseplant)(?: shop| store| parlou?r| cafe| nursery)?(?: website| landing page)?(?: (?:called|named) ([\p{L}0-9][\p{L}0-9 '-]{0,28}))?(?: pannu| kudu)?[.!]?$/iu.exec(text);
  const natural = naturalSite(text);
  if(natural)return {...natural,text,multi: !/landing page|single[ -]?page/i.test(raw)};
  const direction=editorialBrief(text);
  if(direction)return {...direction,text,multi: !/landing page|single[ -]?page/i.test(raw)};
  if (!match || !/website|landing page/i.test(text) || /\b(with|using|and|include|plus)\b/i.test(text)) return null;
  const kind: keyof typeof catalog = /plant/i.test(match[1]) ? "leaf" : /coffee/i.test(match[1]) ? "cup" : "cone";
  const brand = match[2]?.trim() || {leaf:"Frond",cup:"Daybreak",cone:"Swirl"}[kind];
  return {kind, brand, text, multi: !/landing page|single[ -]?page/i.test(raw)};
}

const catalog = {
  cone: {headline:"Happiness by the scoop.",intro:"Pick a flavour and discover what goes into each swirl.",items:[
    {name:"Berry ripple",note:"Strawberries, tart raspberry ribbons and vanilla cream."},
    {name:"Pistachio crunch",note:"Roasted pistachios folded into a silky nut cream."},
    {name:"Honey peach",note:"Ripe peach, golden honey and a pinch of sea salt."}]},
  cup: {headline:"Take a slower sip.",intro:"Explore three ways to enjoy your coffee break.",items:[
    {name:"Rose latte",note:"A shot of espresso with rose and a soft layer of foam."},
    {name:"Mint mocha",note:"Dark chocolate, cool mint and steamed milk."},
    {name:"Golden cappuccino",note:"Espresso under cinnamon and silky milk foam."}]},
  leaf: {headline:"Make room for green.",intro:"Pick a plant and find a spot where it can thrive.",items:[
    {name:"Pink aglaonema",note:"Bright indirect light keeps the blush on its leaves."},
    {name:"Jade pothos",note:"Let the top layer of soil dry between waterings."},
    {name:"Golden philodendron",note:"Give this climber filtered light and a support pole."}]}
};

import { enquiryServer } from "./enquiries.js";
// Choose once per new build. Draft, exported files and every page share the same stylesheet.
function styleEdition(files:Record<string,string>, edition:number) {
  if (edition===0) return; // Original category art direction.
  const spread = edition===1;
  files["styles.css"] += spread ? `
body{background:#f9f3e7;color:#352419;font-family:Georgia,serif}
body header strong,body main h1,body h2{font-family:Georgia,serif;font-weight:400;letter-spacing:-.045em}
body main h1{font-style:italic;font-size:clamp(42px,6vw,96px)}
body nav,body small{font-family:Arial,sans-serif}
body main figure,body main figure.photo img{border-radius:4px 30% 4px 4px}
body main a:is(.cta,.action){border-radius:0;background:#783527;color:white}
@media(min-width:741px){body main:has(>figure){flex-direction:row-reverse;gap:6%;min-height:0}body main>figure{width:49%}body main:has(>figure)>:is(div,section){width:45%}}
` : `
body{background:#eef2ff;color:#172352;font-family:system-ui,sans-serif}
body header strong,body main h1,body h2{font-family:system-ui,sans-serif;font-weight:800;letter-spacing:-.055em}
body main:has(>figure){flex-direction:column;text-align:center;min-height:0;gap:32px}
body main:has(>figure)>:is(div,section){width:min(100%,960px);padding:0;margin:auto}
body main h1{font-size:clamp(40px,6vw,92px);text-wrap:balance;margin:20px auto}
body main p{max-width:56ch;margin:16px auto}
body main>figure{width:min(100%,760px);margin:auto;transform:none;border-radius:20px}
body main figure.photo img{border-radius:20px}
body main figure>img{aspect-ratio:16/9;object-fit:cover}
body main figure:not(.photo)>svg{max-height:460px}
body main a:is(.cta,.action){border-radius:40px;background:#303ca4;color:white}
`;
  files["styles.css"] += "body main a:is(.cta,.action):hover{filter:brightness(.85)}";
}

export async function composeShop(client: OpenAI, model:string, brief: NonNullable<ReturnType<typeof shopBrief>>, preview?: (html:string)=>void, hasPhoto=false, edition = randomInt(3),direction?:Direction, planned=false) {
  const {kind,brand,text}=brief;
  if(kind!=="cup"&&kind!=="leaf"&&kind!=="cone"){
    const result=editorial(kind,brand,hasPhoto,brief.multi,contactForm(brand),formScript,direction);
    if(brief.multi)result["enquiries.mjs"]=enquiryServer();
    if(!direction)result["styles.css"]+=editionStyle(kind,edition);
    if(!planned)preview?.(inlinePreview(result));
    return result;
  }
  let copy: z.infer<typeof collection> = catalog[kind];
  if(preview&&!planned){
    const draft = renderShop(kind,brand,copy);
    styleEdition(draft,edition);
    preview(inlinePreview(draft));
  }
  if(direction){
    const valid=collection.safeParse({
      headline:direction.title, intro:direction.intro,
      items:direction.entries.slice(0,3).map(({name,summary})=>({name,note:summary}))
    });
    if(valid.success)copy=valid.data;
    else copy={...copy,
      headline:line(40).safeParse(direction.title).data??copy.headline,
      intro:line(110).safeParse(direction.intro).data??copy.intro};
  }else if(!planned)try {
    const res=await client.chat.completions.create({model, messages:[{role:"user",content:text+"\nWrite only JSON website copy. Shape: {artwork:{sky:hex colour string, motif:SVG path string},headline:string (2-5 words, max 40 chars),intro:string (max 110 chars),items:[{name:string (max 28 chars),note:string (max 78 chars)}]}. Exactly 3 different real "+(kind==="leaf"?"houseplants with care tips":"menu items with ingredient descriptions")+" in rose, green, golden order. Design an original decorative background icon for this brand. Use a pastel sky colour and one simple closed path inside a 48 by 48 viewBox using M L Q C Z commands and numbers only. No markup in artwork. No HTML, brand claims, prices or statistics."}],max_tokens:700,temperature:0.45,...(model.includes("nemotron")?{reasoning_effort:"low" as const}:{}),response_format:{type:"json_object"}},{maxRetries:0,timeout:10000});
    const choice=res.choices[0];
    if(choice?.finish_reason==="content_filter") throw new Error("Filtered");
    const raw=JSON.parse((choice.message.content||"").trim().replace(/^```(?:json)?|```$/gi,"").trim());
    const art=collection.safeParse(raw);
    copy=art.success ? art.data : collection.parse({...raw,artwork:undefined});
    console.log("[Shop] Validated model copy");
  } catch(error:any) {
    if(error?.message==="Filtered" || error?.status===400 || error?.name==="CancelledError") throw error;
    console.log("[Shop] Using editable sample copy",error?.status || error?.name);
  }
  const files = renderShop(kind,brand,copy);
  if (copy.artwork) {
    const {sky,motif}=copy.artwork;
    files["index.html"]=files["index.html"].replace('fill="var(--tone)" opacity=".34"', 'fill="'+sky+'" opacity=".62"')
      .replace('</svg>', '<svg x="406" y="76" width="64" height="64" viewBox="0 0 48 48" aria-hidden="true"><path d="'+motif+'" fill="var(--deep)"/></svg></svg>');
  }
  const result:Record<string,string>=brief.multi ? pages(files,kind,brand,copy) : files;
  if(brief.multi) result["enquiries.mjs"]=enquiryServer();
  if(hasPhoto){
    const alt=kind==="leaf"?"Houseplant":kind==="cup"?"Coffee":"Ice cream";
    for(const file of ["index.html","about.html"])if(result[file])
      result[file]=result[file].replace("<figure>",'<figure class="photo"><img src="cover.webp" alt="'+alt+'" width="720" height="720">');
    result["styles.css"]+='\n.photo{position:relative}.photo img{display:block;width:100%;height:auto;border-radius:48% 48% 12% 12%}.photo>svg{position:absolute;right:-3%;bottom:8%;width:30%;height:auto}';
  }
  if(!direction)styleEdition(result,edition);
  return result;
}

export function inlinePreview(files:Record<string,string>) {
  const preview=files["index.html"]
    .replace(/<img[^>]*src="cover.webp"[^>]*><template data-draft>([\s\S]*?)<\/template>/g,"$1")
    .replace(/<img[^>]*src="cover.webp"[^>]*>/g,"")
    .replace(/<figure class="photo">/g,'<figure>').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"")
    .replace(/<link[^>]+href=["'](?:\.\/)?styles\.css["'][^>]*>/i,()=>"<style>"+(files["styles.css"]||"")+"</style>");
  if(Buffer.byteLength(preview)<=18000)return preview;
  // Keep the entire hero and stylesheet in the draft. The final document remains untouched.
  const reduced=preview.replace(/<section class="module [^"]+"[\s\S]*?<\/section>/g,"")
    .replace(/\/\* modules:start \*\/[\s\S]*?\/\* modules:end \*\//g,"");
  if(Buffer.byteLength(reduced)<=18000)return reduced;
  // Strip whole sections, never truncate markup or send a broken script.
  const hero=reduced.match(/<div class="hero"[\s\S]*?<\/figure><\/div>|<main>[^]*?<\/figure><\/main>/)?.[0];
  const head=reduced.match(/^[\s\S]*?<body[^>]*>[\s\S]*?<\/header>/)?.[0];
  const compact=head&&hero?head+(hero.startsWith("<main>")?hero:"<main>"+hero+"</main>")+"</body></html>":"";
  if(compact&&Buffer.byteLength(compact)<=18000)return compact;
  const title=preview.match(/<h1[^>]*>([^<>]{1,160})<\/h1>/i)?.[1];
  return title?`<!doctype html><html><head><meta name="viewport" content="width=device-width"><style>body{margin:10%;font:clamp(1rem,3vw,3rem) system-ui;overflow-wrap:anywhere}</style></head><body><h1>${title}</h1></body></html>`:reduced;
}

function pages(files: ReturnType<typeof renderShop>,kind:string,brand:string,copy:z.infer<typeof collection>){
  const home=files["index.html"];
  const menu=kind==="leaf"?"Collection":"Menu";
  const intro=home.slice(home.indexOf("<main>"),home.indexOf("</main>")+7);
  const nav=[["index","Home"],["menu",menu],["about","About"],["gallery","Gallery"],["contact","Contact"]];
  const art=home.slice(home.indexOf("<svg"),home.indexOf("<figcaption"));
  const cards=copy.items.map((item,i)=>{
    const palette=[["#ff91ac","#c82562"],["#8bd9a1","#246c42"],["#ffbe54","#b75817"]][i];
    return `<figure style="--tone:${palette[0]};--deep:${palette[1]}">${art.replaceAll("shade","shade"+i).replaceAll("spark","spark"+i).replaceAll("grid","grid"+i)}<figcaption>${item.name}</figcaption><p>${item.note}</p><a href="menu.html?pick=${i}#menu">Choose ${item.name} ↗</a></figure>`;
  }).join("");
  const content: Record<string,string>={
    index:intro+home.slice(home.indexOf('<section id="menu">'),home.indexOf('</body>')),
    menu:'<section class="spread"><h1>'+menu+'</h1><div>'+cards+'</div></section>'+home.slice(home.indexOf('<section id="menu">'),home.indexOf('</body>')),
    gallery:'<section class="spread"><h1>Gallery</h1><div>'+cards+'</div></section>',
    about:`<main><section><small>ABOUT ${brand.toUpperCase()}</small><h1>${brand}</h1><p>${copy.intro}</p><p>${kind==="leaf"?"Find a plant that fits your space. Explore the collection for light and care notes before choosing.":"Our menu pairs familiar favourites with surprising ingredients. Start with "+copy.items[0].name+" or explore the full selection."}</p><a class="cta" href="gallery.html">Explore the gallery →</a></section><figure>${art}</figure></main>`,
    contact:contactForm(brand)
  };
  const output:Record<string,string>={};
  for(const [key,label] of nav){
    const links=nav.map(([slug,title])=>`<a href="${slug}.html"${slug===key?' aria-current="page"':""}>${title}</a>`).join("");
    output[key+".html"]=home.slice(0,home.indexOf("<header>")).replace(/<title>.*?<\/title>/,"<title>"+brand+" · "+label+"</title>")+
      `<header><strong>✳ ${brand}</strong><nav>${links}</nav></header>`+content[key]+"</body></html>";
  }
  output["styles.css"]=files["styles.css"]+`
header,nav{flex-wrap:wrap}nav{display:flex;gap:0 clamp(12px,2vw,32px)}nav a{text-decoration:none}nav a:hover,nav a[aria-current]{text-decoration:underline}
.spread{padding:4vw 0 6vw;width:min(90%,1200px);margin:auto;border-top:1px solid}
.spread div{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,265px),1fr));gap:2vw}
.spread figure{width:100%;padding:22px;background:color-mix(in srgb,var(--tone) 20%,transparent);border-radius:24px}
.spread svg{max-height:290px}.spread p{margin:12px auto}.spread>p{margin-left:0}
form{max-width:520px}form input,textarea{display:block;width:100%}textarea{min-height:145px;font:inherit;border-radius:16px;padding:16px;margin-bottom:20px}
@media(max-width:700px){header{gap:6px}nav{justify-content:space-between;width:100%}.spread figure{margin-bottom:15px}}
@media(prefers-reduced-motion:no-preference){.spread svg{transition:transform .32s}.spread figure:hover svg{transform:rotate(-4deg) scale(1.04)}}`;
  output["script.js"]=`if(document.querySelector("#catalog")){
`+files["script.js"]+`
const pick=Number(new URLSearchParams(location.search).get("pick"));if(Number.isInteger(pick)&&buttons[pick])select(pick);
try{
 const key=location.pathname.slice(0,location.pathname.lastIndexOf("/")+1)+"${brand.replaceAll('"','')}:cart";
 const saved=JSON.parse(sessionStorage.getItem(key)||"null");
 if(Array.isArray(saved)&&saved.length===cart.length&&saved.every(n=>Number.isSafeInteger(n)&&n>=0))cart.splice(0,cart.length,...saved);
 update();
 for(const id of ["add","clear"])el(id).addEventListener("click",()=>sessionStorage.setItem(key,JSON.stringify(cart)));
}catch{}
}
`+formScript;
  return output;
}
export function contactForm(brand:string){
 return `<section class="spread"><h1>Get in touch</h1><p>Prepare a message for ${brand}. Include a contact address if you need a reply.</p><form><label>Your name<input name="person" required maxlength="80"></label><label>Message<textarea name="message" required maxlength="1600"></textarea></label><button type="submit">Download enquiry</button></form></section>`;
}
export const formScript=`
const form=document.querySelector("form");
const hosted=location.protocol==="https:"&&/^(?!www\\.)[a-z0-9-]+\\.workswithachu\\.me$/.test(location.hostname);
const endpoint=hosted?"https://www.workswithachu.me/api/site-enquiries":"/api/enquiries";
if(form && (hosted||(location.hostname==="127.0.0.1" && location.pathname==="/contact.html"))){
 (hosted?Promise.resolve(true):fetch(endpoint).then(r=>r.ok&&r.headers.get("X-Enquiry-Server")==="1")).then(ready=>{
   if(!ready)return;
   const send=document.createElement("button"), status=document.createElement("p");
   send.type="button";send.textContent="Send enquiry";status.setAttribute("role","status");
   form.append(send,status);
   send.onclick=async()=>{
     if(!form.reportValidity()||send.disabled)return;
     send.disabled=true;status.textContent="Sending...";
     try{
       const response=await fetch(endpoint,{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json"},body:JSON.stringify(Object.fromEntries(new FormData(form))),signal:AbortSignal.timeout(12000)});
       if(response.status!==201)throw Error();
       status.textContent="Enquiry saved.";form.reset();
     }catch{status.textContent="Could not confirm delivery. Download your draft or check before retrying."}
     finally{send.disabled=false}
   };
 }).catch(()=>{});
}
form?.addEventListener("submit",e=>{
 e.preventDefault(); const d=new FormData(e.target);
 const link=document.createElement("a");link.download="enquiry.txt";
 link.href=URL.createObjectURL(new Blob([d.get("person"),"\\n",d.get("message")],{type:"text/plain"}));
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
});`;
function renderShop(kind:string,brand:string,copy:z.infer<typeof collection>){
  const dessert=kind==="cone", plant=kind==="leaf";
  const title=plant?"Collection":"Menu";
  const ink=plant?"#123c32":dessert?"#41122d":"#381b10";
  const accent=plant?"#145745":dessert?"#ad134e":"#913618";
  const motif=plant?Array.from({length:9},(_,i)=>`<g transform="translate(260 330) rotate(${i*19-76})"><path d="M0 0Q-110 -135 0 -${205+45*(i%3)}Q110 -135 0 0" fill="url(#shade)" stroke="#195334" stroke-width="4"/><path d="M0 0v-184M0 -95l31 -42M0 -122l-31 -42" fill="none" stroke="#195334" stroke-width="3"/></g>`).join("")+`<path d="M147 289h226l-36 173H183Z" fill="#e57352"/><rect x="134" y="278" width="252" height="38" rx="12" fill="#ffc3a0"/>`:
  dessert?`<defs><pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="30" height="30" fill="#ef9e51" stroke="#b8602e" stroke-width="4"/><path d="M3 30V3H30" fill="none" stroke="#ffdb88" stroke-width="3"/></pattern></defs>
  <g transform="rotate(12 260 260)"><path d="M134 202L260 480 386 202Z" fill="url(#grid)" stroke="#8f451c" stroke-width="5"/>
  <path d="M126 210C80 200 133 161 128 151C150 -12 363 -12 390 151Q440 223 382 221C374 258 329 209 322 246S310 325 283 307S301 229 252 231Q213 262 191 227Q137 257 126 210" fill="url(#shade)" stroke="${ink}" stroke-width="5"/>
  <path d="M161 140Q176 85 225 78" stroke="#fff8" stroke-width="19" stroke-linecap="round" fill="none"/>
  ${Array.from({length:29},(_,i)=>`<rect x="-9" y="-3" width="18" height="7" rx="4" fill="${[ink,"#fff6cc","#f64c46","#ffe951"][i%4]}" transform="translate(${260+Math.sin(i*2.4)*Math.sqrt(i)*21} ${144+Math.cos(i*2.4)*Math.sqrt(i)*15}) rotate(${i*79})"/>`).join("")}</g>`:
  `<path d="M370 220C545 163 478 368 358 354" stroke="${ink}" stroke-width="34" fill="none"/><path d="M82 190H395Q395 450 243 438T82 190" fill="url(#shade)" stroke="${ink}" stroke-width="6"/><ellipse cx="238" cy="190" rx="154" ry="49" fill="#603318" stroke="#fff0d8" stroke-width="12"/><path d="M238 220Q95 163 238 178Q375 154 238 220" fill="#ffe2ae"/><path d="M200 113Q235 92 199 62T219 15M272 119Q305 100 274 60" stroke="${ink}" stroke-width="8" fill="none"/>`;
  return {
    "index.html":`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${brand} · ${title}</title><link rel="stylesheet" href="styles.css"><script defer src="script.js"></script></head>
<body id="top"><header><strong>✳ ${brand}</strong><a href="#menu">Explore ${title.toLowerCase()} ↘</a></header>
<main><section><small>01 / 03 &nbsp; ✳ &nbsp; ${plant?"HOUSEPLANTS":dessert?"ICE CREAM":"COFFEE BAR"}</small><h1>${copy.headline}</h1><p>${copy.intro}</p><a class="cta" href="#menu">Choose your favourite ↓</a></section>
<figure><svg viewBox="0 0 520 520" role="img" aria-label="${plant?"Potted plant":dessert?"Ice cream cone":"Cup of coffee"}"><defs><radialGradient id="shade" cx=".32" cy=".22" r=".82"><stop stop-color="#fff4cf"/><stop offset=".55" stop-color="var(--tone)"/><stop offset="1" stop-color="var(--deep)"/></radialGradient></defs><circle cx="260" cy="251" r="229" fill="var(--tone)" opacity=".34"/><ellipse cx="260" cy="487" rx="101" ry="10" fill="${ink}" opacity=".14"/>${motif}<g fill="${ink}"><path id="spark" d="M58 110Q58 148 22 148Q58 148 58 186Q58 148 94 148Q58 148 58 110"/><use href="#spark" x="373" y="173"/></g></svg><figcaption aria-live="polite">${copy.items[0].name}</figcaption></figure></main>
<section id="menu"><h2>${plant?"Pick a plant":dessert?"Find your flavour":"Find your brew"}</h2>
<input type="search" aria-label="Search menu" placeholder="Search by name"><div id="catalog">${copy.items.map((item,i)=>`<button type="button" aria-pressed="${i===0}"><i></i>${item.name}</button>`).join("")}</div>
${copy.items.map(item=>`<p class="note"><b>${item.name}</b> — ${item.note}</p>`).join("")}<p id="empty" hidden>No matches. Try a different name.</p><div><button id="add">Add to cart</button><button id="cart">Cart (0)</button></div><dialog><h2>Your cart</h2><p id="order"></p><button id="clear">Clear cart</button> <button id="close">Close</button></dialog><a href="#top">Back to top ↑</a></section></body></html>`,
    "styles.css":`*{box-sizing:border-box}body{margin:0;--tone:#ff91ac;--deep:#c82562;background:${plant?"#f3f5dd":"#fff5e1"};color:${ink};font:1.08rem/1.5 system-ui;overflow-wrap:anywhere}
header,main,#menu{width:min(90%,1200px);margin:auto}header,main{display:flex;align-items:center;justify-content:space-between;gap:18px}header{padding:20px 0;border-bottom:2px solid}strong{font:italic 900 clamp(25px,3vw,44px)/1 Georgia;letter-spacing:-.05em}a{display:inline-block;color:inherit;font-weight:700;text-underline-offset:5px;padding:12px 0}header a{flex:none;font-size:14px}main{padding:4vw 0 6vw}main section{width:52%}small{font-size:12px;font-weight:800;letter-spacing:.14em}h1,h2{font:900 clamp(3rem,7.4vw,7.2rem)/.98 ${dessert?"system-ui":"Georgia"};letter-spacing:-.066em;margin:20px 0;text-wrap:balance}p{max-width:39ch}.cta,button{display:inline-flex;align-items:center;justify-content:center;padding:15px 22px;border:2px solid ${ink};border-radius:40px;text-decoration:none;cursor:pointer;font:700 1rem system-ui;background:transparent;color:inherit}.cta{background:${accent};color:white;box-shadow:0 4px ${ink};margin-top:10px}figure{width:46%;margin:0;text-align:center}svg{display:block;width:100%}figcaption{font:italic bold 1.3rem Georgia}#menu{border-top:2px solid;padding:24px 0 60px}h2{font-size:clamp(2rem,4vw,4rem)}div{display:flex;gap:10px;flex-wrap:wrap}button[aria-pressed=true]{background:${ink};color:white}i{width:17px;height:17px;background:#ff91ac;border-radius:50%;margin-right:10px}button:nth-child(2) i{background:#8bd9a1}button:nth-child(3) i{background:#ffbe54}.note{max-width:60ch}[hidden]{display:none}dialog{max-width:min(90%,480px);background:#fff5e1;border-radius:22px;color:inherit}dialog::backdrop{background:#24081780}input{width:min(100%,380px);padding:14px 20px;margin:0 0 20px;border:1px solid;border-radius:30px;font:inherit}#add{background:${accent};color:white}button:hover,.cta:hover{transform:translateY(-2px)}:focus-visible{outline:3px solid #2063d4;outline-offset:4px}
@media(max-width:700px){main{flex-direction:column;padding:32px 0}main section{width:100%}figure{width:min(90%,350px)}header a{font-size:12px}h1{font-size:clamp(2.7rem,12vw,5rem)}button{padding:12px 16px}}@media(prefers-reduced-motion:no-preference){button,.cta{transition:transform .2s}figure{animation:rise .45s ease-out}@keyframes rise{from{transform:translateY(10px);opacity:.5}}}`,
    "script.js":`const buttons=[...document.querySelectorAll("#catalog button")],notes=document.querySelectorAll(".note");
let current=0;function select(i){current=i;
 const colors=[["#ff91ac","#c82562"],["#8bd9a1","#246c42"],["#ffbe54","#b75817"]][i];
 document.body.style.setProperty("--tone",colors[0]);document.body.style.setProperty("--deep",colors[1]);
 const caption=document.querySelector("main figcaption");if(caption)caption.textContent=buttons[i].textContent;
 const label=document.querySelector("small");if(label)label.textContent=label.textContent.replace(/^0./,"0"+(i+1));
 buttons.forEach((button,j)=>{button.setAttribute("aria-pressed",String(i===j));notes[j].hidden=j!==i});
}
buttons.forEach((button,i)=>button.addEventListener("click",()=>select(i)));select(0);
const el=id=>document.getElementById(id),cart=buttons.map(()=>0),dialog=document.querySelector("dialog");
document.querySelector("input").oninput=e=>{
 buttons.forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(e.target.value.trim().toLowerCase()));
 const first=buttons.findIndex(b=>!b.hidden);
 el("empty").hidden=first>=0;el("add").disabled=first<0;
 if(first>=0)select(first);else notes.forEach(n=>n.hidden=true);
};
function update(){
 el("order").textContent=cart.map((n,i)=>n?buttons[i].textContent+" × "+n:"").filter(Boolean).join(", ")||"Your cart is empty.";
 el("cart").textContent="Cart ("+cart.reduce((a,b)=>a+b,0)+")";
}
el("add").onclick=()=>{cart[current]++;update()};
el("cart").onclick=()=>{update();dialog.showModal()};
el("clear").onclick=()=>{cart.fill(0);update()};
el("close").onclick=()=>dialog.close();`
  };
}
