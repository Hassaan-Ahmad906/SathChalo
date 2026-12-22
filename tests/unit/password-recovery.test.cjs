const {test}=require('node:test'),assert=require('node:assert/strict'),{readFileSync}=require('node:fs'),ts=require('typescript');
function load(file,deps={}){const api={};new Function('exports','require',ts.transpileModule(readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(api,n=>deps[n]);return api;}
const google=load('src/features/auth/googleOAuth.ts');
const api=load('src/features/auth/passwordRecovery.ts',{'./googleOAuth':google});
const email='student@synthetic.edu.pk';
function fixture({expired=false,mismatch=false,changeError=false}={}){const calls=[];return{calls,client:{auth:{
resetPasswordForEmail:async e=>{calls.push('send');assert.equal(e,email);return{};},
verifyOtp:async v=>{calls.push('verify');assert.deepEqual(v,{email,token:'123456',type:'recovery'});return{error:expired?{}:null,data:expired?{}:{session:{},user:{id:'synthetic',email:mismatch?'other@synthetic.edu.pk':email,email_confirmed_at:'2026-12-22'}}};},
updateUser:async v=>{calls.push('update');assert.deepEqual(Object.keys(v),['password']);return{error:changeError?{}:null};},
signOut:async v=>{calls.push('logout');assert.deepEqual(v,{scope:'local'});},dispose:async()=>calls.push('dispose'),
}}};}
test('recovery rejects personal emails, invalid code and short passwords before verification',async()=>{
for(const args of [['a@gmail.com','123456','synthetic-long-password'],[email,'bad','synthetic-long-password'],[email,'123456','short']]){const f=fixture();assert.equal((await api.completePasswordRecovery(f.client,...args)).ok,false);assert.deepEqual(f.calls,['logout','dispose']);}
});
test('expired/mismatched recovery never updates password; transient session always clears',async()=>{
for(const config of [{expired:true},{mismatch:true}]){const f=fixture(config);assert.equal((await api.completePasswordRecovery(f.client,email,'123456','synthetic-long-password')).ok,false);assert.deepEqual(f.calls,['verify','logout','dispose']);}
});
test('recovery request and successful/failed password changes dispose their isolated client',async()=>{
const f=fixture();assert.equal((await api.requestPasswordRecovery(f.client,email)).ok,true);assert.deepEqual(f.calls,['send','dispose']);
for(const changeError of [false,true]){const f=fixture({changeError});assert.equal((await api.completePasswordRecovery(f.client,email,'123456','synthetic-long-password')).ok,!changeError);assert.deepEqual(f.calls,['verify','update','logout','dispose']);}
});
