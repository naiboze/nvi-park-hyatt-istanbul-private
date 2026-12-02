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
  // Reject cross-origin form submissions when the browser supplies an Origin.
  const origin=req.headers.origin;
  if(origin){try{
    const oh=new URL(origin).host;
    const allowed=[req.headers.host,req.headers['x-forwarded-host']].filter(Boolean);
    if(!allowed.includes(oh)){res.statusCode=403;return res.end('Forbidden');}
  }catch{res.statusCode=403;return res.end('Forbidden');}}
  let f;try{f=await fields(req);}catch{return a.redirect(res,'/?error=invalid');}
  const lang=f.lang==='tr'?'tr':'en';
  if(f.action==='logout'){res.setHeader('Set-Cookie',a.cookie('',0));return a.redirect(res,`/?lang=${lang}`);}
  if(!a.key())return a.redirect(res,`/?lang=${lang}&error=configuration`);
  if(f.accept!=='yes'||!a.accepts(f.password))return a.redirect(res,`/?lang=${lang}&error=invalid`);
  res.setHeader('Set-Cookie',a.cookie(a.session()));
  return a.redirect(res,`/study?lang=${lang}#nvi`);
};
