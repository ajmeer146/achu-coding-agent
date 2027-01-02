const secretBytes=new TextEncoder();
export async function dispatch(request,env) {
  const key=env.ACHU_WORKFLOW_SECRET;
  const actual=request.headers.get('x-achu-workflow')||'';
  if(request.method!=='POST'||!key||key.length<32||actual.length!==key.length||
      !/^[a-f0-9]{64}$/.test(actual)||!crypto.subtle.timingSafeEqual(secretBytes.encode(key),secretBytes.encode(actual))){
    return new Response(null,{status:401});
  }
  const op=new URL(request.url).pathname;
  if(op==='/health')return Response.json({ready:!!env.BUILDS,origin:env.APP_ORIGIN,protocol:1});
  const {id}=await request.json().catch(()=>({}))||{};
  if(typeof id!=='string'||!/^run_rw_[0-9a-f]{40}$/.test(id))return new Response(null,{status:400});
  try {
    if(op==='/start'){
      const result=await env.BUILDS.createBatch({instances:[{id,params:{id}}]});
      if(!result.created?.length && !result.errors?.some(x=>Number(x.code)===10405))return new Response(null,{status:503});
    }else if(op==='/settled'){
      const run=await env.BUILDS.get(id);
      await run.sendEvent({type:'settled',payload:{done:true}});
    }else return new Response(null,{status:404});
    return Response.json({id});
  } catch {
    return new Response(null,{status:503});
  }
}
