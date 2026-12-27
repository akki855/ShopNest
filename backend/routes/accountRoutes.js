const router=require('express').Router();
const bcrypt=require('bcryptjs');
const User=require('../models/User');

router.use((req,res,next)=>{res.set('Cache-Control','no-store');next();});
router.get('/',async(req,res)=>{
  const row=await User.findById(req.user._id).select('name +avatarPixels');
  if(!row)return res.sendStatus(401);
  res.json({name:row.name,photo:row.avatarPixels||''});
});
router.patch('/',async(req,res)=>{
  const {name,photo}=req.body||{};
  if(typeof name!=='string'||!name.trim()||name.length>60||/[<>\x00-\x1f]/.test(name))
    return res.status(400).json({message:'Use a name of 1 to 60 characters without angle brackets.'});
  const fields={name:name.trim()};
  if(photo!==undefined){
    if(typeof photo!=='string'||(photo!==''&&(photo.length!==65536||/[^A-Za-z0-9+/]/.test(photo))))
      return res.status(400).json({message:'Invalid profile photo. Select the file again.'});
    fields.avatarPixels=photo;
  }
  const row=await User.findByIdAndUpdate(req.user._id,{$set:fields},{new:true,runValidators:true}).select('name +avatarPixels');
  if(!row)return res.sendStatus(401);
  res.json({name:row.name,photo:row.avatarPixels||''});
});
const attempts=new Map();
router.post('/password',async(req,res)=>{
  const {current,password}=req.body||{};
  if(typeof current!=='string'||!current||typeof password!=='string'||password.trim().length<12||Buffer.byteLength(password)>72)
    return res.status(400).json({message:'Enter your current password and a new password of at least 12 characters (maximum 72 UTF-8 bytes).'});
  const id=String(req.user._id);
  const now=Date.now();
  for(const [k,v] of attempts)if(v.until<=now)attempts.delete(k);
  if(!attempts.has(id))attempts.set(id,{count:0,until:now+600000});
  if(++attempts.get(id).count>5)return res.status(429).json({message:'Wait ten minutes before trying again.'});
  const row=await User.findById(id).select('password +sessionVersion');
  if(!row||row.sessionVersion!==req.user.sessionVersion||!await bcrypt.compare(current,row.password))
    return res.status(400).json({message:'Check your current password or sign in again.'});
  if(await bcrypt.compare(password,row.password))
    return res.status(400).json({message:'Choose a different password.'});
  const result=await User.updateOne({_id:id,password:row.password},{
    $set:{password:await bcrypt.hash(password,12)},$inc:{sessionVersion:1},
    $unset:{resetHash:1,resetExpires:1,resetLeft:1,resetGrant:1,grantExpires:1}
  });
  if(!result.modifiedCount)return res.status(409).json({message:'Your account changed. Sign in again.'});
  attempts.delete(id);
  res.json({ok:true});
});
module.exports=router;
