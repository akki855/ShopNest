const pinService=require('./pinLookup');
// SHOPNEST CHECKOUT V1
const router=require('express').Router();
const {protect}=require('../middleware/authMiddleware');
const mongoose=require('mongoose');
const crypto=require('crypto');
const Razorpay=require('razorpay');
const Product=require('../models/Product');
const Order=require('../models/Order');
const {notify:notifyOrder}=require('../utils/orderMail');
const {check,shipping,lines,price}=require('./pricing');

const Intent=mongoose.model('ShopNestIntent',new mongoose.Schema({
  owner:String, gateway:String, quote:Object, address:Object
},{timestamps:true}));
const Address=mongoose.model('ShopNestAddress',new mongoose.Schema({
  owner:String,address:Object
}));
const enabled=()=>/^rzp_test_[a-zA-Z0-9]+$/.test(process.env.RAZORPAY_KEY_ID||'') &&
  !process.env.RAZORPAY_KEY_ID.includes('dummy') && !!process.env.RAZORPAY_KEY_SECRET;
function gateway(){
  check(enabled(),'Razorpay test keys unavailable. Choose COD.');
  return new Razorpay({key_id:process.env.RAZORPAY_KEY_ID,key_secret:process.env.RAZORPAY_KEY_SECRET});
}
function route(fn){
  return async (req,res)=>{
    try {
      check(req.user?._id,'Sign in again.');
      res.set('Cache-Control','no-store');
      const result=await fn(String(req.user._id),req.body||{},req);
      res.json(result);
    } catch(e){
      if(!e.publicMessage)console.error('Checkout error',e.name,e.statusCode||'');
      res.status(e.publicMessage?409:503).json({message:e.publicMessage||'Unable to confirm. Check order history before retrying.'});
    }
  };
}
function key(owner,token){
  check(typeof token==='string'&&/^[a-f0-9-]{36}$/.test(token),'Invalid checkout reference.');
  return crypto.createHash('sha256').update(owner+':'+token).digest('hex').slice(0,24);
}
async function quote(body){
  const items=lines(body.items);
  const products=await Product.find({_id:{$in:items.map(i=>i.productId)}}).lean();
  const q=price(items,products,body.code??'');
  check(Math.round(q.totalAmount*100)===body.expected,'Prices changed. Return to cart and refresh.');
  return q;
}
function receipt(o){
  return {receipt:{id:String(o._id),method:o.paymentMethod,total:o.totalAmount}};
}
async function existing(id,owner){
  return Order.findOne({_id:id,userId:owner}).lean();
}
async function finish(id,owner,address,q,paymentId,email){
  const prior=await existing(id,owner);
  if(prior)return receipt(prior);
  const order={...q,_id:id,userId:owner,address,paymentId,
    paymentMethod:paymentId?'Razorpay test':'COD',paymentStatus:paymentId?'Test captured':'Due on delivery'};
  try{
    await mongoose.connection.transaction(async session=>{
      await Order.create([order],{session});
      for(const row of q.items){
        const result=await Product.updateOne({_id:row.productId,stock:{$gte:row.qty},price:row.price},
          {$inc:{stock:-row.qty}},{session});
        check(result.modifiedCount===1,'Stock or price changed. No order saved. If test payment completed, keep its reference.');
      }
    });
  } catch(error){
    const found=await existing(id,owner);
    if(found)return receipt(found);
    throw error;
  }
  void notifyOrder(order,email,Product);
  return receipt(order);
}
pinService.register(router);
router.use(protect);
router.get('/options',route(async owner=>({online:enabled(),addresses:await Address.find({owner}).sort({_id:-1}).select('address').lean()})));
router.post('/address',route(async(owner,b)=>{
  const address=await pinService.verifyAddress(shipping(b.address));
  const id=crypto.createHash('sha256').update(owner+JSON.stringify(address)).digest('hex').slice(0,24);
  await Address.updateOne({_id:id,owner},{$set:{address}},{upsert:true});
  return {address,_id:id};
}));
router.delete('/address/:id',route(async(owner,b,req)=>{
  await Address.deleteOne({_id:req.params.id,owner});
  return {ok:true};
}));
router.post('/cod',route(async(owner,b,req)=>{
  const id=key(owner,b.token);
  const prior=await existing(id,owner);
  if(prior)return receipt(prior);
  check(!await Intent.exists({_id:id}),'Different payment method already started.');
  return finish(id,owner,await pinService.verifyAddress(shipping(b.address)),await quote(b),undefined,req.user.email);
}));
router.post('/order',route(async(owner,b)=>{
  const id=key(owner,b.token);
  const prior=await existing(id,owner);
  if(prior)return receipt(prior);
  const address=await pinService.verifyAddress(shipping(b.address));
  const q=await quote(b);
  const api=gateway();
  let intent=await Intent.findOne({_id:id,owner}).lean();
  if(!intent){
    const created=await api.orders.create({amount:Math.round(q.totalAmount*100),currency:'INR',receipt:id});
    intent=await Intent.create({_id:id,owner,address,quote:q,gateway:created.id});
  }
  check(JSON.stringify(intent.quote)===JSON.stringify(q)&&JSON.stringify(intent.address)===JSON.stringify(address),'Checkout changed. Restart from cart.');
  return {id:intent.gateway,amount:Math.round(q.totalAmount*100),key:process.env.RAZORPAY_KEY_ID};
}));
router.post('/verify',route(async(owner,b,req)=>{
  const id=key(owner,b.token);
  const prior=await existing(id,owner);
  if(prior)return receipt(prior);
  const intent=await Intent.findOne({_id:id,owner}).lean();
  const pid=b.razorpay_payment_id;
  check(intent&&intent.gateway===b.razorpay_order_id&&typeof pid==='string'&&/^pay_[a-zA-Z0-9]+$/.test(pid),'Check payment reference.');
  const api=gateway();
  const expected=crypto.createHmac('sha256',process.env.RAZORPAY_KEY_SECRET).update(intent.gateway+'|'+pid).digest();
  check(typeof b.razorpay_signature==='string'&&/^[a-f0-9]{64}$/.test(b.razorpay_signature)&&
    crypto.timingSafeEqual(expected,Buffer.from(b.razorpay_signature,'hex')),'Payment signature invalid.');
  const p=await api.payments.fetch(pid);
  check(p.id===pid&&p.order_id===intent.gateway&&p.status==='captured'&&p.currency==='INR'&&
    Number(p.amount)===Math.round(intent.quote.totalAmount*100)&&!Number(p.amount_refunded),'Test payment not confirmed. Retry verification.');
  return finish(id,owner,intent.address,intent.quote,pid,req.user.email);
}));
require('./demoOrders')({router,mongoose,key,quote,route,shipping,check,Product});
module.exports=router;

