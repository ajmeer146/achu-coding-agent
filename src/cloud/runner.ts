import {codingAgentTask,AgentTaskResultSchema} from "./agent-task.js";

const endpoint=process.env.ACHU_RUN_ENDPOINT;
const token=process.env.ACHU_RUN_TOKEN;
delete process.env.ACHU_RUN_TOKEN;
if(!endpoint || !token || !/^https:\/\/[\w.-]+\/api\/coding-agent\/cloud\/run_rw_[a-f0-9]{40}$/.test(endpoint)) {
  throw Error("Invalid run endpoint");
}
const headers={authorization:"Bearer "+token,"content-type":"application/json"};
// The VM only receives a short-lived capability for this job. Provider, database,
// deployment and infrastructure credentials stay outside the execution environment.
process.env.NVIDIA_BASE_URL=endpoint+"/v1";
process.env.NVIDIA_API_KEY=token;
async function send(op:string,body:unknown,timeout=10000) {
  const response=await fetch(endpoint+"/"+op,{
    method:"POST",headers,body:JSON.stringify(body),redirect:"error",signal:AbortSignal.timeout(timeout)
  });
  if(!response.ok) throw Error("Run callback rejected: "+response.status);
  return response;
}

let pending:Record<string,unknown>={};
let flushing:Promise<void>|undefined;
function flush() {
  if(!flushing) flushing=(async()=>{
    while(Object.keys(pending).length) {
      const patch=pending;
      pending={};
      await send("progress",patch,5000).catch(()=>{});
    }
  })().finally(()=>{flushing=undefined;});
  return flushing;
}

async function main() {
  const input=await (await send("input",{})).json();
  const payload=codingAgentTask.schema.parse(input);
  if(payload.workspaceRoot || payload.gitPushApproved) throw Error("Invalid cloud privilege");
  const output=AgentTaskResultSchema.parse(await codingAgentTask.run(payload,(key,value)=>{
    pending[key]=value;
    if(key==="stepName"||key==="previewHtml"||key==="latestLog") void flush();
  }));
  if(!payload.planOnly && output.success && !output.verificationPassed) {
    output.success=false;
    output.error="Verification did not pass.";
  }
  await flush();
  const serialized=JSON.stringify(output);
  if(serialized.includes(token!)) throw Error("Unsafe artifact");
  const bytes=Buffer.from(serialized);
  if(bytes.length>24*1024*1024)throw Error("Result too large");
  // Keep callbacks under the hosting provider's request limit. Writes are
  // idempotent by sequence number. Only the last request commits the result.
  const size=2*1024*1024;
  for(let offset=0;offset<bytes.length;offset+=size) {
    const part={index:offset/size,data:bytes.subarray(offset,offset+size).toString("base64")};
    await send("chunk",part).catch(()=>send("chunk",part));
  }
  const receipt={count:Math.ceil(bytes.length/size)};
  await send("complete",receipt,30000).catch(()=>send("complete",receipt,30000));
  console.info("Terminal result persisted",{success:output.success,artifactCount:output.artifacts?.length??0});
}
main().then(()=>process.exit(0),async()=>{
  await send("failure",{}).catch(()=>{});
  console.error("Cloud execution or result delivery failed");
  process.exit(1);
});
