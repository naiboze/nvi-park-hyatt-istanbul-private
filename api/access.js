'use strict';
const a = require('../lib/auth');
async function fields(req) {
  if(req.body && typeof req.body==='object' && !Buffer.isBuffer(req.body)) return req.body;
  let body=req.body;
  if(body===undefined) { const chunks=[]; let size=0; for await(const part of req){ size+=part.length; if(size>4096)throw Error('Too large'); chunks.push(part); } body=Buffer.concat(chunks).toString('utf8'); }
  if(Buffer.isBuffer(body)) body=body.toString('utf8');
  if(typeof body!=='string' || body.length>4096)throw Error('Bad body');
  return Object.fromEntries(new URLSearchParams(body));
}
module.exports=async function access(req,res){
  a.headers(res);
  if(req.method!=='POST'){res.setHeader('Allow','POST');res.statusCode=405;return res.end('Method not allowed');}
  // CSRF guard. The access page uses Referrer-Policy: no-referrer, which makes
  // browsers send `Origin: null` on the form POST; that and a missing/unparseable
  // Origin are legitimate same-site submissions (the session cookie is SameSite=Lax).
  // We only reject a real Origin whose registrable domain differs from the request host.
  const origin=req.headers.origin;
  if(origin && origin!=='null'){
    const reg=(h)=>{h=(h||'').split(':')[0].toLowerCase();const p=h.split('.');return p.slice(-2).join('.');};
    let oh='';try{oh=new URL(origin).host;}catch{oh='';}
    if(oh){
      const hosts=[req.headers.host,req.headers['x-forwarded-host']].filter(Boolean);
      const ok=!hosts.length||hosts.some(h=>h===oh||reg(h)===reg(oh));
      if(!ok){
        res.statusCode=403;
        return res.end('Forbidden [v3] origin='+oh+' | host='+(req.headers.host||'-')+' | xfh='+(req.headers['x-forwarded-host']||'-'));
      }
    }
  }
  let f;try{f=await fields(req);}catch{return a.redirect(res,'/?error=invalid');}
  const lang=f.lang==='tr'?'tr':'en';
  if(f.action==='logout'){res.setHeader('Set-Cookie',a.cookie('',0));return a.redirect(res,`/?lang=${lang}`);}
  if(!a.key())return a.redirect(res,`/?lang=${lang}&error=configuration`);
  if(f.accept!=='yes'||!a.accepts(f.password))return a.redirect(res,`/?lang=${lang}&error=invalid`);
  res.setHeader('Set-Cookie',a.cookie(a.session()));
  return a.redirect(res,`/study?lang=${lang}#nvi`);
};
