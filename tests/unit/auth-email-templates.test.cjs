const {test}=require('node:test'),assert=require('node:assert/strict'),{readFileSync}=require('node:fs');
test('all six complete templates avoid localhost, external assets and unsupported action links',()=>{
for(const name of ['confirm-signup','reset-password','magic-link','change-email','invite-user','reauthentication']){
 const html=readFileSync('supabase/email-templates/'+name+'.html','utf8'),subject=readFileSync('supabase/email-templates/'+name+'.subject.txt','utf8').trim();
 assert.ok(html.startsWith('<!doctype html>'));assert.ok(html.endsWith('</body></html>\n'));assert.ok(subject.length>0);
 assert.doesNotMatch(html,/localhost|ConfirmationURL|TokenHash|<script|<img|https?:\/\//i);
 assert.equal(html.includes('{{ .Token }}'),['confirm-signup','reset-password'].includes(name));
 assert.doesNotMatch(subject,/Token/);
}
});
