import React,{useState} from 'react';
import {money,totals} from './basketMath';
import './basket.css';

export default function BasketSummary({items,code,change}){
  const [input,setInput]=useState('');
  const [error,setError]=useState('');
  const {subtotal,delivery,discount,total}=totals(items,code);
  function apply(e){
    e.preventDefault();
    if(input.trim().toUpperCase()!=='NEST10'){
      setError('Invalid code. Try NEST10.');
      return;
    }
    setError('');
    setInput('');
    change('NEST10');
  }
  return <aside className="bag-summary">
    <h3>Order summary</h3>
    {change&&!code&&<>
      <form onSubmit={apply}>
        <input aria-label="Coupon code" placeholder="Coupon code" value={input} onChange={e=>setInput(e.target.value)}/>
        <button>Apply</button>
      </form>
      {error&&<p role="alert">{error}</p>}
      <p>Use NEST10 for 10% off, up to ₹500.</p>
    </>}
    <div>Items <span>{money(subtotal)}</span></div>
    {code&&<div className="bag-saving"><span>{code} {change&&<button type="button" onClick={()=>change('')}>Remove</button>}</span>−{money(discount)}</div>}
    <div>Delivery <span>{delivery?money(delivery):'Free'}</span></div>
    {delivery>0&&<p>Add {money(999-subtotal)} for free delivery.</p>}
    <div className="bag-total" aria-live="polite">Total <span>{money(total)}</span></div>
    <small>Demo pricing · Free delivery from ₹999 before discounts.</small>
  </aside>;
}
