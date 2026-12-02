'use strict';
const {test}=require('node:test');const assert=require('node:assert/strict');const http=require('node:http');const fs=require('node:fs');const path=require('node:path');const access=require('../api/access');const study=require('../api/study');
process.chdir(path.join(__dirname,'..'));
const KEY='NVI-TEST-ONLY-DO-NOT-USE-58c2';
test('Private gateway: fail closed, credentials, consent, session signature, protected payload, logout',async()=>{
const old=process.env.NVI_ACCESS_KEY; delete process.env.NVI_ACCESS_KEY;
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');if(u.pathname==='/api/access')return access(req,res);if(['/study','/api/study'].includes(u.pathname))return study(req,res);if(u.pathname==='/'){res.setHeader('Content-Type','text/html');return fs.createReadStream('public/index.html').pipe(res);}res.statusCode=404;res.end();});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}`;const req=(url,options={})=>fetch(base+url,{redirect:'manual',...options});const post=(fields,headers={})=>req('/api/access',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded',...headers},body:new URLSearchParams(fields)});
try{
assert.equal((await req('/study')).status,302);assert.equal((await req('/api/study')).status,302);assert.equal((await req('/private/portal.html')).status,404);assert.equal((await req('/api/access')).status,405);assert.match((await req('/')).headers.get('content-type'),/text\/html/);
assert.match((await post({password:KEY,accept:'yes'})).headers.get('location'),/configuration/);
process.env.NVI_ACCESS_KEY=KEY;
assert.equal((await post({password:'incorrect',accept:'yes'})).headers.get('location'),'/?lang=en&error=invalid');
assert.equal((await post({password:KEY})).headers.get('location'),'/?lang=en&error=invalid');
assert.equal((await post({password:KEY,accept:'yes'},{Origin:'https://example.org'})).status,403);
const login=await post({password:KEY,accept:'yes',lang:'tr'});assert.equal(login.status,303);assert.equal(login.headers.get('location'),'/study?lang=tr#nvi');const fullCookie=login.headers.get('set-cookie');assert.match(fullCookie,/HttpOnly; Secure; SameSite=Lax/);const token=fullCookie.split(';')[0];
assert.equal((await req('/study',{headers:{cookie:token+'x'}})).status,302);
const portal=await req('/study',{headers:{cookie:token}});assert.equal(portal.status,200);assert.match(portal.headers.get('cache-control'),/no-store/);const html=await portal.text();assert.equal(html,fs.readFileSync('private/portal.html','utf8'));assert.match(html,/"mode"\s*:\s*"client"/);assert.match(html,/nvi-i18n-data/);assert.match(html,/nvi-private-session/);assert.ok(html.length>8e6);
assert.equal((await req('/api/study',{method:'HEAD',headers:{cookie:token}})).status,200);
const logout=await post({action:'logout',lang:'tr'},{cookie:token});assert.equal(logout.headers.get('location'),'/?lang=tr');assert.match(logout.headers.get('set-cookie'),/Max-Age=0/);
process.env.NVI_ACCESS_KEY=KEY+'-rotated';assert.equal((await req('/study',{headers:{cookie:token}})).status,302);
assert.deepEqual(fs.readdirSync('public').sort(),['index.html','robots.txt']);
}finally{if(old===undefined)delete process.env.NVI_ACCESS_KEY;else process.env.NVI_ACCESS_KEY=old;await new Promise(r=>server.close(r));}
});
