const {test}=require('node:test');const assert=require('node:assert/strict');
const ts=require('typescript'),{readFileSync}=require('node:fs');
const api={};new Function('exports',ts.transpileModule(readFileSync('src/features/auth/googleOAuth.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(api);
const {isUniversityGoogleEmail,googleCallbackCode,googleRedirect,signInWithUniversityGoogle}=api;
const redirect='sathchalo://auth/callback',code='synthetic-code-for-unit-only';
test('university suffix validation requires the complete email and DNS label boundary',()=>{
 for(const v of ['a@pu.edu.pk','a@students.pucit.edu.pk','Student@PUCIT.EDU.PK'])assert.equal(isUniversityGoogleEmail(v),true,v);
 for(const v of ['a@gmail.com','a@edu.pk','a@fakeedu.pk','a@u.edu.pk.evil.test','a@-u.edu.pk','a@u..edu.pk',' a@u.edu.pk','a@@u.edu.pk','a@u.edu.pk\n','a..b@u.edu.pk',null])assert.equal(isUniversityGoogleEmail(v),false,String(v));
});
test('callback accepts one code only at the exact scheme, host and path',()=>{
 assert.equal(googleCallbackCode(redirect+'?code='+code,redirect),code);
 for(const v of ['sathchalo://auth/callback-other?code='+code,'evil://auth/callback?code='+code,redirect+'?code='+code+'&code=other-code',redirect+'#access_token=synthetic',redirect+'?error=denied&code='+code,'sathchalo://person@auth/callback?code='+code,redirect+'?code=short'])assert.equal(googleCallbackCode(v,redirect),null);
 assert.equal(googleCallbackCode('http://localhost:8083/auth/callback?code='+code,'http://localhost:8083/auth/callback'),code);
 assert.equal(googleCallbackCode('http://localhost:8084/auth/callback?code='+code,'http://localhost:8083/auth/callback'),null);
});
test('web callback origins are exact and cannot be changed to a LAN/attacker host',()=>{
 assert.equal(googleRedirect(),redirect);assert.equal(googleRedirect('http://localhost:8083'),'http://localhost:8083/auth/callback');
 for(const v of ['http://192.168.1.2:8083','https://evil.test'])assert.throws(()=>googleRedirect(v));
});
async function scenario(options={}){
 const saved=process.env.EXPO_PUBLIC_SUPABASE_URL;process.env.EXPO_PUBLIC_SUPABASE_URL='https://synthetic.supabase.co';
 const calls={browser:0,exchange:0,logout:0,oauth:0};
 const provider=new URL('https://synthetic.supabase.co/auth/v1/authorize');for(const [key,value]of Object.entries({provider:'google',redirect_to:redirect,code_challenge_method:'s256',code_challenge:'synthetic-s256-challenge'}))provider.searchParams.set(key,value);
 const client={rpc:async name=>{assert.equal(name,'get_google_sign_in_setup');return{data:{enabled:options.enabled??true,emailSuffix:'.edu.pk'}};},auth:{
  signInWithOAuth:async value=>{calls.oauth++;assert.equal(value.provider,'google');assert.equal(value.options.redirectTo,redirect);assert.equal(value.options.skipBrowserRedirect,true);assert.equal(value.options.queryParams.prompt,'select_account');return{data:{url:options.providerUrl??provider.toString()}};},
  exchangeCodeForSession:async value=>{calls.exchange++;assert.equal(value,code);return{data:options.exchangeError?{session:null,user:null}:{session:{},user:{id:'synthetic-user',email:options.email??'student@synthetic.edu.pk'}},error:options.exchangeError?{message:'private upstream detail'}:null};},
  signOut:async value=>{calls.logout++;assert.deepEqual(value,{scope:'local'});return{};},
 }};
 try{const result=await signInWithUniversityGoogle(client,async()=>{calls.browser++;return{type:options.browserType??'success',url:options.callback??redirect+'?code='+code};},redirect);return{result,calls};}
 finally{if(saved===undefined)delete process.env.EXPO_PUBLIC_SUPABASE_URL;else process.env.EXPO_PUBLIC_SUPABASE_URL=saved;}
}
test('closed server gate opens no browser and performs no OAuth/code exchange',async()=>{
 const {result,calls}=await scenario({enabled:false});assert.equal(result.ok,false);assert.deepEqual(calls,{browser:0,exchange:0,logout:0,oauth:0});
});
test('university OAuth success returns only account identity, never metadata-derived authority',async()=>{
 const {result,calls}=await scenario();assert.deepEqual(result,{ok:true,user:{id:'synthetic-user',email:'student@synthetic.edu.pk'}});assert.equal(calls.exchange,1);
});
test('cancellation, unexpected callback and provider URL fail without exchanging a code',async()=>{
 for(const options of [{browserType:'cancel'},{callback:'https://evil.test/auth/callback?code='+code},{callback:redirect+'#error=access_denied'},{providerUrl:'https://evil.test/auth/v1/authorize'}]){const {result,calls}=await scenario(options);assert.equal(result.ok,false);assert.equal(calls.exchange,0);}
});
test('defensive client check clears an unexpected personal-account session and masks errors',async()=>{
 const personal=await scenario({email:'student@gmail.com'});assert.equal(personal.result.ok,false);assert.equal(personal.calls.logout,1);
 const failed=await scenario({exchangeError:true});assert.equal(failed.result.ok,false);assert.ok(!failed.result.message.includes('private upstream'));
});
