import type {Direction} from "./art-direction.js";
// Art direction, content and interactions are selected together.
const concepts = {
 mandhi:["Mandhi","Arabian mandi kitchen","Slow fire. Fragrant rice.","Tender chicken, golden basmati and a bright tomato sahawiq. Choose a platter for yourself or share one across the table.","Menu","Chicken mandi|Spiced chicken with saffron rice and roasted almonds","Lamb mandi|Slow-cooked lamb with cardamom and dried lime","Family platter|Chicken and lamb over basmati, served with sahawiq and cucumber","#152b21","#fff0ce","#ffbc64",""],
 biryani:["Biryani","Dum biryani kitchen","Lift the lid.","Layers of fragrant rice, crisp onions and fresh mint, cooked together under a sealed lid.","Menu","Chicken biryani|Marinated chicken with saffron and caramelised onions","Vegetable dum|Seasonal vegetables, green chilli and mint","Mutton biryani|Slow-cooked mutton and spiced rice with raita","#fff1d5","#311f17","#933910",""],
 restaurant:["Oliva","Seasonal kitchen","Dinner in full colour.","Explore the kitchen through charred vegetables, hand-rolled pasta and a citrus finish.","Menu","Smoked aubergine|Tahini, toasted pine nuts and mint","Ribbon pasta|Slow-roasted tomato, basil and pecorino","Lemon tart|Olive oil pastry and vanilla cream","#fff5dd","#422015","#ad3817","M40 120Q120 195 200 120Q170 230 120 220Q70 230 40 120ZM120 122Q30 135 46 45Q104 42 120 122M120 122Q205 135 194 36Q135 46 120 122"],
 fashion:["Forma","Ready to wear","A lighter silhouette.","Three pieces that move easily from a morning commute to an evening out.","Collection","Column dress|A bias-cut skirt with a soft square neckline","Studio jacket|Relaxed shoulders in brushed cotton","Pleated trouser|Wide legs and a single pressed fold","#f5eee9","#331925","#8a2147","M85 28L54 46L20 105L58 124L78 97L60 212H181L163 97L182 124L220 105L186 46L155 28Q120 80 85 28Z"],
 portfolio:["Offset","Creative portfolio","Concept studies.","Three concept studies in identity, digital design and print. Explore the work or start a conversation.","Projects","Signal|A modular identity for a music journal","Tidal|A mobile field guide to coastal plants","Paper trail|An exploration of type on folded paper","#f6f5ed","#191a26","#3834c9","M120 15L138 86L205 48L160 111L232 126L157 142L199 206L133 163L115 232L97 165L32 201L77 139L9 123L82 103L44 41L107 82Z"],
 property:["Haven","Residential property","Space to put down roots.","Compare homes by layout, light and outdoor space. Save a shortlist for your next viewing.","Homes","Courtyard house|Three bedrooms around a sheltered garden","The loft|Open-plan living with tall north-facing windows","Terrace flat|Two bedrooms and a rooftop terrace","#e8f0e7","#142e27","#285e49","M20 118L120 25L220 118V211H146V136H94V211H20Z"],
 business:["Meridian","Business strategy","Find your next market.","Choose a starting point for your team, from customer interviews to a launch plan.","Services","Discovery|Interview customers and map unmet needs","Positioning|Define your offer and test the message","Launch|Build a channel plan and track adoption","#edf4fa","#092347","#0749ae","M23 207V146H70V207ZM94 207V92H141V207ZM165 207V32H212V207Z"],
 store:["Object","Everyday objects","A considered shelf.","Explore useful pieces for the desk, the kitchen and the quiet corners in between.","Shop","Arc lamp|A bent metal shade for focused reading light","Stoneware cup|Wheel-thrown clay with a satin glaze","Oak tray|Solid wood with a shallow carved rim","#faf6ec","#222718","#42592a","M20 70L120 21L220 70L120 115ZM20 86L111 129V225L20 177ZM129 129L220 86V177L129 225Z"]
} as const;
type Kind=keyof typeof concepts;
// Keep the planner grounded in the entries the visitor can actually select.
export function catalogContext(brief:{kind:string;brand:string}){
 if(!Object.hasOwn(concepts,brief.kind))return;
 const [,subject,,,collection,a,b,c]=concepts[brief.kind as Kind];
 const entries=[a,b,c].map(item=>{
  const [name,summary]=item.split("|");
  return {name,summary,detail:summary};
 });
 return {brand:brief.brand,subject,collection,entries,action:"Explore "+collection};
}

