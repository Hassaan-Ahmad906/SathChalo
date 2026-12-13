import { readReviewJson, ReviewError } from './staff-review-handler.mjs';
const uuid=value=>typeof value==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);
async function rpc(admin,name,args){const result=await admin.rpc(name,args);if(result.error)throw new Error('Push work unavailable.');return result.data;}
export function createPushWorker({admin,sender}){
  return async request=>{
    const headers={'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'};
    let key=null,lease=null;
    try{
      if(request.method!=='POST'||request.headers.has('origin'))throw new ReviewError(403,'Worker authorization required.');
      key=request.headers.get('x-push-worker-key');
      if(!key||!/^[a-f0-9]{64}$/.test(key))throw new ReviewError(403,'Worker authorization required.');
      const body=await readReviewJson(request,1024);
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length)throw new ReviewError(400,'Use an empty worker request.');
      if(await rpc(admin,'verify_push_worker_key',{p_key:key})!==true)throw new ReviewError(403,'Worker authorization required.');
      const work=await rpc(admin,'claim_push_work',{p_key:key});
      if(!work||!Array.isArray(work.jobs)||work.jobs.length>2)throw new Error('Invalid work contract.');
      if(work.lease===null)return new Response('{"busy":true}',{status:202,headers});
      if(!uuid(work.lease))throw new Error('Invalid work lease.');lease=work.lease;
      await sender.authorize();
      let sent=0,retried=0;
      for(const job of work.jobs){
        if(!uuid(job.notificationId)||typeof job.revision!=='string'||!/^[1-9][0-9]{0,15}$/.test(job.revision)
          ||!Array.isArray(job.devices)||job.devices.length>2||job.devices.some(id=>!uuid(id))
          ||new Set(job.devices).size!==job.devices.length)throw new Error('Invalid push job.');
        for(const device of job.devices){
          const scope={p_key:key,p_lease:lease,p_notification:job.notificationId,p_revision:job.revision,p_device:device};
          const delivery=await rpc(admin,'prepare_push_delivery',scope);
          let outcome='skip';
          if(delivery!==null){
            if(typeof delivery?.token!=='string'||!/^[A-Za-z0-9_:/+=.-]{32,4096}$/.test(delivery.token)
              ||typeof delivery.tokenHash!=='string'||!/^[a-f0-9]{64}$/.test(delivery.tokenHash)
              ||typeof delivery.urgent!=='boolean'||!Number.isInteger(delivery.ttl)||delivery.ttl<1||delivery.ttl>60
              ||(delivery.urgent&&delivery.ttl>15))throw new Error('Invalid private delivery.');
            outcome=await sender.send(delivery.token,{urgent:delivery.urgent,ttl:delivery.ttl});
            if(!['sent','retry','unregistered'].includes(outcome))throw new Error('Invalid send result.');
          }
          const acknowledged=await rpc(admin,'record_push_delivery',{...scope,p_token_hash:delivery?.tokenHash??null,p_outcome:outcome});
          if(acknowledged===true){if(outcome==='sent')sent++;if(outcome==='retry')retried++;}
        }
      }
      if(await rpc(admin,'finish_push_work',{p_key:key,p_lease:lease,p_success:true})!==true)throw new Error('Expired worker lease.');
      lease=null;
      return new Response(JSON.stringify({checked:work.jobs.length,sent,retried}),{headers});
    }catch(error){
      if(lease&&key)await rpc(admin,'finish_push_work',{p_key:key,p_lease:lease,p_success:false}).catch(()=>{});
      return new Response('{"error":"Push delivery unavailable."}',{status:error instanceof ReviewError?error.status:503,headers});
    }
  };
}
