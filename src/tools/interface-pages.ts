// Short standalone interfaces can be built locally even when inference is unavailable.
export function panelIntent(raw:string){
 const m=/^(?:(?:please )?(?:build|create|make|design|generate)(?: me)? )?(?:an? )?(?:(?:premium|premimum|modern|responsive|beautiful|simple|clean|professional|dark|light|colorful|elegant) )*(login|log in|sign[ -]?in|(?:system |activity |event |application |audit )?logs?)(?: (?:page|screen|dashboard|viewer|monitor|interface))(?: pannu)?[.!]?$/i.exec(raw.trim().replace(/\s+/g," "));
 if(m)return /login|log in|sign/i.test(m[1])?"login":"logs";
}
const css=`
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 system-ui,sans-serif;--bg:#10121c;--ink:#f6f5ff;--muted:#b2b7ce;--line:#363949;--panel:#1b1e2d;--accent:#adffdc;--dark:#142223}
body.light{--bg:#f2f5fa;--ink:#142033;--muted:#47586d;--line:#ccd6e4;--panel:#fff;--accent:#b0efde}
main{max-width:1120px;width:92%;margin:5vh auto}header,.tools,footer{display:flex;align-items:center;gap:14px;flex-wrap:wrap;justify-content:space-between}
header{padding-bottom:22px;border-bottom:1px solid var(--line)}strong{letter-spacing:-.05em;font-size:22px}strong:before{content:'◈';margin-right:9px;color:#34b892}
small,p,footer{color:var(--muted)}small{font:600 13px monospace;letter-spacing:.08em}
h1{font-size:clamp(36px,5vw,64px);line-height:1.08;letter-spacing:-.06em;margin:32px 0 14px}p{margin:0 0 28px}
section{border:1px solid var(--line);border-radius:20px;background:var(--panel);overflow:hidden}
.tools,footer{padding:20px}button,input,select{background:var(--bg);color:inherit;font:inherit;border:1px solid var(--line);border-radius:10px;padding:11px 15px;min-height:46px;max-width:100%}
button,select{cursor:pointer}button{font-weight:650}button:hover{border-color:#34b892}.primary{background:var(--accent);color:var(--dark)}:focus-visible{outline:3px solid #39b899;outline-offset:2px}
input{min-width:0;flex:1}input::placeholder{color:var(--muted)}
ul{margin:0;padding:0}li{list-style:none;display:grid;grid-template-columns:7em 6em 1fr;gap:8px;padding:18px 20px;border-block:1px solid var(--line);overflow-wrap:anywhere}li+li{border-top:0}time,b{font:14px/1.75 monospace}time{color:var(--muted)}b{color:#4cc79d}b.warn{color:#eda545}
.auth{max-width:950px;display:grid;grid-template-columns:1fr 1fr;min-height:560px;margin:10vh auto;width:92%}
form{padding:clamp(22px,4vw,56px);align-self:center;min-width:0}
form h1{font-size:40px}form input,form button.primary{display:block;width:100%;margin:6px 0 18px}
figure{margin:0;background:#c9bcfc;color:#1a1535;display:grid;place-items:center}svg{width:100%}
@media(max-width:680px){.auth{display:block;margin:4vh auto}figure{height:140px;overflow:hidden;align-content:center}li{grid-template-columns:1fr 1fr}li span{grid-column:1/-1}.tools input{flex-basis:100%}.tools,footer{padding:14px;gap:8px}main{margin:22px auto}}
`;
const logs=`<main><header><strong>Trace</strong><small>LOCAL SESSION</small></header>
<h1>Activity log</h1><p>Inspect events from this browser session. Data stays on this device.</p>
<section><div class="tools"><input aria-label="Search logs" placeholder="Search events" type="search"><select aria-label="Level"><option>All levels</option><option>Info</option><option>Warning</option></select><button id="sample">Add sample</button></div>
<ul aria-label="Log entries"></ul><footer><output aria-live="polite"></output><button id="clear">Clear</button><button class="primary" id="export">Export JSON</button></footer></section></main>`;
const events=`
const q=s=>document.querySelector(s);
let rows=[];
function filter(){return rows.filter(row=>(q("select").selectedIndex===0||row.level===q("select").value)&&row.message.toLowerCase().includes(q("input").value.trim().toLowerCase()))}
function render(){
 const shown=filter();
 q("ul").replaceChildren(...shown.map(row=>{
 const li=document.createElement("li");
 for(const [tag,value] of [["time",row.time],["b",row.level],["span",row.message]]){
 const el=document.createElement(tag);el.textContent=value;if(tag==="b"&&value==="Warning")el.className="warn";li.append(el)}
 return li;
 }));
 q("output").textContent=shown.length?shown.length+" of "+rows.length+" events":rows.length?"No matches. Adjust your filters.":"No events in this session.";
}
function record(message,level="Info"){rows.unshift({time:new Date().toLocaleTimeString("en-GB"),level,message});rows.length=Math.min(500,rows.length);render()}
q("input").oninput=q("select").onchange=render;
q("#sample").onclick=()=>record("Sample warning · simulated delay","Warning");
q("#clear").onclick=()=>{rows=[];render()};
q("#export").onclick=()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(filter(),null,2)],{type:"application/json"}));a.download="session.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
window.addEventListener("online",()=>record("Network restored"));
window.addEventListener("offline",()=>record("Network disconnected","Warning"));
record("Log viewer opened");record(navigator.onLine?"Browser online":"Browser offline",navigator.onLine?"Info":"Warning");
`;
const login=`<main><section class="auth"><figure><svg viewBox="0 0 420 480" aria-hidden="true">${Array.from({length:20},(_,i)=>'<path transform="rotate('+i*9+' 210 240)" d="M60 240C60 55 360 55 360 240S60 425 60 240Z" fill="none" stroke="#29204f" stroke-width="3"/>').join("")}<circle cx="210" cy="240" r="58" fill="#eaff9e"/></svg></figure>
<form><strong>Orbit</strong><h1>Welcome back</h1><p>Sign in · Interface preview. Use sample details only.</p>
<label>Email address<input type="email" autocomplete="off" required placeholder="name@domain.com"></label>
<label>Password<input type="password" required minlength="8" autocomplete="off" placeholder="8 characters minimum"></label>
<button type="button" aria-pressed="false">Show password</button><button class="primary" type="submit">Sign in</button><output role="status"></output></form></section></main>`;
const validation=`
const password=document.querySelectorAll("input")[1], toggle=document.querySelector("button");
toggle.onclick=()=>{const reveal=password.type==="password";password.type=reveal?"text":"password";toggle.textContent=reveal?"Hide password":"Show password";toggle.setAttribute("aria-pressed",String(reveal))};
document.querySelector("form").onsubmit=e=>{e.preventDefault();password.value="";document.querySelector("output").textContent="Form validated. Connect an authentication service to sign in."};`;
export function renderPanel(mode:"login"|"logs",light:boolean){
 const auth=mode==="login";
 return {"index.html":`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${auth?"Orbit · Sign in":"Trace · Activity log"}</title><link rel="stylesheet" href="styles.css"><script defer src="script.js"></script></head><body class="${light?"light":""}">${auth?login:logs}</body></html>`,"styles.css":css,"script.js":auth?validation:events};
}

// Never emit a draft whose local CSS or JS dependencies haven't arrived yet.
export function draftReady(html:string,css:string,js:string){
 if(!/<\/html>/i.test(html))return false;
 if(!/<style\b[^>]*>[\s\S]*?\S[\s\S]*?<\/style>/i.test(html)&&!css.trim())return false;
 for(const tag of html.match(/<(?:link|script)\b[^>]*>/gi)??[]){
  if(/^<link/i.test(tag)&&!/stylesheet/i.test(tag))continue;
  const url=tag.match(/(?:src|href)\s*=\s*["']([^"']+)/i)?.[1];
  if(url&&!/^https?:/i.test(url)&&!( /^(?:\.\/)?styles\.css$/.test(url)&&css.trim() || /^(?:\.\/)?script\.js$/.test(url)&&js.trim()))return false;
 }
 return true;
}