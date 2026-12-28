import React,{useState,useEffect} from 'react';
import {money} from './basketMath';

const stages=['Confirmed','Processing','Shipped','Delivered'];
export default function DemoHistory({user}){
  const [all,setAll]=useState(false);
  const [orders,setOrders]=useState(null);
  const [error,setError]=useState('');
  const [reload,setReload]=useState(0);
  const [busy,setBusy]=useState(false);
  const [print,setPrint]=useState('');
  const headers={Authorization:'Bearer '+user.token,'Content-Type':'application/json'};
  useEffect(()=>{
    let live=true;
    setError('');setOrders(null);
    fetch('/api/payment/demos'+(all?'/all':''),{headers:{Authorization:'Bearer '+user.token}})
      .then(async r=>{const data=await r.json();if(!r.ok||!Array.isArray(data))throw Error();if(live)setOrders(data);})
      .catch(()=>{if(live)setError('Could not load demo orders.');});
    return ()=>{live=false;};
  },[user.token,all,reload]);
  async function change(action,o){
    setBusy(true);setError('');
    try{
      const r=await fetch('/api/payment/demos/'+action,{method:'POST',headers,body:JSON.stringify({id:o._id,status:o.status})});
      if(!r.ok)throw Error();
      setReload(n=>n+1);
    }catch{setError('Could not update this demo. Refresh to check its status.');}
    finally{setBusy(false);}
  }
  return <section className="sn-demo-history">
    <h3>Demo orders</h3>
    <p>Simulated payments only · No charge or actual shipment</p>
    {user.role==='admin'&&<button type="button" onClick={()=>setAll(!all)}>{all?'My demos':'Manage all demos'}</button>}
    <button type="button" onClick={()=>setReload(n=>n+1)}>Refresh</button>
    {error&&<p role="alert">{error}</p>}
    {!orders&&!error&&<p>Loading…</p>}
    {orders?.length===0&&<p>No demo orders yet.</p>}
    {orders?.map(o=><article key={o._id} style={{padding:'1rem',border:'1px solid #8886',borderRadius:14,margin:'1rem 0',overflowWrap:'anywhere'}}>
      <div className={print===o._id?'sn-demo-print':''}>
        <strong>ShopNest · Demo invoice · DEMO-{o._id}</strong>
        <p>{new Date(o.createdAt).toLocaleString()} · {o.method==='mock'?'Razorpay Demo':'Student Bypass'}</p>
        <p>Simulated payment · No money charged</p>
        <h4>{o.status==='Cancelled'?'Cancelled':o.status+' · Step '+(stages.indexOf(o.status)+1)+' of 4'}</h4>
        {o.items.map(i=><p key={i.productId}>{i.name} × {i.qty} — {money(i.price*i.qty)}</p>)}
        <p>Discount {money(o.discount)} · Delivery {money(o.delivery)}</p>
        <strong>Demo total {money(o.totalAmount)}</strong>
      </div>
      <button type="button" onClick={()=>{setPrint(o._id);setTimeout(()=>{window.print();setPrint('');},100);}}>Print / Save PDF</button>
      {!all&&['Confirmed','Processing'].includes(o.status)&&<button type="button" disabled={busy} onClick={()=>change('cancel',o)}>Cancel demo</button>}
      {all&&stages.includes(o.status)&&o.status!=='Delivered'&&<button type="button" disabled={busy} onClick={()=>change('advance',o)}>Mark {stages[stages.indexOf(o.status)+1]}</button>}
    </article>)}
    <style>{`
      .sn-profile section button[type=button] {cursor:pointer}
      .sn-demo-history button {background:#ff77151a;color:inherit;border:1px solid #f97316;border-radius:10px;padding:8px 12px;margin:8px 6px 4px 0}
      @media print {
        body:has(.sn-demo-print) * {visibility:hidden}
        body .sn-demo-print, body .sn-demo-print * {visibility:visible!important;color:black!important}
        .sn-demo-print {position:fixed;inset:0;background:white;padding:20px}
      }`}</style>
  </section>;
}