export function editorialBrief(text:string){
 const m=/^(?:(?:create|build|design|make|generate) )?(?:me )?(?:an? )?(?:(?:website|site) for (?:an? )?)?(?:(?:premium|simple|modern|beautiful|luxury|elegant|colorful|colourful|clean|personal|small|online) )*(restaurant|fashion|clothing|designer portfolio|portfolio|real estate|business|consulting|e[ -]?commerce|online store)(?: store| boutique| shop| agency| brand)?(?: website| site| landing page)?(?: (?:named|called) ([\p{L}0-9][\p{L}0-9 '-]{0,28}))?(?: pannu| kudu)?[.!]?$/iu.exec(text);
 if(!m||!/(website|\bsite\b|portfolio|landing page|online store)/i.test(text)||/\b(with|and|using|include)\b/i.test(text))return null;
 const kind:Kind=/restaurant/i.test(m[1])?"restaurant":/fashion|clothing/i.test(m[1])?"fashion":/portfolio/i.test(m[1])?"portfolio":/real estate/i.test(m[1])?"property":/consulting|business/i.test(m[1])?"business":"store";
 return {kind,brand:m[2]?.trim()||concepts[kind][0]};
}

// Require subject evidence in visible copy before replacing the domain-specific edition.
const subjectTerms:Record<Kind,RegExp>={
 mandhi:/\b(?:arabian mandh?i|mandh?i (?:feast|menu|kitchen|dishes|platters?)|basmati|rice|lamb|chicken|platter|sahawiq)\b/i,
 biryani:/\b(?:biriyani|biryani|basmati|dum|rice|spices|chicken|lamb)\b/i,
 restaurant:/\b(?:menu|dinner|kitchen|dish|dishes|flavours?|flavors?|chef|dining|food|ingredients?)\b/i,
 fashion:/\b(?:fabric|silhouette|wear|fashion|linen|wardrobe|garments?|outfits?|clothing)\b/i,
 portfolio:/\b(?:portfolio|projects?|design(?:er)?|developer|artist|illustrat\w+|photograph\w+|creative|identity|typography|interfaces?)\b/i,
 property:/\b(?:homes?|property|properties|houses?|apartments?|residential|real estate|listings?)\b/i,
 business:/\b(?:business|strategy|growth|consult\w+|companies|market|customers?|teams?)\b/i,
 store:/\b(?:store|shop|products?|objects?|pieces|collection|goods)\b/i
};
export function relevantDirection(kind:Kind,plan:Direction){
 const hero=plan.title+" "+plan.intro;
 return subjectTerms[kind].test(hero)&&!/(?:\b([a-z]{4,})\s+(?:in|of|for|with)\s+\1\b|unlock your potential|elevate your experience)/i.test(hero);
}

// Group the grains by colour so the hero also fits the cloud draft's 18 KB limit.
function riceGrains(){
 const paths=["","",""];
 for(let i=0;i<160;i++){
   const angle=i*2.4, radius=Math.sqrt(i)*6.6;
   const x=Math.round(120+Math.cos(angle)*radius);
   const y=Math.round(120+Math.sin(angle)*radius);
   const dx=Math.round(Math.cos(i*1.17)*6), dy=Math.round(Math.sin(i*1.17)*6);
   paths[i%3]+="M"+x+" "+y+"l"+dx+" "+dy;
 }
 return ["#d98c17","#f1ba47","#e59824"].map((colour,i)=>
   '<path d="'+paths[i]+'" stroke="'+colour+'" stroke-width="4" stroke-linecap="round" fill="none"/>'
 ).join("");
}

export function editorial(kind:Kind,brand:string,photo:boolean,multi:boolean,form:string,formScript:string,direction?:Direction){
 const [,label,defaultHeadline,defaultSummary,section,a,b,c,paper,ink,accent,path]=concepts[kind];
 if(direction&&!relevantDirection(kind,direction))direction=undefined;
 const headline=direction?.title??defaultHeadline;
 const summary=direction?.intro??defaultSummary;
 const food=["mandhi","biryani","restaurant"].includes(kind);
 const personal=kind==="portfolio";
 const sale=food||kind==="fashion"||kind==="store";
 const entries=direction && !personal && !food && !sale ? direction.entries.slice(0,3).map(item=>[item.name,item.summary]) : [a,b,c].map(s=>s.split("|"));
 const art=(i:number)=>{
   const color=[accent,ink,personal?"#e04714":accent][i];
   const design=personal ? [
    Array.from({length:13},(_,j)=>`<ellipse cx="120" cy="120" rx="103" ry="34" transform="rotate(${j*14} 120 120)" stroke="#f3ff81" stroke-width="3" fill="none"/>`).join(""),
    '<path d="M0 135Q35 70 110 128T240 100V240H0" fill="#96d5eb"/><path d="M0 166Q40 92 115 165T240 132V240H0" fill="#304fc5"/><circle cx="173" cy="66" r="26" fill="#ff6937"/>',
    '<path d="M35 185L76 29L117 185L158 29L199 185Z" fill="#ffdeaf"/><path d="M35 185L76 29V185M117 185L158 29V185" fill="#272044"/>'
   ][i] : food ? `<circle cx="120" cy="120" r="105" fill="#f5d49b"/><circle cx="120" cy="120" r="96" stroke="#6e3820" stroke-width="2" fill="#fff4cf"/>
   ${riceGrains()}
   <g transform="rotate(${i*70-30} 120 120)"><path d="M123 92Q159 72 179 94T158 144L114 134Q87 167 66 137T84 85Z" fill="#a34113"/><path d="M81 115Q92 72 123 114T173 105" stroke="#ef8c34" stroke-width="9" fill="none"/><path d="M69 160Q108 170 111 148Q83 129 69 160M161 67Q134 55 116 70Q139 88 161 67" fill="#416132"/></g>` : `<path fill="${color}" d="${path}" transform="translate(120 120) rotate(${i*5-5}) scale(.78) translate(-120 -120)"/>`;
   return `<svg role="img" aria-label="${entries[i][0]} illustration" viewBox="0 0 240 240"><rect width="240" height="240" fill="${personal||food?color:["#ece5d9","#e3e7db","#eee1df"][i]}"/>${design}</svg>`;
 };
 const visual=photo?`<img width="720" height="720" alt="${label}" src="cover.webp"><template data-draft>${art(0)}</template>`:art(0);
 const items=entries.map(([name,note],i)=>`<article>${food?"":art(i)}<small>0${i+1} / ${personal?"Concept":section}</small><h2>${name}</h2><p>${note}</p><button type="button" data-save aria-pressed="false">${sale?"Add to bag":"Save"}</button></article>`).join("");
 const browse=`<section id="list"><div class="tools"><h2>${personal?"Selected projects":section}</h2><input type="search" placeholder="Search ${section.toLowerCase()}" aria-label="Search ${section}"></div><div class="grid" id="catalog">${items}</div>${sale?'<button type="button" id="cart">Cart</button><dialog><h2>Your cart</h2><p></p><button type="button" id="dismiss">Close</button></dialog>':""}<p role="status" id="selection"></p><p hidden id="empty">No matches. Try another search.</p></section>`;
 const home=`<main><div><small><i></i> ${label}</small><h1>${personal?brand:headline}</h1><p>${summary}</p><a class="action" href="${multi?"menu.html":"#list"}">${food?"View the menu":personal?"Explore projects":"Explore "+section.toLowerCase()} <span>↗</span></a></div><figure>${visual}<figcaption>${personal?"Visual study":label} &nbsp; / &nbsp; 01</figcaption></figure></main>`;
 const gallery=`<section><h1>Gallery</h1><div class="grid">${entries.map(([name],i)=>`<a href="menu.html?item=${i}">${art(i)}${name} ↗</a>`).join("")}</div></section>`;
 const about=direction?`<main><div><small>About ${brand}</small><h1>${direction.storyTitle}</h1><p>${direction.story}</p><a href="contact.html" class="action">Get in touch ↗</a></div><figure>${art(1)}</figure></main>`:`<main><div><small>About ${brand}</small><h1>${label}</h1><p>${personal?"These three concept projects explore how a visual idea changes across print, mobile and identity design.":summary}</p><p>Start with ${entries[0][0]} or ask about ${entries[2][0]}.</p><a href="contact.html" class="action">Get in touch ↗</a></div><figure>${art(1)}</figure></main>`;
 const contact=form.replace('class="spread"','class="spread" id="contact"').replace("<h1>Get in touch</h1>","<h2>Get in touch</h2>");
 const sections=multi?[["index","Home",home+browse],["menu",section,browse],["about","About",about],["gallery","Gallery",gallery],["contact","Contact",contact]]:[["index","Home",home+browse+contact]];
 const files:Record<string,string>={};
 for(const [id,title,body] of sections){
   const nav=multi?sections.map(([slug,name])=>`<a href="${slug}.html"${slug===id?' aria-current="page"':""}>${name}</a>`).join(""):`<a href="#list">${section}</a><a href="#contact">Contact</a>`;
   files[id+".html"]=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${brand} · ${title}</title><link rel="stylesheet" href="styles.css"><script defer src="script.js"></script></head><body class="${kind}"><header id="top"><strong>${brand}</strong><nav>${nav}</nav></header>${body}<footer>${brand}<a href="#top">Back to top ↑</a></footer></body></html>`;
 }
 files["script.js"]=`
const cards=[...document.querySelectorAll("article")],field=document.querySelector("input[type=search]");
if(field){
 const key=location.pathname.slice(0,location.pathname.lastIndexOf("/")+1)+":"+document.querySelector("strong").textContent;
 let saved=[];try{const s=JSON.parse(sessionStorage.getItem(key));if(Array.isArray(s))saved=s}catch{}
 function update(){
  cards.forEach((node,i)=>{const b=node.querySelector("button"),on=saved.includes(i);b.textContent=on?"Remove":"${sale?"Add to bag":"Save"}";b.setAttribute("aria-pressed",String(on))});
  document.querySelector("#selection").textContent="${sale?"Bag":"Shortlist"}: "+(cards.filter((_,i)=>saved.includes(i)).map(n=>n.querySelector("h2").textContent).join(", ")||"Empty");
 }
 cards.forEach((node,i)=>node.querySelector("button").onclick=()=>{saved=saved.includes(i)?saved.filter(x=>x!==i):saved.concat(i);try{sessionStorage.setItem(key,JSON.stringify(saved))}catch{}update()});
 update();
 const cart=document.querySelector("#cart");if(cart)cart.onclick=()=>{const dialog=document.querySelector("dialog");dialog.querySelector("p").textContent=document.querySelector("#selection").textContent;dialog.querySelector("button").onclick=()=>dialog.close();dialog.showModal()};
 field.oninput=()=>{cards.forEach(n=>n.hidden=!n.querySelector("h2").textContent.toLowerCase().includes(field.value.trim().toLowerCase()));document.querySelector("#empty").hidden=cards.some(n=>!n.hidden)};
 const pick=new URLSearchParams(location.search).get("item");if(pick&&/^[012]$/.test(pick)){field.value=cards[Number(pick)].querySelector("h2").textContent;field.oninput()}
}
`+formScript;
 files["styles.css"]=`*{box-sizing:border-box}body{--paper:${paper};--ink:${ink};--accent:${accent};margin:auto;width:min(89%,1320px);background:var(--paper);color:var(--ink);font:17px/1.55 Arial,sans-serif;overflow-wrap:anywhere}header,nav,main,.tools,footer{display:flex;align-items:center;justify-content:space-between;gap:20px}header,nav,.tools,footer{flex-wrap:wrap}header,footer{padding:24px 0;border-bottom:1px solid color-mix(in srgb,currentColor 23%,transparent)}footer{border-top:1px solid;padding:32px 0}strong{font-size:27px;letter-spacing:-.055em;display:flex;align-items:center;gap:10px}strong:before{content:"✳";font-size:34px;color:var(--accent);line-height:1}nav a{padding:10px 0;font-size:15px;font-weight:600}a{color:inherit;text-decoration:none}a:hover,[aria-current]{text-decoration:underline;text-underline-offset:6px}main{padding:clamp(32px,5vw,80px) 0;gap:5%}main>div{width:48%;min-width:0}figure{margin:0;width:47%;position:relative}img,svg{width:100%;height:auto;display:block}figure img,figure svg{aspect-ratio:1;object-fit:cover;border-radius:18px}figcaption{position:absolute;bottom:18px;left:18px;padding:7px 12px;background:var(--paper);color:var(--ink);font:12px monospace;border-radius:6px}small{font:600 12px monospace;letter-spacing:.13em;text-transform:uppercase}i{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--accent)}h1,h2{font-size:clamp(44px,6.65vw,108px);line-height:.99;letter-spacing:-.065em;margin:.26em 0;text-wrap:balance}h2{font-size:clamp(36px,4vw,64px)}main p{max-width:43ch;margin:22px 0;font-size:clamp(17px,1.4vw,21px)}button,.action{display:inline-flex;align-items:center;gap:24px;cursor:pointer;border:0;padding:13px 22px;background:var(--accent);color:var(--paper);font:600 16px/1.45 Arial,sans-serif;border-radius:30px}.action{margin-top:10px}.action span{font-size:21px}button:hover,.action:hover{background:var(--ink);text-decoration:none}button[aria-pressed=true]{background:var(--ink)}section{padding:48px 0;border-top:1px solid color-mix(in srgb,currentColor 25%,transparent)}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:28px;margin:30px 0}.grid svg{margin-bottom:22px;aspect-ratio:1.2;object-fit:contain;border-radius:12px}.grid h2{font-size:clamp(27px,2.4vw,40px);letter-spacing:-.04em}.grid p{margin:12px 0 24px}article:not([hidden]){display:flex;flex-direction:column;align-items:flex-start}article button{margin-top:auto}input,textarea{display:block;padding:14px;width:100%;font:inherit;margin:8px 0 20px;border:1px solid currentColor;border-radius:8px;color:inherit;background:var(--paper)}input::placeholder{color:inherit;opacity:.75}.tools input{width:min(100%,300px);margin:0}form{max-width:600px}form button{margin:0 8px 10px 0}textarea{min-height:140px}dialog{max-width:min(90%,480px);border:none;padding:32px;background:var(--paper);color:inherit;border-radius:18px}dialog::backdrop{background:#0008}
.restaurant h1,.mandhi h1,.biryani h1,.property h1,.fashion h1{font-family:Georgia,serif;font-weight:400;letter-spacing:-.055em}
:is(.mandhi,.restaurant,.biryani) strong{font:600 30px Georgia,serif}
:is(.mandhi,.restaurant,.biryani) figure>*:first-child{border-radius:50% 50% 8px 8px}
:is(.mandhi,.restaurant,.biryani) article{border-block-start:1px solid;padding:25px 0}
.portfolio h1{font-size:clamp(56px,9vw,148px)}
.portfolio figure>*:first-child{border-radius:48% 48% 48% 12px}
.fashion figure img{border-radius:0}.fashion strong{letter-spacing:.1em;text-transform:uppercase;font-family:Georgia,serif}
.property figure img{border-radius:0 80px 0 0}
@media(max-width:740px){body main{flex-direction:column;align-items:stretch;gap:28px;padding:36px 0}main>div,figure{width:100%}h1{font-size:clamp(44px,13vw,70px)}.grid{grid-template-columns:1fr}nav{gap:4px 14px}nav a{font-size:14px}.grid svg{max-height:340px}header{gap:6px;padding:16px 0}section{padding:32px 0}}
@media(prefers-reduced-motion:no-preference){button,.action{transition:transform .18s,background .2s}button:hover,.action:hover{transform:translateY(-2px)}}`;
 return files;
}

export function editionStyle(kind:Kind,edition:number) {
 if(!edition)return "";
 const accent=kind==="portfolio"?"#4432bd":kind==="mandhi"||kind==="biryani"?"#803513":"#243e36";
 return edition===1 ? `body{--accent:${accent};--ink:#28231d;--paper:#faf6e9}body main h1{font-family:Georgia,serif;font-weight:400;font-style:italic}body main figure>*:first-child{border-radius:6px 25% 6px 6px}.action{border-radius:6px}@media(min-width:741px){main{flex-direction:row-reverse}}` :
 `body{--accent:${accent};--paper:#fffdf7;--ink:#181913}body main h1{font-family:system-ui,sans-serif;font-weight:750}body main figure>*:first-child{border-radius:50%}main{border-bottom:4px solid var(--accent)}@media(min-width:741px){main{display:grid;grid-template-columns:55% 40%}main>div,figure{width:100%}}`;
}
