const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
require('dotenv').config({path:path.join(__dirname,'.env'),quiet:true});
const mongoose=require('mongoose');
const Product=require('./models/Product');
const category=require('./category');
async function main(){
  const apply=process.argv.includes('--apply');
  await mongoose.connect(process.env.MONGO_URI,{serverSelectionTimeoutMS:10000});
  const db=mongoose.connection.name;
  const rows=await Product.collection.find({},{projection:{category:1}}).toArray();
  const changes=[];
  let skipped=0;
  for(const row of rows){
    const next=category(row.category);
    if(!next){skipped++;continue;}
    if(next!==row.category)changes.push({_id:row._id,before:row.category,after:next});
  }
  console.log('Database',db,'Products',rows.length,'Changes',changes.length,'Missing or invalid skipped',skipped);
  const groups=new Map();
  for(const item of changes){
    const label=JSON.stringify(item.before)+' -> '+JSON.stringify(item.after);
    groups.set(label,(groups.get(label)||0)+1);
  }
  for(const [label,count] of groups)console.log(count,label);
  if(!apply){console.log('Preview only. No products changed.');return;}
  if(db!=='shopnest')throw Error('Expected database shopnest. No changes made.');
  if(!changes.length)return;
  const backup=path.join(os.homedir(),'ShopNest-categories-'+Date.now()+'.json');
  fs.writeFileSync(backup,JSON.stringify({db,changes},null,2),{flag:'wx',mode:0o600});
  console.log('Previous category values saved in',backup);
  await mongoose.connection.transaction(async session=>{
    const result=await Product.collection.bulkWrite(changes.map(c=>({updateOne:{
      filter:{_id:c._id,category:c.before},update:{$set:{category:c.after}},collation:{locale:'simple'}
    }})),{session});
    if(result.matchedCount!==changes.length)throw Error('Catalogue changed. Preview again.');
  });
  console.log('Category transaction committed.');
}
if(require.main===module)main().catch(e=>{console.error('Category task failed:',e.name,e.code||'','Check database connectivity and transaction support.');process.exitCode=1;}).finally(()=>mongoose.disconnect());
