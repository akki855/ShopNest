const cache=new Map();
const waiting=new Map();
const valid=p=>typeof p==='string'&&/^[1-9]\d{5}$/.test(p);
const norm=s=>s.trim().toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]/g,'');
function fail(publicMessage){throw Object.assign(new Error(publicMessage),{publicMessage});}
async function load(pin){
  const res=await fetch('https://api.postalpincode.in/pincode/'+pin,{signal:AbortSignal.timeout(7000),redirect:'error'});
  if(!res.ok)throw Error();
  const data=await res.json();
  const r=Array.isArray(data)?data[0]:data;
  if(r?.Status==='Error'&&/no (records?|data)|not found/i.test(r.Message))return null;
  if(r?.Status!=='Success'||!Array.isArray(r.PostOffice))throw Error();
  const rows=r.PostOffice.filter(x=>x&&String(x.Pincode??x.PINCode??pin)===pin&&typeof x.State==='string'&&x.State.trim());
  if(!rows.length)throw Error();
  const clean=s=>typeof s==='string'&&!/^(NA|N\/A|unknown|null)$/i.test(s.trim())?s.trim():'';
  const places=[...new Set(rows.map(o=>clean(o.Name)).filter(Boolean))].slice(0,60);
  const city=clean(rows[0].City)||clean(rows[0].Block)||clean(rows[0].District);
  return {state:rows[0].State.trim(),city,places};
}
async function lookup(pin){
  if(!valid(pin))fail('Enter six digits starting with 1–9.');
  let entry=cache.get(pin);
  if(!entry||entry.until<Date.now()){
    if(!waiting.has(pin)){
      if(waiting.size>=20)fail('Postal service busy. Please retry.');
      waiting.set(pin,load(pin).then(value=>{
        if(cache.size>=1000)cache.delete(cache.keys().next().value);
        const result={value,until:Date.now()+(value?3600000:60000)};
        cache.set(pin,result);
        return result;
      }).finally(()=>waiting.delete(pin)));
    }
    try{entry=await waiting.get(pin);}catch{fail('Postal lookup unavailable. Please retry shortly.');}
  }
  if(!entry.value)fail('PIN not found. Check all six digits.');
  const list=(process.env.SHOPNEST_PINS||'').trim();
  const allowed=!list||list.split(',').some(p=>p.trim()===pin);
  return {...entry.value,allowed};
}
async function verifyAddress(a){
  const result=await lookup(a.postalCode);
  if(!result.allowed)fail('ShopNest does not deliver to this PIN.');
  if(norm(a.state)!==norm(result.state))fail('Check the state for this PIN. Expected '+result.state+'.');
  return a;
}
function register(router){
  router.get('/pin/:pin',async(req,res)=>{
    try{res.json(await lookup(req.params.pin));}
    catch(e){res.status(/unavailable|busy/.test(e.publicMessage)?503:400).json({message:e.publicMessage||'Please retry.'});}
  });
}
module.exports={register,verifyAddress,lookup};
