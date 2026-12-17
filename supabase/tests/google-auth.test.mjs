import assert from 'node:assert/strict';
import {before,after,test} from 'node:test';
import {PGlite} from '@electric-sql/pglite';
import {schemaSQL,id} from './booking-fixture.mjs';
const db=new PGlite();
const email='student@campus.synthetic.edu.pk';
const user=id(901),other=id(902);
const claims={sub:user,email,role:'authenticated',aal:'aal2',amr:[{method:'oauth'},{method:'totp'}],app_metadata:{provider:'google'}};
const token=(emailValue=email,method='oauth',extra={})=>({user_id:user,authentication_method:method,claims:{...claims,email:emailValue,...extra}});
const signup=(value=email,provider='google',newId=id(990))=>({user:{id:newId,email:value,app_metadata:{provider},user_metadata:{provider:'google',email_verified:true}}});
async function hook(name,event,role='supabase_auth_admin'){
  assert.ok(['before_university_google_user_created','university_google_access_token'].includes(name));
  await db.exec('begin');try{await db.exec(`set local role ${role}`);return (await db.query(`select public.${name}($1::jsonb) value`,[JSON.stringify(event)])).rows[0].value;}finally{await db.exec('rollback');}
}
before(async()=>{await db.exec(await schemaSQL());await db.query('insert into auth.users values($1,$2),($3,$4)',[user,email,other,'provisioned@example.test']);await db.query("insert into auth.identities(user_id,provider,identity_data) values($1,'google',$2::jsonb)",[user,JSON.stringify({email,email_verified:true})]);});
after(()=>db.close());
test('Google policy is closed by default; public setup contains no account or credentials',async()=>{
  assert.equal((await hook('before_university_google_user_created',signup())).error.http_code,403);
  await db.exec('set role anon');try{assert.deepEqual((await db.query('select public.get_google_sign_in_setup() value')).rows[0].value,{enabled:false,emailSuffix:'.edu.pk'});}finally{await db.exec('reset role');}
});
test('Google signup accepts strict .edu.pk labels and rejects suffix tricks, personal and malformed emails',async()=>{
  await db.exec('update sathchalo_private.google_auth_control set enabled=true');
  for(const value of [email,'Student@PUCIT.EDU.PK','a@students.synthetic.edu.pk'])assert.deepEqual(await hook('before_university_google_user_created',signup(value)),{});
  for(const value of ['a@gmail.com','a@edu.pk','a@fakeedu.pk','a@uni.edu.pk.evil.test','a@-uni.edu.pk','a@uni..edu.pk','a@uni.edu.pk.','a@@uni.edu.pk','a\n@uni.edu.pk','a@uni.edu.pk\n','a..b@uni.edu.pk',' a@uni.edu.pk','a@'+'x'.repeat(64)+'.edu.pk',null])assert.equal((await hook('before_university_google_user_created',signup(value))).error.http_code,403, String(value));
});
test('public password signup cannot masquerade as trusted Google provider metadata',async()=>{
  assert.equal((await hook('before_university_google_user_created',signup(email,'email'))).error.http_code,403);
});
test('access hook preserves signed claims and never grants student, driver or staff approval',async()=>{
  assert.deepEqual(await hook('university_google_access_token',token()),{claims});
  assert.equal((await db.query('select count(*)::int n from public.profiles')).rows[0].n,0);
});
test('existing personal, linked mismatched and unverified Google identities cannot get a token',async()=>{
  for(const value of ['a@gmail.com','a@uni.edu.pk.evil.test','different@synthetic.edu.pk'])assert.equal((await hook('university_google_access_token',token(value))).error.http_code,403);
  await db.exec("update auth.identities set identity_data=identity_data||'{\"email_verified\":false}'::jsonb");
  assert.equal((await hook('university_google_access_token',token())).error.http_code,403);
  await db.exec("update auth.identities set identity_data=identity_data||'{\"email_verified\":true}'::jsonb");
});
test('Google refresh/MFA use trusted identity, not editable user_metadata or first-provider hints',async()=>{
  const event=token(email,'token_refresh',{app_metadata:{provider:'email'},user_metadata:{email:'a@gmail.com',email_verified:true}});
  assert.ok(!(await hook('university_google_access_token',event)).error);
  await db.query('update auth.users set email=$1 where id=$2',['a@gmail.com',user]);
  assert.equal((await hook('university_google_access_token',event)).error.http_code,403);
  await db.query('update auth.users set email=$1 where id=$2',[email,user]);
});
test('provisioned password and TOTP sign-in stay available without a university Google identity',async()=>{
  for(const method of ['password','totp','token_refresh']){
    const event={user_id:other,authentication_method:method,claims:{...claims,sub:other,email:'provisioned@example.test',app_metadata:{provider:'email'},amr:[{method:'password'},{method:'totp'}]}};
    assert.deepEqual(await hook('university_google_access_token',event),{claims:event.claims});
  }
});
test('ordinary and service clients cannot invoke hooks or modify Google admission',async()=>{
  for(const role of ['anon','authenticated','service_role']){
    await assert.rejects(hook('university_google_access_token',token(),role),{code:'42501'});
    await db.exec('begin');try{await db.exec(`set local role ${role}`);await assert.rejects(db.exec('update sathchalo_private.google_auth_control set enabled=true'),{code:'42501'});}finally{await db.exec('rollback');}
  }
});
test('pilot account ceiling denies new OAuth signup',async()=>{
  for(let n=910;n<938;n++)await db.query('insert into auth.users values($1,$2)',[id(n),`pilot${n}@synthetic.edu.pk`]);
  assert.equal((await hook('before_university_google_user_created',signup())).error.http_code,403);
});
test('pending signup reservations also consume capacity and expired/committed leases are reclaimed',async()=>{
  await db.exec("delete from auth.users where email like 'pilot%'");
  for(let n=940;n<968;n++)await db.query("insert into sathchalo_private.google_signup_reservations values($1,clock_timestamp()+interval '10 minutes')",[id(n)]);
  assert.equal((await hook('before_university_google_user_created',signup())).error.http_code,403);
  assert.deepEqual(await hook('before_university_google_user_created',signup(email,'google',id(940))),{});
  await db.query('update sathchalo_private.google_signup_reservations set expires_at=clock_timestamp()-interval \'1 second\' where user_id=$1',[id(940)]);
  assert.deepEqual(await hook('before_university_google_user_created',signup()),{});
});
