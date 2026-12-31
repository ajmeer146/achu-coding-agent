import type {Page} from "playwright";

// Decode in a separate blank document. These paint checks are local. The separate cloud critic takes masked captures.
export async function verifyPaint(page:Page){
 const size=page.viewportSize();
 const captures:Buffer[]=[];
 const url=page.url();
 try{
  for(const width of [375,1280]){
   await page.setViewportSize({width,height:800});
   const image=await page.screenshot({type:"png",animations:"disabled",timeout:5000});
   captures.push(image);
  }

  await page.goto("about:blank");
  for(const image of captures){
   const visible=await page.evaluate(async(data)=>{
    const img=new Image();img.src="data:image/png;base64,"+data;await img.decode();
    const canvas=document.createElement("canvas");canvas.width=96;canvas.height=64;
    const ctx=canvas.getContext("2d")!;ctx.drawImage(img,0,0,96,64);
    const pixels=ctx.getImageData(0,0,96,64).data;
    let edges=0;const rows=new Set<number>();
    for(let i=4;i<pixels.length;i+=4){
      if(Math.abs(pixels[i]-pixels[i-4])+Math.abs(pixels[i+1]-pixels[i-3])+Math.abs(pixels[i+2]-pixels[i-2])>75){edges++;rows.add(Math.floor(i/(4*96)))}
    }
    return edges>18 && rows.size>=4;
   },image.toString("base64"));
   if(!visible)throw new Error("Blank screenshot");
  }
 }finally{
  if(page.url()==="about:blank")await page.goto(url,{waitUntil:"domcontentloaded",timeout:5000});
  if(size)await page.setViewportSize(size);
 }
}
