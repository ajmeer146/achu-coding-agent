import { randomUUID } from 'node:crypto';
export function enquiryServer() {
  return String.raw`// Run with node enquiries.mjs and open the printed address. Enquiries stay in the operator's home directory.
import {createServer} from "node:http";
import {readFile,appendFile,mkdir} from "node:fs/promises";
import {homedir} from "node:os";
import {join} from "node:path";
import {randomUUID} from "node:crypto";
const types={"index.html":"text/html","menu.html":"text/html","gallery.html":"text/html","about.html":"text/html","contact.html":"text/html","script.js":"text/javascript","styles.css":"text/css","cover.webp":"image/webp"};
const records=join(homedir(),".site-enquiries","${randomUUID()}");
const server=createServer(async(req,res)=>{
  const finish=(code,body="")=>{res.writeHead(code);res.end(body)};
  try {
    const host="127.0.0.1:"+server.address().port;
    if(req.headers.host!==host)return finish(403);
    const name=req.url.split("?")[0].slice(1)||"index.html";
    res.setHeader("X-Content-Type-Options","nosniff");
    if(req.method==="GET"&&Object.hasOwn(types,name)){
      const file=await readFile(new URL(name,import.meta.url));
      res.setHeader("Content-Type",types[name]);
      return finish(200,file);
    }
    if(name==="api/enquiries"&&req.method==="GET"){res.setHeader("X-Enquiry-Server","1");return finish(204)}
    if(name!=="api/enquiries"||req.method!=="POST")return finish(404);
    if(req.headers.origin!=="http://"+host||req.headers["content-type"]!=="application/json")return finish(403);
    const chunks=[];let size=0;
    for await(const chunk of req){size+=chunk.length;if(size>8192)return finish(413);chunks.push(chunk)}
    let data;try{data=JSON.parse(Buffer.concat(chunks).toString())}catch{return finish(400)}
    if(typeof data?.person!=="string"||!data.person.trim()||data.person.length>80||
      typeof data.message!=="string"||!data.message.trim()||data.message.length>1600)return finish(422);
    await mkdir(records,{recursive:true,mode:0o700});
    await appendFile(join(records,"messages.jsonl"),JSON.stringify({id:randomUUID(),at:new Date().toISOString(),person:data.person.trim(),message:data.message.trim()})+"\n",{mode:0o600});
    return finish(201);
  }catch(err){return finish(err.code==="ENOENT"?404:500)}
});
server.listen(0,"127.0.0.1",()=>console.log("Open http://127.0.0.1:"+server.address().port+" — inbox "+records));`;
}
