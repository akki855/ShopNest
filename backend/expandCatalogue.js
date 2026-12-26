// Run from backend. Preview by default. Does not call seed.js.
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const items = require('./demoProducts.json');
const fixes = [
  ['Wireless Noise-Cancelling Headphones',299.99,2999,'Electronics'],
  ['Minimalist Modern Chair',150,3499,'Home & Furniture'],
  ['Professional DSLR Camera',1199.99,49999,'Electronics'],
  ['Classic White Sneakers',85,2499,'Footwear','Red Running Sneakers']
];

function plan(products) {
  const edits = [], additions = [];
  const names = new Set();
  for(const [name,original,price,category,rename] of fixes){
    const found = products.filter(p=>p.name===name || (rename && p.name===rename));
    if(found.length!==1) throw Error('Expected one original product: '+name);
    const p=found[0];
    if(p.price===price && p.category===category && p.name===(rename||name)) continue;
    if(p.price!==original || p.name!==name) throw Error('Custom price or name detected: '+name);
    const fields={price,category};
    if(rename) Object.assign(fields,{name:rename,description:'Red athletic sneakers with a contrasting white sole for casual wear.'});
    edits.push({id:p._id,fields});
  }
  for(const row of items){
    if(names.has(row.name)||!fs.existsSync(path.join(__dirname,'../frontend/public',row.imageUrl))) throw Error('Check product or image: '+row.name);
    names.add(row.name);
    const id=crypto.createHash('sha256').update('shopnest-demo:'+row.imageUrl).digest('hex').slice(0,24);
    const found=products.filter(p=>String(p._id)===id || p.name.toLowerCase()===row.name.toLowerCase());
    if(found.length>1 || (found.length && String(found[0]._id)!==id)) throw Error('Name conflict: '+row.name);
    if(!found.length) additions.push({...row,_id:id});
  }
  return {edits,additions};
}
module.exports=plan;

async function run(){
  const mongoose=require('mongoose');
  require('dotenv').config({path:path.join(__dirname,'.env')});
  const Product=require('./models/Product');
  const apply=process.argv[2]==='--apply';
  if(!process.env.MONGO_URI) throw Error('Missing MONGO_URI in backend/.env');
  try {
    await mongoose.connect(process.env.MONGO_URI,{autoCreate:false,autoIndex:false});
    console.log('Database:',mongoose.connection.name);
    async function inspect(session){
      const products=await Product.find({}).session(session).lean();
      const {edits,additions}=plan(products);
      console.log('Current:',products.length,'Update:',edits.length,'Add:',additions.length,'Final:',products.length+additions.length);
      for(const e of edits) console.log(String(e.id),e.fields);
      if(!apply) return;
      for(const e of edits){
        const r=await Product.updateOne({_id:e.id},{$set:e.fields},{session,runValidators:true});
        if(r.matchedCount!==1) throw Error('Product changed. Run preview again.');
      }
      if(additions.length) await Product.insertMany(additions,{session,ordered:true});
    }
    if(apply){
      await mongoose.connection.transaction(inspect);
      console.log('Catalogue transaction committed.');
    } else {
      await inspect(null);
      console.log('Preview only. No changes made.');
    }
  } finally {await mongoose.disconnect();}
}
if(require.main===module) run().catch(e=>{
  console.error(e.name==='Error'&&!e.message.includes('://')?e.message:'Import failed: '+e.name);
  process.exitCode=1;
});
