import {readReviewJson,ReviewError} from './staff-review-handler.mjs';
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(v);
async function rpc(admin,name,args){const r=await admin.rpc(name,args);if(r.error){const e=new Error('Maintenance unavailable.');e.denied=r.error.code==='42501';throw e;}return r.data;}
export function createEvidenceRetention({admin}){
  return async request=>{
    const headers={'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'};let key,lease;
    try{
      key=request.headers.get('x-retention-key');
      if(request.method!=='POST'||request.headers.has('origin')||!key||!/^[a-f0-9]{64}$/.test(key))throw new ReviewError(403,'Maintenance authorization required.');
      const body=await readReviewJson(request,1024);
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length)throw new ReviewError(400,'Use an empty maintenance request.');
      const work=await rpc(admin,'claim_evidence_retention',{p_key:key});
      if(!work||!Array.isArray(work.jobs)||work.jobs.length>5)throw Error('Invalid maintenance contract.');
      if(work.lease===null)return new Response('{"busy":true}',{status:202,headers});
      if(!uuid(work.lease))throw Error('Invalid maintenance lease.');lease=work.lease;
      // Validate the complete batch before any irreversible Storage API call.
      const seen=new Set();
      for(const job of work.jobs){
        if(!uuid(job.requestId)||!['student','driver'].includes(job.kind)||!Array.isArray(job.paths)||!job.paths.length
          ||job.paths.length>(job.kind==='student'?5:4)||new Set(job.paths).size!==job.paths.length
          ||seen.has(job.kind+job.requestId))throw Error('Invalid maintenance job.');
        seen.add(job.kind+job.requestId);
        const kinds=job.kind==='student'?'cnic_front|cnic_back|student_card_front|student_card_back|address_proof':'licence_front|licence_back|vehicle_registration|vehicle_photo';
        const canonical=new RegExp('^'+(job.kind==='driver'?'driver/':'')+job.requestId+'/('+kinds+')\\.(jpg|png)$');
        if(job.paths.some(path=>typeof path!=='string'||!canonical.test(path)))throw Error('Invalid maintenance path.');
      }
      let completed=0;
      for(const job of work.jobs){
        if(await rpc(admin,'prepare_evidence_retention',{p_key:key,p_lease:lease,p_kind:job.kind,p_request:job.requestId})!==true)continue;
        const removed=await admin.storage.from('verification-evidence').remove(job.paths);
        if(removed.error)continue;
        if(await rpc(admin,'finish_evidence_retention',{p_key:key,p_lease:lease,p_kind:job.kind,p_request:job.requestId})===true)completed++;
      }
      return new Response(JSON.stringify({checked:work.jobs.length,completed}),{headers});
    }catch(e){return new Response('{"error":"Evidence maintenance unavailable."}',{status:e instanceof ReviewError?e.status:e?.denied?403:503,headers});}
    finally{if(key&&lease)await rpc(admin,'release_evidence_retention',{p_key:key,p_lease:lease}).catch(()=>{});}
  };
}
