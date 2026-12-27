import React,{useEffect,useState,useRef} from 'react';
import './pinCheck.css';

function date(days){
  return new Date(Date.now()+days*86400000).toLocaleDateString('en-IN',{day:'numeric',month:'short',timeZone:'Asia/Kolkata'});
}
export default function PinCheck({address,setAddress}){
  const [local,setLocal]=useState('');
  const pin=address?address.postalCode:local;
  const [result,setResult]=useState(null);
  const [retry,setRetry]=useState(0);
  const auto=useRef(null);
  const valid=/^[1-9]\d{5}$/.test(pin);
  const info=result?.pin===pin?result:null;
  useEffect(()=>{
    setResult(null);
    if(!valid)return;
    const controller=new AbortController();
    let live=true;
    const timer=setTimeout(async()=>{
      try{
        const res=await fetch('/api/payment/pin/'+pin,{signal:controller.signal});
        const data=await res.json();
        if(!live)return;
        if(!res.ok||!data.state){
          setResult({pin,error:data.message||'Lookup unavailable. Please retry.'});
          return;
        }
        setResult({...data,pin});
        if(setAddress)setAddress(a=>{
          if(a.postalCode!==pin)return a;
          return {...a,state:data.state,city:a.city||data.city};
        });
        auto.current=data.city;
      }catch{if(live)setResult({pin,error:'Could not reach ShopNest. Please retry.'});}
    },400);
    return ()=>{live=false;clearTimeout(timer);controller.abort();};
  },[pin,valid,retry,setAddress]);
  function change(e){
    const value=e.target.value.replace(/\D/g,'').slice(0,6);
    if(value===pin)return;
    if(address)setAddress({...address,postalCode:value,state:'',city:address.city===auto.current?'':address.city});
    else setLocal(value);
  }
  return <div className="sn-pin">
    <label>{address?'PIN code':'Check delivery by PIN'}
      <input aria-label="PIN code" inputMode="numeric" autoComplete={address?'postal-code':'off'} value={pin} onChange={change}
        placeholder="Enter 6 digits" required={!!address} pattern="[1-9][0-9]{5}" />
    </label>
    <div role="status">
      {!pin?'':!valid?'Enter six digits starting with 1–9.':!info?'Checking PIN…':info.error?
        <>{info.error} <button type="button" onClick={()=>setRetry(n=>n+1)}>Retry</button></>:
        <><strong>{[info.city,info.state].filter(Boolean).join(', ')}</strong>
          <div>{info.allowed?'Demo delivery estimate · '+date(3)+' – '+date(6):'Delivery unavailable for this PIN.'}</div>
          {address&&<small>Check your city. Postal records may suggest a block or district.</small>}
          {address&&info.places.length>0&&<label>Use a post office as your locality (optional)
            <select value="" onChange={e=>{if(e.target.value)setAddress({...address,city:e.target.value});}}>
              <option value="">Choose a locality</option>
              {info.places.map(p=><option key={p}>{p}</option>)}
            </select></label>}
        </>}
    </div>
  </div>;
}
