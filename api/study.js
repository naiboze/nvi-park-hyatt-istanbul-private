'use strict';
const { createReadStream }=require('node:fs');
const { access }=require('node:fs/promises');
const { pipeline }=require('node:stream/promises');
const path=require('node:path');
const a=require('../lib/auth');
module.exports=async function study(req,res){
  a.headers(res);
  if(req.method!=='GET'&&req.method!=='HEAD'){res.setHeader('Allow','GET, HEAD');res.statusCode=405;return res.end('Method not allowed');}
  if(!a.valid(req))return a.redirect(res,'/',302);
  const file=path.join(process.cwd(),'private','portal.html');
  try { await access(file); } catch { res.statusCode=503;return res.end('The study is temporarily unavailable.'); }
  res.statusCode=200;res.setHeader('Content-Type','text/html; charset=utf-8');
  if(req.method==='HEAD')return res.end();
  // Stream the original self-contained portal. Do not buffer its ~9.6 MB payload.
  try { await pipeline(createReadStream(file,{highWaterMark:64*1024}),res); } catch(err){ if(!res.headersSent){res.statusCode=500;res.end('The study is temporarily unavailable.');}else if(!res.destroyed){res.destroy();} }
};
