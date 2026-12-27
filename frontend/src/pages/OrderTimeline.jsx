import React,{useState} from 'react';
import {createPortal} from 'react-dom';
import './orderTimeline.css';

const fmt=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'});
const date=d=>d?new Date(d).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'}):'';
function Invoice({o}){
  const a=o.address||{};
  return <div className="ot-paper">
    <strong>ShopNest · Demo invoice</strong>
    <p>#{o._id} · {date(o.createdAt)}</p>
    <p>{o.status} · {o.paymentMethod||'Payment method unavailable'}</p>
    <p>{[a.fullName,a.street,a.city,a.state,a.postalCode,a.country].filter(Boolean).join(', ')}</p>
    <table><thead><tr><th>Item</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead>
    <tbody>{o.items.map((i,n)=><tr key={n}><td>{i.name}</td><td>{i.qty}</td><td>{fmt.format(i.price)}</td><td>{fmt.format(i.qty*i.price)}</td></tr>)}</tbody></table>
    {o.subtotal!=null&&<p>Subtotal {fmt.format(o.subtotal)} · Delivery {fmt.format(o.delivery||0)}</p>}
    {!!o.discount&&<p>{o.coupon} discount −{fmt.format(o.discount)}</p>}
    <strong>Order value {fmt.format(o.totalAmount)}</strong>
    <p>For demonstration only. No tax invoice or proof of payment.</p>
  </div>;
}
export default function OrderTimeline({order:o,token,reload}){
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [print,setPrint]=useState(false);
  const cancelled=o.status==='Cancelled';
  const canCancel=o.status==='Pending'&&o.paymentMethod==='COD'&&o.paymentStatus==='Due on delivery';
  const steps=cancelled?[['Confirmed',o.createdAt],['Cancelled',o.cancelledAt]]:
    [['Confirmed',o.createdAt],['Shipped',o.shippedAt],['Delivered',o.deliveredAt]];
  const index=cancelled?1:['Pending','Shipped','Delivered'].indexOf(o.status);
  async function cancel(){
    if(!window.confirm('Cancel order #'+o._id.slice(-8)+' and restore its items to stock?'))return;
    setBusy(true);setError('');
    try{
      const r=await fetch('/api/orders/'+o._id+'/cancel',{method:'PUT',headers:{Authorization:'Bearer '+token}});
      const data=await r.json();
      if(!r.ok)throw Error(data.message||'Refresh to check your order.');
      reload();
    }catch(e){setError(e.message);setBusy(false);}
  }
  return <div className="ot-card">
    <div className="ot-head"><strong>Order #{o._id.slice(-8).toUpperCase()}</strong><b>{fmt.format(o.totalAmount)}</b></div>
    <p>{o.paymentMethod||'Earlier order'} · {o.status}</p>
    <ol>{steps.map(([label,time],i)=><li key={label} className={i<=index?'ot-done':''}>
      {i<=index?'✓ ':''}{label}<span>{date(time)}</span>
    </li>)}</ol>
    <details><summary>Items and pricing</summary><Invoice o={o}/></details>
    {!cancelled&&<button onClick={()=>{
      setPrint(true);
      window.addEventListener('afterprint',()=>setPrint(false),{once:true});
      setTimeout(()=>window.print(),150);
    }}>Print / Save PDF</button>}
    {print&&createPortal(<div className="ot-print"><Invoice o={o}/></div>,document.body)}
    {canCancel&&<button disabled={busy} onClick={cancel}>{busy?'Cancelling…':'Cancel order'}</button>}
    {error&&<p role="alert">{error}</p>}
  </div>;
}