// PREVIOUS VERSION - before PIN checker
// // SHOPNEST CHECKOUT V1
// const router=require('express').Router();
// const {protect}=require('../middleware/authMiddleware');
// const mongoose=require('mongoose');
// const crypto=require('crypto');
// const Razorpay=require('razorpay');
// const Product=require('../models/Product');
// const Order=require('../models/Order');
// const {notify:notifyOrder}=require('../utils/orderMail');
// const {check,shipping,lines,price}=require('./pricing');
// 
// const Intent=mongoose.model('ShopNestIntent',new mongoose.Schema({
//   owner:String, gateway:String, quote:Object, address:Object
// },{timestamps:true}));
// const Address=mongoose.model('ShopNestAddress',new mongoose.Schema({
//   owner:String,address:Object
// }));
// const enabled=()=>/^rzp_test_[a-zA-Z0-9]+$/.test(process.env.RAZORPAY_KEY_ID||'') &&
//   !process.env.RAZORPAY_KEY_ID.includes('dummy') && !!process.env.RAZORPAY_KEY_SECRET;
// function gateway(){
//   check(enabled(),'Razorpay test keys unavailable. Choose COD.');
//   return new Razorpay({key_id:process.env.RAZORPAY_KEY_ID,key_secret:process.env.RAZORPAY_KEY_SECRET});
// }
// function route(fn){
//   return async (req,res)=>{
//     try {
//       check(req.user?._id,'Sign in again.');
//       res.set('Cache-Control','no-store');
//       const result=await fn(String(req.user._id),req.body||{},req);
//       res.json(result);
//     } catch(e){
//       if(!e.publicMessage)console.error('Checkout error',e.name,e.statusCode||'');
//       res.status(e.publicMessage?409:503).json({message:e.publicMessage||'Unable to confirm. Check order history before retrying.'});
//     }
//   };
// }
// function key(owner,token){
//   check(typeof token==='string'&&/^[a-f0-9-]{36}$/.test(token),'Invalid checkout reference.');
//   return crypto.createHash('sha256').update(owner+':'+token).digest('hex').slice(0,24);
// }
// async function quote(body){
//   const items=lines(body.items);
//   const products=await Product.find({_id:{$in:items.map(i=>i.productId)}}).lean();
//   const q=price(items,products,body.code??'');
//   check(Math.round(q.totalAmount*100)===body.expected,'Prices changed. Return to cart and refresh.');
//   return q;
// }
// function receipt(o){
//   return {receipt:{id:String(o._id),method:o.paymentMethod,total:o.totalAmount}};
// }
// async function existing(id,owner){
//   return Order.findOne({_id:id,userId:owner}).lean();
// }
// async function finish(id,owner,address,q,paymentId,email){
//   const prior=await existing(id,owner);
//   if(prior)return receipt(prior);
//   const order={...q,_id:id,userId:owner,address,paymentId,
//     paymentMethod:paymentId?'Razorpay test':'COD',paymentStatus:paymentId?'Test captured':'Due on delivery'};
//   try{
//     await mongoose.connection.transaction(async session=>{
//       await Order.create([order],{session});
//       for(const row of q.items){
//         const result=await Product.updateOne({_id:row.productId,stock:{$gte:row.qty},price:row.price},
//           {$inc:{stock:-row.qty}},{session});
//         check(result.modifiedCount===1,'Stock or price changed. No order saved. If test payment completed, keep its reference.');
//       }
//     });
//   } catch(error){
//     const found=await existing(id,owner);
//     if(found)return receipt(found);
//     throw error;
//   }
//   void notifyOrder(order,email,Product);
//   return receipt(order);
// }
// router.use(protect);
// router.get('/options',route(async owner=>({online:enabled(),addresses:await Address.find({owner}).sort({_id:-1}).select('address').lean()})));
// router.post('/address',route(async(owner,b)=>{
//   const address=shipping(b.address);
//   const id=crypto.createHash('sha256').update(owner+JSON.stringify(address)).digest('hex').slice(0,24);
//   await Address.updateOne({_id:id,owner},{$set:{address}},{upsert:true});
//   return {address,_id:id};
// }));
// router.delete('/address/:id',route(async(owner,b,req)=>{
//   await Address.deleteOne({_id:req.params.id,owner});
//   return {ok:true};
// }));
// router.post('/cod',route(async(owner,b,req)=>{
//   const id=key(owner,b.token);
//   const prior=await existing(id,owner);
//   if(prior)return receipt(prior);
//   check(!await Intent.exists({_id:id}),'Different payment method already started.');
//   return finish(id,owner,shipping(b.address),await quote(b),undefined,req.user.email);
// }));
// router.post('/order',route(async(owner,b)=>{
//   const id=key(owner,b.token);
//   const prior=await existing(id,owner);
//   if(prior)return receipt(prior);
//   const address=shipping(b.address);
//   const q=await quote(b);
//   const api=gateway();
//   let intent=await Intent.findOne({_id:id,owner}).lean();
//   if(!intent){
//     const created=await api.orders.create({amount:Math.round(q.totalAmount*100),currency:'INR',receipt:id});
//     intent=await Intent.create({_id:id,owner,address,quote:q,gateway:created.id});
//   }
//   check(JSON.stringify(intent.quote)===JSON.stringify(q)&&JSON.stringify(intent.address)===JSON.stringify(address),'Checkout changed. Restart from cart.');
//   return {id:intent.gateway,amount:Math.round(q.totalAmount*100),key:process.env.RAZORPAY_KEY_ID};
// }));
// router.post('/verify',route(async(owner,b,req)=>{
//   const id=key(owner,b.token);
//   const prior=await existing(id,owner);
//   if(prior)return receipt(prior);
//   const intent=await Intent.findOne({_id:id,owner}).lean();
//   const pid=b.razorpay_payment_id;
//   check(intent&&intent.gateway===b.razorpay_order_id&&typeof pid==='string'&&/^pay_[a-zA-Z0-9]+$/.test(pid),'Check payment reference.');
//   const api=gateway();
//   const expected=crypto.createHmac('sha256',process.env.RAZORPAY_KEY_SECRET).update(intent.gateway+'|'+pid).digest();
//   check(typeof b.razorpay_signature==='string'&&/^[a-f0-9]{64}$/.test(b.razorpay_signature)&&
//     crypto.timingSafeEqual(expected,Buffer.from(b.razorpay_signature,'hex')),'Payment signature invalid.');
//   const p=await api.payments.fetch(pid);
//   check(p.id===pid&&p.order_id===intent.gateway&&p.status==='captured'&&p.currency==='INR'&&
//     Number(p.amount)===Math.round(intent.quote.totalAmount*100)&&!Number(p.amount_refunded),'Test payment not confirmed. Retry verification.');
//   return finish(id,owner,intent.address,intent.quote,pid,req.user.email);
// }));
// module.exports=router;
// 
// // PREVIOUS VERSION
// // const express = require('express');
// // const { createOrder, verifyPayment } = require('../controllers/paymentController');
// // 
// // const router = express.Router();
// // 
// // router.post('/order', createOrder);
// // router.post('/verify', verifyPayment);
// // 
// // module.exports = router;
// // 
// // PREVIOUS VERSION - before branded email
// // // SHOPNEST CHECKOUT V1
// // const router=require('express').Router();
// // const {protect}=require('../middleware/authMiddleware');
// // const mongoose=require('mongoose');
// // const crypto=require('crypto');
// // const Razorpay=require('razorpay');
// // const Product=require('../models/Product');
// // const Order=require('../models/Order');
// // const sendEmail=require('../utils/sendEmail');
// // const {check,shipping,lines,price}=require('./pricing');
// // 
// // const Intent=mongoose.model('ShopNestIntent',new mongoose.Schema({
// //   owner:String, gateway:String, quote:Object, address:Object
// // },{timestamps:true}));
// // const Address=mongoose.model('ShopNestAddress',new mongoose.Schema({
// //   owner:String,address:Object
// // }));
// // const enabled=()=>/^rzp_test_[a-zA-Z0-9]+$/.test(process.env.RAZORPAY_KEY_ID||'') &&
// //   !process.env.RAZORPAY_KEY_ID.includes('dummy') && !!process.env.RAZORPAY_KEY_SECRET;
// // function gateway(){
// //   check(enabled(),'Razorpay test keys unavailable. Choose COD.');
// //   return new Razorpay({key_id:process.env.RAZORPAY_KEY_ID,key_secret:process.env.RAZORPAY_KEY_SECRET});
// // }
// // function route(fn){
// //   return async (req,res)=>{
// //     try {
// //       check(req.user?._id,'Sign in again.');
// //       res.set('Cache-Control','no-store');
// //       const result=await fn(String(req.user._id),req.body||{},req);
// //       res.json(result);
// //     } catch(e){
// //       if(!e.publicMessage)console.error('Checkout error',e.name,e.statusCode||'');
// //       res.status(e.publicMessage?409:503).json({message:e.publicMessage||'Unable to confirm. Check order history before retrying.'});
// //     }
// //   };
// // }
// // function key(owner,token){
// //   check(typeof token==='string'&&/^[a-f0-9-]{36}$/.test(token),'Invalid checkout reference.');
// //   return crypto.createHash('sha256').update(owner+':'+token).digest('hex').slice(0,24);
// // }
// // async function quote(body){
// //   const items=lines(body.items);
// //   const products=await Product.find({_id:{$in:items.map(i=>i.productId)}}).lean();
// //   const q=price(items,products,body.code??'');
// //   check(Math.round(q.totalAmount*100)===body.expected,'Prices changed. Return to cart and refresh.');
// //   return q;
// // }
// // function receipt(o){
// //   return {receipt:{id:String(o._id),method:o.paymentMethod,total:o.totalAmount}};
// // }
// // async function existing(id,owner){
// //   return Order.findOne({_id:id,userId:owner}).lean();
// // }
// // async function finish(id,owner,address,q,paymentId,email){
// //   const prior=await existing(id,owner);
// //   if(prior)return receipt(prior);
// //   const order={...q,_id:id,userId:owner,address,paymentId,
// //     paymentMethod:paymentId?'Razorpay test':'COD',paymentStatus:paymentId?'Test captured':'Due on delivery'};
// //   try{
// //     await mongoose.connection.transaction(async session=>{
// //       await Order.create([order],{session});
// //       for(const row of q.items){
// //         const result=await Product.updateOne({_id:row.productId,stock:{$gte:row.qty},price:row.price},
// //           {$inc:{stock:-row.qty}},{session});
// //         check(result.modifiedCount===1,'Stock or price changed. No order saved. If test payment completed, keep its reference.');
// //       }
// //     });
// //   } catch(error){
// //     const found=await existing(id,owner);
// //     if(found)return receipt(found);
// //     throw error;
// //   }
// //   if(process.env.SHOPNEST_EMAIL==='true'&&process.env.GMAIL_USER&&process.env.GMAIL_PASS&&
// //     typeof email==='string'&&/^[^\s,;<>@]+@[^\s,;<>@]+$/.test(email)){
// //     void sendEmail({email,subject:'ShopNest demo order '+id,
// //       message:'<h2>Demo order confirmed</h2><p>Order '+id+'</p><p>'+order.paymentStatus+' · ₹'+order.totalAmount.toFixed(2)+'</p>'})
// //       .catch(()=>console.error('Confirmation email failed'));
// //   }
// //   return receipt(order);
// // }
// // router.use(protect);
// // router.get('/options',route(async owner=>({online:enabled(),addresses:await Address.find({owner}).sort({_id:-1}).select('address').lean()})));
// // router.post('/address',route(async(owner,b)=>{
// //   const address=shipping(b.address);
// //   const id=crypto.createHash('sha256').update(owner+JSON.stringify(address)).digest('hex').slice(0,24);
// //   await Address.updateOne({_id:id,owner},{$set:{address}},{upsert:true});
// //   return {address,_id:id};
// // }));
// // router.delete('/address/:id',route(async(owner,b,req)=>{
// //   await Address.deleteOne({_id:req.params.id,owner});
// //   return {ok:true};
// // }));
// // router.post('/cod',route(async(owner,b,req)=>{
// //   const id=key(owner,b.token);
// //   const prior=await existing(id,owner);
// //   if(prior)return receipt(prior);
// //   check(!await Intent.exists({_id:id}),'Different payment method already started.');
// //   return finish(id,owner,shipping(b.address),await quote(b),undefined,req.user.email);
// // }));
// // router.post('/order',route(async(owner,b)=>{
// //   const id=key(owner,b.token);
// //   const prior=await existing(id,owner);
// //   if(prior)return receipt(prior);
// //   const address=shipping(b.address);
// //   const q=await quote(b);
// //   const api=gateway();
// //   let intent=await Intent.findOne({_id:id,owner}).lean();
// //   if(!intent){
// //     const created=await api.orders.create({amount:Math.round(q.totalAmount*100),currency:'INR',receipt:id});
// //     intent=await Intent.create({_id:id,owner,address,quote:q,gateway:created.id});
// //   }
// //   check(JSON.stringify(intent.quote)===JSON.stringify(q)&&JSON.stringify(intent.address)===JSON.stringify(address),'Checkout changed. Restart from cart.');
// //   return {id:intent.gateway,amount:Math.round(q.totalAmount*100),key:process.env.RAZORPAY_KEY_ID};
// // }));
// // router.post('/verify',route(async(owner,b,req)=>{
// //   const id=key(owner,b.token);
// //   const prior=await existing(id,owner);
// //   if(prior)return receipt(prior);
// //   const intent=await Intent.findOne({_id:id,owner}).lean();
// //   const pid=b.razorpay_payment_id;
// //   check(intent&&intent.gateway===b.razorpay_order_id&&typeof pid==='string'&&/^pay_[a-zA-Z0-9]+$/.test(pid),'Check payment reference.');
// //   const api=gateway();
// //   const expected=crypto.createHmac('sha256',process.env.RAZORPAY_KEY_SECRET).update(intent.gateway+'|'+pid).digest();
// //   check(typeof b.razorpay_signature==='string'&&/^[a-f0-9]{64}$/.test(b.razorpay_signature)&&
// //     crypto.timingSafeEqual(expected,Buffer.from(b.razorpay_signature,'hex')),'Payment signature invalid.');
// //   const p=await api.payments.fetch(pid);
// //   check(p.id===pid&&p.order_id===intent.gateway&&p.status==='captured'&&p.currency==='INR'&&
// //     Number(p.amount)===Math.round(intent.quote.totalAmount*100)&&!Number(p.amount_refunded),'Test payment not confirmed. Retry verification.');
// //   return finish(id,owner,intent.address,intent.quote,pid,req.user.email);
// // }));
// // module.exports=router;
// // 
// // // PREVIOUS VERSION
// // // const express = require('express');
// // // const { createOrder, verifyPayment } = require('../controllers/paymentController');
// // // 
// // // const router = express.Router();
// // // 
// // // router.post('/order', createOrder);
// // // router.post('/verify', verifyPayment);
// // // 
// // // module.exports = router;
// // // 
