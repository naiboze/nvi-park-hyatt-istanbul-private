'use strict';
const { createHash, createHmac, randomBytes, timingSafeEqual } = require('node:crypto');
const COOKIE = '__Host-nvi_istanbul_session';
const TTL = 12 * 60 * 60;
const key = () => { const s = process.env.NVI_ACCESS_KEY; return typeof s === 'string' && s.length >= 16 ? s : null; };
const hash = (s) => createHash('sha256').update(s).digest();
const sign = (message, secret) => createHmac('sha256', secret).update('nvi-istanbul-session-v1\0' + message).digest('base64url');
function equal(a,b) { return timingSafeEqual(hash(a),hash(b)); }
function accepts(candidate) { const secret=key(); return !!secret && typeof candidate==='string' && candidate.length<=512 && equal(candidate,secret); }
function session() { const secret=key(); if(!secret) throw Error('Missing access key'); const msg=`${Math.floor(Date.now()/1000)+TTL}.${randomBytes(24).toString('base64url')}`; return `${msg}.${sign(msg,secret)}`; }
function valid(req) {
  const secret=key(); if(!secret) return false;
  const token=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);
  if(!token || !/^\d{10,12}\.[A-Za-z0-9_-]{32}\.[A-Za-z0-9_-]{43}$/.test(token)) return false;
  const [exp,nonce,sig]=token.split('.'); const now=Math.floor(Date.now()/1000);
  if(Number(exp)<=now || Number(exp)>now+TTL) return false;
  return equal(sig,sign(`${exp}.${nonce}`,secret));
}
function cookie(value, seconds=TTL) { return `${COOKIE}=${value}; Path=/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Lax`; }
function headers(res) {
  res.setHeader('Cache-Control','private, no-store, max-age=0');
  res.setHeader('CDN-Cache-Control','no-store');
  res.setHeader('Vercel-CDN-Cache-Control','no-store');
  res.setHeader('X-Robots-Tag','noindex, nofollow, noarchive');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Referrer-Policy','no-referrer');
}
function redirect(res,where,status=303) { res.statusCode=status; res.setHeader('Location',where); res.end(); }
module.exports={key,accepts,session,valid,cookie,headers,redirect};
