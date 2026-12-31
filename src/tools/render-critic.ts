import type {Page} from "playwright";
import {z} from "zod";

const verdict=z.object({
 visible:z.string().trim().min(1).max(120),
 score:z.number().int().min(1).max(5),
 issue:z.enum(["pass","layout","contrast","hierarchy","relevance","generic"])
});
type Verdict=z.infer<typeof verdict>;
export type Defect=Exclude<Verdict["issue"],"pass">;
type Evidence={image:string;text:string};
export type Judge=(image:string,brief:string)=>Promise<unknown>;

export const cloudJudge:Judge=async(image,brief)=>{
 const secret=process.env.DEPLOYMENT_SECRET?.trim();
 if(!secret)throw Error("Visual review not configured");
 const response=await fetch("https://www.workswithachu.me/api/coding-agent/design-review",{
   method:"POST",redirect:"error",signal:AbortSignal.timeout(22500),
   headers:{"content-type":"application/json","x-orchestration-secret":secret},
   body:JSON.stringify({image,brief})
 });
 if(!response.ok){
   console.warn("[Design] Review unavailable",response.status);
   throw Error("Visual review unavailable");
 }
 return response.json();
};

const normalized=(s:string)=>s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu,"");
export function evaluateVerdict(raw:unknown,text:string):Defect|undefined {
 const v=verdict.parse(raw);
 const evidence=normalized(v.visible);
 if(evidence.length<2 || !normalized(text).includes(evidence))throw Error("Screenshot evidence did not match");
 console.info("[Design] Screenshot verdict",v.issue,v.score);
 if(v.issue!=="pass")return v.issue;
 if(v.score<4)return "generic";
}

export async function critique(brief:string,capture:()=>Promise<Evidence>,judge:Judge,redesign:(reason:Defect)=>Promise<void>){
 const subject=brief.replace(/\b(?:https?:\/\/|www\.)\S+|\S+@\S+|\+?\d[\d ()-]{7,}\d|\S{40,}/gi,"[private]").slice(0,600);
 for(let pass=0;pass<2;pass++){
  const {image,text}=await capture();
  const problem=evaluateVerdict(await judge(image,subject),text);
  if(!problem)return;
  if(pass===1)throw Error("Design did not pass review");
  await redesign(problem);
 }
}

// Keep the model away from session state, uploads and non-local browser content.
// Stitch both real viewports in an isolated blank page. No pixels enter the logs.
export async function capturePair(page:Page,base:string):Promise<Evidence>{
 const origin=new URL(base);
 if(!["127.0.0.1","localhost","[::1]"].includes(origin.hostname))throw Error("Only isolated previews can be reviewed");
 const original=page.viewportSize();
 const frames:string[]=[];
 const blank=await page.context().newPage();
 try{
  for(const width of [1280,375]){
   await page.setViewportSize({width,height:810});
   await page.evaluate(async()=>{window.scrollTo({top:0,behavior:"instant"});await document.fonts.ready});
   if(new URL(page.url()).origin!==origin.origin)throw Error("Unexpected preview origin");
   const mask=[page.locator("input,textarea,iframe,[contenteditable],a[href^='mailto:'],a[href^='tel:']"),
    page.getByText(/\S+@\S+\.\S+|\+?\d[\d ()-]{8,}\d|(?:sk-|nvapi-|Bearer )\S{12,}/i)];
   frames.push((await page.screenshot({type:"jpeg",quality:84,animations:"disabled",timeout:5000,mask,maskColor:"#888"})).toString("base64"));
  }
  const image=await blank.evaluate(async data=>{
   const canvas=document.createElement("canvas");
   canvas.width=1667;canvas.height=810;
   const ctx=canvas.getContext("2d")!;
   ctx.fillStyle="#777";ctx.fillRect(0,0,1667,810);
   for(const [i,url] of data.entries()){
    const im=new Image();im.src="data:image/jpeg;base64,"+url;await im.decode();
    ctx.drawImage(im,i===0?0:1292,0,i===0?1280:375,810);
   }
   for(const quality of [.84,.67,.5]){
    const encoded=canvas.toDataURL("image/jpeg",quality).split(",")[1];
    if(encoded.length<610000)return encoded;
   }
   throw Error("Screenshot budget exceeded");
  },frames);
  return {image,text:await page.locator("body").innerText({timeout:2500})};
 }finally{
  await blank.close();
  if(original)await page.setViewportSize(original);
 }
}
