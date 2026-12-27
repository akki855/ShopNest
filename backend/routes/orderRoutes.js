// SHOPNEST TRACK V1
const router = require('express').Router();
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const {protect} = require('../middleware/authMiddleware');
const {admin} = require('../middleware/adminMiddleware');
const {getOrders} = require('../controllers/orderController');

router.use(protect,(req,res,next)=>{
  if(!req.user?._id)return res.status(401).json({message:'Please sign in.'});
  res.set('Cache-Control','no-store');
  next();
});
router.get('/',admin,getOrders);
router.post('/',(req,res)=>res.status(410).json({message:'Use checkout to place orders.'}));
router.get('/myorders',async(req,res)=>{
  try {
    const rows=await Order.find({userId:req.user._id}).sort({createdAt:-1}).lean();
    const ids=rows.flatMap(o=>o.items.map(i=>i.productId));
    const products=await Product.find({_id:{$in:ids}}).select('name').lean();
    const names=new Map(products.map(p=>[String(p._id),p.name]));
    for(const row of rows)for(const i of row.items)i.name=names.get(String(i.productId))||'Item '+String(i.productId).slice(-6);
    res.json(rows);
  }catch{res.status(500).json({message:'Order history unavailable.'});}
});
router.param('id',(req,res,next,id)=>{
  if(!/^[a-f0-9]{24}$/i.test(id))return res.status(400).json({message:'Invalid order reference.'});
  next();
});
router.put('/:id/status',admin,async(req,res)=>{
  const status=req.body?.status;
  if(!['Shipped','Delivered'].includes(status))return res.status(400).json({message:'Choose Shipped or Delivered.'});
  const ship=status==='Shipped';
  const fields=ship?{status,shippedAt:new Date()}:{status,deliveredAt:new Date()};
  try{
    const row=await Order.findOneAndUpdate({_id:req.params.id,status:ship?'Pending':'Shipped'},{$set:fields},{new:true,runValidators:true});
    if(!row)return res.status(409).json({message:'Refresh orders. Only Pending to Shipped to Delivered is allowed.'});
    res.json(row);
  }catch{res.status(500).json({message:'Could not update status.'});}
});
router.put('/:id/cancel',async(req,res)=>{
  try{
    const result=await mongoose.connection.transaction(async session=>{
      const row=await Order.findOneAndUpdate({
        _id:req.params.id,userId:req.user._id,status:'Pending',paymentMethod:'COD',paymentStatus:'Due on delivery'
      },{$set:{status:'Cancelled',paymentStatus:'Cancelled',cancelledAt:new Date()}},{new:true,runValidators:true,session});
      if(!row)return null;
      if(!row.items.length)throw Error('Invalid order');
      for(const item of row.items){
        if(!Number.isSafeInteger(item.qty)||item.qty<1)throw Error('Invalid quantity');
        const r=await Product.updateOne({_id:item.productId},{$inc:{stock:item.qty}},{session});
        if(r.matchedCount!==1)throw Error('Missing item');
      }
      return row;
    });
    if(!result)return res.status(409).json({message:'Only your pending COD orders can be cancelled. Refresh order history.'});
    res.json({id:result._id,status:result.status});
  }catch{res.status(503).json({message:'Cancellation could not be confirmed. Refresh your orders to check.'});}
});
module.exports=router;

// PREVIOUS VERSION
// // SHOPNEST CHECKOUT V1
// const express = require('express');
// const {  getMyOrders, getOrders, updateOrderStatus } = require('../controllers/orderController');
// const { protect } = require('../middleware/authMiddleware');
// const { admin } = require('../middleware/adminMiddleware');
// 
// const router = express.Router();
// 
// router.route('/').post(protect, (req,res)=>res.status(410).json({message:'Use checkout to place orders.'})).get(protect, admin, getOrders);
// router.route('/myorders').get(protect, getMyOrders);
// router.route('/:id/status').put(protect, admin, updateOrderStatus);
// 
// module.exports = router;
// 
// // PREVIOUS VERSION
// // const express = require('express');
// // const { addOrderItems, getMyOrders, getOrders, updateOrderStatus } = require('../controllers/orderController');
// // const { protect } = require('../middleware/authMiddleware');
// // const { admin } = require('../middleware/adminMiddleware');
// // 
// // const router = express.Router();
// // 
// // router.route('/').post(protect, addOrderItems).get(protect, admin, getOrders);
// // router.route('/myorders').get(protect, getMyOrders);
// // router.route('/:id/status').put(protect, admin, updateOrderStatus);
// // 
// // module.exports = router;
// // 