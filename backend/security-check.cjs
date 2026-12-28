'use strict';
const assert = require('node:assert/strict');
const express = require('express');
const sec = require('./middleware/security');
const admin = require('./middleware/adminMiddleware').admin;
const app = express();
const site = 'https://shopnest-akki.onrender.com';
sec.configure(app, express, {NODE_ENV:'production', FRONTEND_URL:site, RENDER:'true'});
app.get('/api/demo', (q,r)=>r.json({ip:q.ip}));
app.get('/api/admin',(q,r,next)=>{q.user={role:'user'};next();},admin,(q,r)=>r.sendStatus(200));
app.post('/api/auth/login',(q,r)=>r.sendStatus(q.body.ok ? 200 : 401));
app.post('/api/auth/register',(q,r)=>r.sendStatus(201));
app.post('/api/auth/account/password',(q,r)=>r.sendStatus(400));
sec.fallback(app);
app.use(sec.errors);
const server=app.listen(0,'127.0.0.1',async()=>{
  try {
    const get=(route,origin=site,body)=>fetch('http://127.0.0.1:'+server.address().port+'/api/'+route,{
      headers:{Origin:origin,'Content-Type':'application/json','X-Forwarded-For':'192.0.2.3, 192.0.2.9'},
      method: body ? 'POST':'GET',body
    });
    const r=await get('demo');
    assert.equal(r.headers.get('access-control-allow-origin'),site);
    assert.equal(r.headers.get('x-powered-by'),null);
    assert.equal(r.headers.get('x-content-type-options'),'nosniff');
    assert.match(r.headers.get('content-security-policy'),/frame-ancestors 'none'/);
    assert.equal((await r.json()).ip,'192.0.2.9');
    assert.equal((await get('demo','http://localhost:3000')).headers.get('access-control-allow-origin'),null);
    assert.equal((await get('admin')).status,403);
    assert.equal((await get('missing')).status,404);
    assert.equal((await get('auth/login',site,'{')).status,400);
    for(let i=0;i<12;i++) assert.equal((await get('auth/login',site,'{"ok":true}')).status,200);
    for(const [route,n,status] of [['login',10,401],['register',10,201],['account/password',15,400]]){
      for(let i=0;i<=n;i++){
        const result=await get('auth/'+route,site,'{"email":"test@example.invalid"}');
        assert.equal(result.status,i===n ? 429 : status,route+' '+i);
        await result.text();
      }
    }
    console.log('PASS local middleware checks with simulated routes. No database or external services used.');
  } finally { server.close(); }
});
