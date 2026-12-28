import React,{useEffect,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {money} from './basketMath';
import './studentDemo.css';

const sample=['4111111111111111','1230','123'];
const display=(s,i)=>i===0?s.replace(/(.{4})(?=.)/g,'$1 '):i===1?s.replace(/^(..)(.+)/,'$1/$2'):s;

export function StudentDemo({amount,onClose,onFinish}){
  const ref=useRef(null);
  const [fields,setFields]=useState(['','','']);
  const [error,setError]=useState('');
  useEffect(()=>{
    const d=ref.current;
    d.showModal();
    return ()=>d.close();
  },[]);
  function change(i,v){
    const digits=v.replace(/[^0-9]/g,'');
    if(!sample[i].startsWith(digits)){
      setError('Only the sample digits shown here are accepted.');
      return;
    }
    setError('');
    setFields(fields.map((s,k)=>k===i?digits:s));
  }
  function submit(e){
    e.preventDefault();
    if(fields.some((s,i)=>s!==sample[i]))return setError('Complete all three fields or choose Fill dummy card.');
    onFinish();
  }
  return <dialog className="sn-sim" ref={ref} onCancel={onClose} aria-labelledby="demo-title">
    <div className="sn-sim-top"><span>SHOPNEST / SIMULATION</span>
      <button type="button" aria-label="Close" onClick={onClose}>×</button></div>
    <h2 id="demo-title">Razorpay card demo</h2>
    <strong className="sn-sim-total">{money(amount)}</strong>
    <p>Use only the dummy values below. Never enter real card details.</p>
    <button type="button" className="sn-fill" onClick={()=>{setFields(sample);setError('');}}>Fill dummy card</button>
    <form className="sn-sample" onSubmit={submit} autoComplete="off">
      {['Dummy card number','Expiry (MM/YY)','CVV'].map((label,i)=>
        <label key={label}>{label}
          <input type="text" autoComplete="off" inputMode="numeric" placeholder={display(sample[i],i)}
            value={display(fields[i],i)} onChange={e=>change(i,e.target.value)}/>
        </label>)}
      {error&&<p role="alert">{error}</p>}
      <button type="submit" className="sn-sim-primary">Simulate payment · {money(amount)}</button>
      <button type="button" onClick={()=>setError('Payment failed (simulation). Retry or cancel.')}>Simulate failure</button>
      <button type="button" onClick={onClose}>Cancel</button>
    </form>
  </dialog>;
}
export function DemoReceipt({demo}){
  return <main className="sn-store bag-empty">
    <div className="sn-sim-label">SHOPNEST / DEMO ONLY</div>
    <h1>Checkout simulation complete</h1>
    <p>{demo.method==='student'?'Student Bypass':'Razorpay demo'} · {money(demo.total)}</p>
    <p>Demo reference · {demo.id}</p>
    <p>No payment was made. No order was placed. Your cart and stock are unchanged.</p>
    <Link className="sn-action" to="/cart">Return to cart</Link>
    <Link to="/shop">Continue shopping →</Link>
  </main>;
}
