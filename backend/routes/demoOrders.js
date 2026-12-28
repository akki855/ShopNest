// Mounted after protect. No writes to Order, Product or payment intents.
module.exports = function install({router,mongoose,key,quote,route,shipping,check,Product}) {
  const {admin}=require('../middleware/adminMiddleware');
  const Demo=mongoose.model('ShopNestDemoOrder',new mongoose.Schema({
    owner:{type:String,index:true},method:String,items:Array,totalAmount:Number,
    subtotal:Number,discount:Number,delivery:Number,status:{type:String,default:'Confirmed'}
  },{timestamps:true}));
  router.post('/demo',route(async(owner,b)=>{
    check(['mock','student'].includes(b.kind),'Choose a demo method.');
    const id=key('demo:'+owner+':'+b.kind,b.token);
    let order=await Demo.findOne({_id:id,owner}).lean();
    if(!order){
      shipping(b.address);
      const q=await quote(b);
      const products=await Product.find({_id:{$in:q.items.map(i=>i.productId)}}).select('name title').lean();
      const items=q.items.map(i=>{
        const p=products.find(v=>String(v._id)===i.productId);
        return {...i,name:p?.name||p?.title||i.productId};
      });
      try {
        order=await Demo.create({_id:id,owner,method:b.kind,items,totalAmount:q.totalAmount,
          subtotal:q.subtotal,discount:q.discount,delivery:q.delivery});
      } catch(e){
        if(e.code!==11000)throw e;
        order=await Demo.findOne({_id:id,owner}).lean();
        if(!order)throw e;
      }
    }
    check(order.status!=='Cancelled','This demo was cancelled. Start checkout again.');
    return {receipt:{id:'DEMO-'+id,method:order.method==='mock'?'Razorpay Demo':'Student Bypass',total:order.totalAmount,simulated:true}};
  }));
  const list=filter=>Demo.find(filter).sort({createdAt:-1}).select('-owner').lean();
  router.get('/demos',route(owner=>list({owner})));
  router.get('/demos/all',admin,route(()=>list({})));
  async function update(filter,status){
    const order=await Demo.findOneAndUpdate(filter,{$set:{status}},{new:true});
    check(order,'Order unavailable or status changed. Refresh and try again.');
    return {status};
  }
  router.post('/demos/cancel',route((owner,b)=>{
    check(typeof b.id==='string'&&/^[a-f0-9]{24}$/.test(b.id),'Invalid order.');
    return update({_id:b.id,owner,status:{$in:['Confirmed','Processing']}},'Cancelled');
  }));
  router.post('/demos/advance',admin,route((owner,b)=>{
    check(typeof b.id==='string'&&/^[a-f0-9]{24}$/.test(b.id),'Invalid order.');
    const stages=['Confirmed','Processing','Shipped','Delivered'];
    const index=stages.indexOf(b.status);
    check(index>=0&&index<3,'Invalid stage.');
    return update({_id:b.id,status:b.status},stages[index+1]);
  }));
};
