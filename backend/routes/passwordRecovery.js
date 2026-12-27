const crypto = require('node:crypto');
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');
const User = require('../models/User');

const minute = 60000;
const invalid = 'Invalid or expired code. Request a new code if needed.';
const buckets = new Map();
const digest = (purpose,email,value) => crypto.createHmac('sha256', process.env.JWT_SECRET)
  .update(JSON.stringify(['shopnest-recovery-v1',purpose,email,value])).digest('hex');

function throttle(ip) {
  const now = Date.now();
  for (const [key,entry] of buckets) if(entry.until<=now) buckets.delete(key);
  if(!buckets.has(ip)) {
    if(buckets.size>=10000)return false;
    buckets.set(ip,{count:0,until:now+15*minute});
  }
  return ++buckets.get(ip).count<=40;
}
function endpoint(fn){
  return async (req,res)=>{
    res.set('Cache-Control','no-store');
    if(!throttle(req.ip))return res.status(429).json({message:'Too many requests. Wait 15 minutes.'});
    const body=req.body||{};
    const email=typeof body.email==='string'?body.email.trim():'';
    if(email.length>254||!/^[-a-zA-Z0-9_.+]+@[a-zA-Z0-9.-]+\.[A-Za-z]{2,}$/.test(email))
      return res.status(400).json({message:'Enter your registered email address.'});
    if(!process.env.JWT_SECRET||!process.env.GMAIL_USER||!process.env.GMAIL_PASS)
      return res.status(503).json({message:'Password recovery is unavailable.'});
    try{await fn(email,body,res);}
    catch{res.status(503).json({message:'Could not complete the request. Please try again.'});}
  };
}

async function mail(email,code){
  const transport=nodemailer.createTransport({service:'gmail',auth:{
    user:process.env.GMAIL_USER,pass:process.env.GMAIL_PASS
  }});
  const subject=code?'Your ShopNest password reset code':'Your ShopNest password changed';
  const note=code?'Use this code within five minutes. Never share it. If you did not request a reset, ignore this email.':
    'Your password was updated and earlier sessions were revoked. If this was unexpected, secure your mailbox and reset your ShopNest password immediately.';
  await transport.sendMail({from:{name:'ShopNest',address:process.env.GMAIL_USER},to:{address:email},
    subject,text:[subject,code,note].filter(Boolean).join('\n'),
    html:'<div style="max-width:500px;margin:auto;border:1px solid #ddd;border-radius:16px;overflow:hidden;font:16px/1.6 Arial;color:#212121;background:#fff">'+
      '<div style="background:#171717;color:white;border-bottom:4px solid #ff812e;padding:20px;font-size:24px"><b>ShopNest<span style="color:orange">.</span></b></div>'+
      '<div style="padding:24px"><h2>'+subject+'</h2>'+
      (code?'<div style="background:#fff1de;text-align:center;font:bold 30px monospace;letter-spacing:5px;padding:18px">'+code+'</div>':'')+
      '<p>'+note+'</p></div></div>'});
}
async function issue(email){
  const now=Date.now();
  const code=String(crypto.randomInt(100000,1000000));
  const hash=digest('otp',email,code);
  const user=await User.findOneAndUpdate({email,
    $or:[{resetAfter:{$exists:false}},{resetAfter:{$lte:new Date(now)}}]
  },{$set:{resetAfter:new Date(now+minute),resetHash:hash,resetExpires:new Date(now+5*minute),resetLeft:5},
     $unset:{resetGrant:1,grantExpires:1}});
  if(user)await mail(user.email,code);
}
router.post('/request',endpoint(async(email,body,res)=>{
  res.status(202).json({message:'If the account exists, check your email for a six-digit code.'});
  void issue(email).catch(()=>console.error('ShopNest reset request failed. Check database and Gmail settings.'));
}));
router.post('/verify',endpoint(async(email,{code},res)=>{
  const fail=()=>res.status(400).json({message:invalid});
  if(typeof code!=='string'||!/^\d{6}$/.test(code))return fail();
  const trial=await User.findOneAndUpdate({email,resetLeft:{$gt:0},resetExpires:{$gt:new Date()}},
    {$inc:{resetLeft:-1}},{new:false}).select('+resetHash');
  if(!trial?.resetHash||!crypto.timingSafeEqual(Buffer.from(trial.resetHash),Buffer.from(digest('otp',email,code))))return fail();
  const ticket=crypto.randomBytes(32).toString('hex');
  const changed=await User.updateOne({_id:trial._id,resetHash:trial.resetHash,resetExpires:{$gt:new Date()}},
    {$set:{resetGrant:digest('grant',email,ticket),grantExpires:new Date(Date.now()+5*minute)},
     $unset:{resetHash:1,resetExpires:1,resetLeft:1}});
  if(!changed.modifiedCount)return fail();
  res.json({ticket});
}));
router.post('/complete',endpoint(async(email,{ticket,password},res)=>{
  const fail=()=>res.status(400).json({message:'Reset session expired. Start again.'});
  if(typeof ticket!=='string'||!/^[0-9a-f]{64}$/.test(ticket))return fail();
  if(typeof password!=='string'||password.trim().length<12||Buffer.byteLength(password)>72)
    return res.status(400).json({message:'Use at least 12 characters and at most 72 UTF-8 bytes.'});
  const query={email,resetGrant:digest('grant',email,ticket),grantExpires:{$gt:new Date()}};
  if(!await User.exists(query))return fail();
  const hash=await bcrypt.hash(password,12);
  query.grantExpires={$gt:new Date()};
  const result=await User.updateOne(query,{$set:{password:hash},$inc:{sessionVersion:1},
    $unset:{resetGrant:1,grantExpires:1,resetHash:1,resetLeft:1,resetExpires:1}});
  if(!result.modifiedCount)return fail();
  res.json({message:'Password updated. Sign in again.'});
  void mail(email).catch(()=>console.error('Password changed but confirmation email failed.'));
}));
module.exports=router;
