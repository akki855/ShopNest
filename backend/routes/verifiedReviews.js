const mongoose=require('mongoose');
const router=require('express').Router();
const {protect}=require('../middleware/authMiddleware');
const Product=require('../models/Product');
const Order=require('../models/Order');
const schema=new mongoose.Schema({
  _id:String,product:String,owner:String,author:String,stars:Number,comment:String
},{timestamps:true});
schema.index({product:1,updatedAt:-1});
const Review=mongoose.model('ShopNestDeliveredReview',schema);

async function enrich(products){
  const data=await Review.aggregate([
    {$match:{product:{$in:products.map(p=>String(p._id))}}},
    {$group:{_id:'$product',ratings:{$avg:'$stars'},numReviews:{$sum:1}}}
  ]);
  const byId=new Map(data.map(row=>[row._id,row]));
  return products.map(p=>{
    const stats=byId.get(String(p._id));
    return {...p.toObject(),ratings:stats?.ratings||0,numReviews:stats?.numReviews||0};
  });
}
router.param('product',(req,res,next,id)=>{
  if(!/^[a-f0-9]{24}$/.test(id))return res.status(400).json({message:'Invalid product.'});
  res.set('Cache-Control','no-store');
  next();
});
async function eligible(owner,product){
  return !!await Order.exists({userId:owner,status:'Delivered','items.productId':product});
}
function shape(row){
  const {author,stars,comment,updatedAt}=row;
  return {author,stars,comment,updatedAt};
}
router.get('/:product',async(req,res)=>{
  const product=req.params.product;
  const rows=await Review.find({product}).sort({updatedAt:-1}).limit(20).lean();
  res.json(rows.map(shape));
});
router.get('/:product/mine',protect,async(req,res)=>{
  const owner=String(req.user._id),product=req.params.product;
  const mine=await Review.findById(product+':'+owner).lean();
  res.json({allowed:await eligible(owner,product),mine:mine?shape(mine):null});
});
router.put('/:product',protect,async(req,res)=>{
  const owner=String(req.user._id),product=req.params.product;
  const {stars,comment}=req.body||{};
  if(!Number.isInteger(stars)||stars<1||stars>5||typeof comment!=='string'||!comment.trim()||comment.length>600)
    return res.status(400).json({message:'Choose 1–5 stars and enter a review of up to 600 characters.'});
  if(!await eligible(owner,product))return res.status(403).json({message:'A delivered order for this product is required.'});
  if(!await Product.exists({_id:product}))return res.status(404).json({message:'Product unavailable.'});
  const author=req.user.name.trim().split(/\s+/)[0].split('@')[0].slice(0,30)||'Shopper';
  await Review.updateOne({_id:product+':'+owner},{$set:{owner,product,author,stars,comment:comment.trim()}},{upsert:true});
  res.json({ok:true});
});
router.delete('/:product',protect,async(req,res)=>{
  await Review.deleteOne({_id:req.params.product+':'+String(req.user._id)});
  res.json({ok:true});
});
router.use((err,req,res,next)=>{
  if(res.headersSent)return next(err);
  res.status(503).json({message:'Reviews are temporarily unavailable.'});
});
module.exports={router,enrich};
