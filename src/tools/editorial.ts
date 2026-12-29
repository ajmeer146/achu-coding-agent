// Art direction, content and interactions are selected together.
const concepts = {
 restaurant:["Oliva","Seasonal kitchen","Dinner in full colour.","Explore the kitchen through charred vegetables, hand-rolled pasta and a citrus finish.","Menu","Smoked aubergine|Tahini, toasted pine nuts and mint","Ribbon pasta|Slow-roasted tomato, basil and pecorino","Lemon tart|Olive oil pastry and vanilla cream","#fff5dd","#422015","#ad3817","M40 120Q120 195 200 120Q170 230 120 220Q70 230 40 120ZM120 122Q30 135 46 45Q104 42 120 122M120 122Q205 135 194 36Q135 46 120 122"],
 fashion:["Forma","Ready to wear","A lighter silhouette.","Three pieces that move easily from a morning commute to an evening out.","Collection","Column dress|A bias-cut skirt with a soft square neckline","Studio jacket|Relaxed shoulders in brushed cotton","Pleated trouser|Wide legs and a single pressed fold","#f5eee9","#331925","#8a2147","M85 28L54 46L20 105L58 124L78 97L60 212H181L163 97L182 124L220 105L186 46L155 28Q120 80 85 28Z"],
 portfolio:["Offset","Independent designer","Work in motion.","A selection of visual identities, digital products and experiments with print.","Projects","Signal|A modular identity for a music journal","Tidal|A mobile field guide to coastal plants","Paper trail|An exploration of type on folded paper","#f1edff","#211446","#5128c9","M120 15L138 86L205 48L160 111L232 126L157 142L199 206L133 163L115 232L97 165L32 201L77 139L9 123L82 103L44 41L107 82Z"],
 property:["Haven","Residential property","Space to put down roots.","Compare homes by layout, light and outdoor space. Save a shortlist for your next viewing.","Homes","Courtyard house|Three bedrooms around a sheltered garden","The loft|Open-plan living with tall north-facing windows","Terrace flat|Two bedrooms and a rooftop terrace","#e8f0e7","#142e27","#285e49","M20 118L120 25L220 118V211H146V136H94V211H20Z"],
 business:["Meridian","Business strategy","Find your next market.","Choose a starting point for your team, from customer interviews to a launch plan.","Services","Discovery|Interview customers and map unmet needs","Positioning|Define your offer and test the message","Launch|Build a channel plan and track adoption","#edf4fa","#092347","#0749ae","M23 207V146H70V207ZM94 207V92H141V207ZM165 207V32H212V207Z"],
 store:["Object","Everyday objects","A considered shelf.","Explore useful pieces for the desk, the kitchen and the quiet corners in between.","Shop","Arc lamp|A bent metal shade for focused reading light","Stoneware cup|Wheel-thrown clay with a satin glaze","Oak tray|Solid wood with a shallow carved rim","#faf6ec","#222718","#42592a","M20 70L120 21L220 70L120 115ZM20 86L111 129V225L20 177ZM129 129L220 86V177L129 225Z"]
} as const;
type Kind=keyof typeof concepts;
export function editorialBrief(text:string){
 const m=/^(?:(?:create|build|design|make|generate) )?(?:me )?(?:an? )?(?:(?:website|site) for (?:an? )?)?(?:(?:premium|simple|modern|beautiful|luxury|elegant|colorful|colourful|clean|personal|small|online) )*(restaurant|fashion|clothing|designer portfolio|portfolio|real estate|business|consulting|e[ -]?commerce|online store)(?: store| boutique| shop| agency| brand)?(?: website| site| landing page)?(?: (?:named|called) ([\p{L}0-9][\p{L}0-9 '-]{0,28}))?(?: pannu| kudu)?[.!]?$/iu.exec(text);
 if(!m||!/(website|\bsite\b|portfolio|landing page|online store)/i.test(text)||/\b(with|and|using|include)\b/i.test(text))return null;
 const kind:Kind=/restaurant/i.test(m[1])?"restaurant":/fashion|clothing/i.test(m[1])?"fashion":/portfolio/i.test(m[1])?"portfolio":/real estate/i.test(m[1])?"property":/consulting|business/i.test(m[1])?"business":"store";
 return {kind,brand:m[2]?.trim()||concepts[kind][0]};
}
export function editorial(kind:Kind,brand:string,photo:boolean,multi:boolean,form:string,formScript:string){
 const [,label,headline,summary,section,a,b,c,paper,ink,accent,path]=concepts[kind];
 const sale=["fashion","store","restaurant"].includes(kind);
 const entries=[a,b,c].map(s=>s.split("|"));
 const art=(i:number)=>`<svg role="img" aria-label="${label} illustration" viewBox="0 0 240 240"><rect width="240" height="240" fill="${["#ffc857","#c5d7fa","#ffb49b"][i]}"/><circle cx="${75+i*40}" cy="100" r="86" fill="${paper}"/><path transform="rotate(${(i-1)*10} 120 120)" fill="${accent}" d="${path}"/></svg>`;
 const visual=photo?`<img width="720" height="720" alt="${label}" src="cover.webp">`:art(1);
 const items=entries.map(([name,note],i)=>`<article>${art(i)}<small>0${i+1}</small><h2>${name}</h2><p>${note}</p><button type="button" data-save aria-pressed="false">${sale?"Add to bag":"Save"}</button></article>`).join("");
 const browse=`<section id="list"><h1>${section}</h1><input type="search" placeholder="Search ${section.toLowerCase()}" aria-label="Search ${section}"><div class="grid" id="catalog">${items}</div>${sale?'<button type="button" id="cart">Cart</button><dialog><h2>Your cart</h2><p></p><button type="button" id="dismiss">Close</button></dialog>':""}<p role="status" id="selection"></p><p hidden id="empty">No matches. Try another search.</p></section>`;
 const home=`<main><div><small>${label}</small><h1>${headline}</h1><p>${summary}</p><a class="action" href="${multi?"menu.html":"#list"}">Explore ${section.toLowerCase()} ↗</a></div><figure>${visual}</figure></main>`;
 const gallery=`<section><h1>Gallery</h1><div class="grid">${entries.map(([name],i)=>`<a href="menu.html?item=${i}">${art(i)}${name} ↗</a>`).join("")}</div></section>`;
 const about=`<main><div><small>About ${brand}</small><h1>${label}</h1><p>${summary}</p><p>Start with ${entries[0][0]} or ask us about ${entries[2][0]}.</p><a href="contact.html" class="action">Get in touch ↗</a></div><figure>${art(0)}</figure></main>`;
 const sections=multi?[["index","Home",sale?home+browse:home],["menu",section,browse],["about","About",about],["gallery","Gallery",gallery],["contact","Contact",form]]:[["index","Home",home+browse]];
 const files:Record<string,string>={};
 for(const [id,title,body] of sections){
   const nav=sections.map(([slug,name])=>`<a href="${slug}.html"${slug===id?' aria-current="page"':""}>${name}</a>`).join("");
   files[id+".html"]=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${brand} · ${title}</title><link rel="stylesheet" href="styles.css"><script defer src="script.js"></script></head><body class="${kind}"><header><strong>${brand}</strong><nav>${nav}</nav></header>${body}</body></html>`;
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
 files["styles.css"]=`*{box-sizing:border-box}body{margin:auto;width:min(90%,1280px);background:${paper};color:${ink};font:17px/1.55 Arial,sans-serif;overflow-wrap:anywhere}header,nav,main{display:flex;align-items:center;justify-content:space-between;gap:18px}header,nav{flex-wrap:wrap}header{padding:20px 0;border-bottom:1px solid}strong{font-size:28px;letter-spacing:-.055em}nav a{padding:10px 0;font-size:15px}a{color:inherit;text-decoration:none}a:hover,[aria-current]{text-decoration:underline;text-underline-offset:6px}main{padding:4vw 0;min-height:78vh}main div{width:49%}figure{margin:0;width:45%;overflow:hidden}img,svg{width:100%;height:auto;display:block}small{font:bold 13px monospace;letter-spacing:.13em;text-transform:uppercase}h1{font-size:clamp(46px,6.5vw,104px);line-height:1;letter-spacing:-.065em;margin:.3em 0;text-wrap:balance}p{max-width:44ch}button,.action{display:inline-block;border:none;background:${accent};color:white;padding:14px 22px;cursor:pointer;font:inherit;margin:12px 8px 8px 0;border-radius:6px}button:hover,.action:hover{background:${ink}}section{padding:40px 0}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;margin-top:30px}.grid svg{margin-bottom:20px}input,textarea{display:block;padding:14px;width:min(100%,540px);font:inherit;margin:8px 0 20px;border:1px solid;border-radius:5px}textarea{min-height:160px}
.restaurant h1,.property h1,.fashion h1{font:normal clamp(44px,6.5vw,104px)/1 Georgia;letter-spacing:-.05em}.restaurant figure{border-radius:50% 50% 8px 8px}.restaurant .action{border-radius:40px}
.fashion main{flex-direction:row-reverse;text-align:center}.fashion p{margin-inline:auto}.fashion figure{width:48%}.fashion h1{font-style:italic}.fashion strong{font-family:Georgia;letter-spacing:.12em;text-transform:uppercase}
.portfolio main{align-items:flex-start;min-height:0}.portfolio main div{width:58%}.portfolio h1{font-size:clamp(58px,9vw,146px)}.portfolio figure{margin-top:5%;transform:rotate(4deg);box-shadow:8px 8px ${ink}}
.property main{flex-direction:column;align-items:stretch}.property main div{width:auto}.property figure{width:100%}.property img{object-fit:cover;height:clamp(260px,40vw,560px)}.property main svg{max-height:400px}
.business figure{clip-path:polygon(16% 0,100% 0,100% 84%,84% 100%,0 100%,0 16%)}.business small{color:${accent}}
.store main{flex-direction:row-reverse}.store figure{border-radius:50%}.store h1{font-weight:500}.store .action{border-radius:0}
@media(max-width:740px){body main,body[class] main{flex-direction:column;align-items:stretch;padding:36px 0;min-height:0}body[class] main div,body[class] figure{width:100%}.grid{grid-template-columns:1fr}nav{gap:4px 14px}nav a{font-size:14px}.grid svg{max-height:320px}.portfolio figure{transform:none}header{gap:6px}}`;
 return files;
}
