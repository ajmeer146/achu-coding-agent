import { WorkflowEntrypoint } from 'cloudflare:workers';
import { dispatch } from './dispatch.mjs';

export default {fetch: dispatch};

// Store only the opaque run ID in Cloudflare. The trusted application claims
// work in PostgreSQL before any VM or publishing side effect is permitted.
export class SiteBuild extends WorkflowEntrypoint {
  async run(event,step) {
    const {id}=event.payload;
    const invoke=async action=>{
      const headers={'x-achu-workflow':this.env.ACHU_WORKFLOW_SECRET};
      if(this.env.PREVIEW_ACCESS)headers['x-vercel-protection-bypass']=this.env.PREVIEW_ACCESS;
      const res=await fetch(this.env.APP_ORIGIN+'/api/coding-agent/cloud/'+id+'/'+action,{
        method:'POST',redirect:'error',headers,signal:AbortSignal.timeout(285000)
      });
      if(!res.ok)throw Error('Control callback rejected ('+res.status+')');
      return (await res.json()).waiting===true;
    };
    const config={retries:{limit:2,delay:'5 seconds',backoff:'exponential'},timeout:'5 minutes'};
    try {
      const waiting=await step.do('launch',config,()=>invoke('launch'));
      if(waiting)await step.waitForEvent('result',{type:'settled',timeout:'30 minutes'});
    } finally {
      await step.do('cleanup',config,()=>invoke('settle'));
    }
  }
}
