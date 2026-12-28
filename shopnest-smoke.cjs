const base=new URL(process.argv[2]||'http://localhost:5000');
(async()=>{
 for(const path of ['/','/shop','/api/products']){
 const r=await fetch(new URL(path,base),{signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error(path+' returned HTTP '+r.status);
 if(path.startsWith('/api')){
 const items=await r.json();
 if(!Array.isArray(items))throw Error('Expected a product list');
 console.log('PASS',path,items.length,'products');
 }else{
 const html=await r.text();
 if(!html.includes('id="root"')||!html.includes('/assets/'))throw Error(path+' missing production frontend');
 console.log('PASS',path);
 }
 }
})().catch(e=>{console.error('FAIL',e.message);process.exitCode=1});
