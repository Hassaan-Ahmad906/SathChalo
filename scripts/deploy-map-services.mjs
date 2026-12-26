// Deploy code only to the authorized development project. No provider activation.
import {execFileSync} from 'node:child_process';
const ref=new URL(process.env.EXPO_PUBLIC_SUPABASE_URL).hostname.split('.')[0];
if(!/^[a-z0-9]{20}$/.test(ref))throw Error('Invalid development reference');
const name=process.argv[2]??'map-services';if(!['map-services','shared-trip-route'].includes(name))throw Error('Unknown map gateway');
try{
 execFileSync('cmd.exe',['/d','/s','/c','npx.cmd --offline --yes supabase@3.5.0 functions deploy '+name+' --use-api --yes --remote='+ref],{encoding:'utf8',stdio:['ignore','pipe','pipe'],windowsHide:true,timeout:120000});
 const response=await fetch(process.env.EXPO_PUBLIC_SUPABASE_URL+'/functions/v1/'+name,{method:'POST',headers:{apikey:process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json'},body:JSON.stringify({action:'status'}),redirect:'error',signal:AbortSignal.timeout(10000)});
 if(response.status!==401)throw Error();
 console.log(JSON.stringify({development:true,function:name,deployed:true,anonymousDenied:true,providerUsed:false,settingsChanged:false}));
}catch{console.error('Map gateway deployment/check failed; private CLI details suppressed.');process.exitCode=1;}
