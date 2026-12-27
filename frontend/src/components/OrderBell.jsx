import React,{useEffect,useRef,useState} from 'react';
import {Link,useLocation} from 'react-router-dom';
import './orderBell.css';

function read(key){
  try{return JSON.parse(localStorage.getItem(key))||{};}catch{return {};}
}
function updates(orders){
  return orders.filter(o=>o._id&&o.status).map(o=>({
    id:o._id,status:o.status,time:Date.parse(o.updatedAt||o.createdAt)||0
  })).sort((a,b)=>b.time-a.time);
}
export default function OrderBell({user,closeMenus}){
  const key='shopnest:seen:'+(user._id||user.id||user.email);
  const [seen,setSeen]=useState(()=>read(key));
  const [rows,setRows]=useState(null);
  const [error,setError]=useState(false);
  const [open,setOpen]=useState(false);
  const [refresh,setRefresh]=useState(0);
  const box=useRef(null);
  const trigger=useRef(null);
  const location=useLocation();
  const token=user.token;
  useEffect(()=>{setOpen(false);},[location.key]);
  useEffect(()=>{
    function sync(e){if(e.key===key)setSeen(read(key));}
    window.addEventListener('storage',sync);
    return ()=>window.removeEventListener('storage',sync);
  },[key]);
  useEffect(()=>{
    if(!open)return;
    function outside(e){if(!box.current?.contains(e.target))setOpen(false);}
    function escape(e){if(e.key==='Escape'){setOpen(false);trigger.current?.focus();}}
    document.addEventListener('pointerdown',outside);
    document.addEventListener('keydown',escape);
    return ()=>{
      document.removeEventListener('pointerdown',outside);
      document.removeEventListener('keydown',escape);
    };
  },[open]);
  const confirmation=location.pathname==='/ordersuccess';
  useEffect(()=>{
    if(!token)return;
    let live=true,request;
    async function load(){
      if(document.hidden||request)return;
      request=new AbortController();
      const timer=setTimeout(()=>request?.abort(),12000);
      try{
        const response=await fetch('/api/orders/myorders',{
          headers:{Authorization:'Bearer '+token},signal:request.signal,cache:'no-store'
        });
        if(!live)return;
        if(response.status===401||response.status===403)setRows(null);
        if(!response.ok)throw new Error();
        const orders=await response.json();
        if(!Array.isArray(orders))throw new Error();
        if(live){setRows(updates(orders));setError(false);}
      }catch{if(live)setError(true);}
      finally{clearTimeout(timer);request=null;}
    }
    load();
    const interval=setInterval(load,60000);
    document.addEventListener('visibilitychange',load);
    return ()=>{
      live=false;request?.abort();clearInterval(interval);
      document.removeEventListener('visibilitychange',load);
    };
  },[token,refresh,confirmation]);
  const unread=(rows||[]).filter(o=>seen[o.id]!==o.status).length;
  function mark(list){
    const next={...seen,...read(key)};
    for(const row of list)next[row.id]=row.status;
    setSeen(next);
    try{localStorage.setItem(key,JSON.stringify(next));}catch{/* Current tab only. */}
  }
  return <div ref={box} className="ob-box">
    <button className="ob-trigger" ref={trigger} aria-expanded={open}
      aria-label={'Order notifications, '+unread+' unread'} title="Order notifications"
      onClick={()=>{if(!open){closeMenus();setRefresh(n=>n+1);}setOpen(!open);}}>
      <svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 9a6 6 0 0 0-12 0c0 5-2 6-3 8h18c-1-2-3-3-3-8M10 20a2.3 2.3 0 0 0 4 0M12 2v1"/>
      </svg>
      {unread>0&&<span>{unread>99?'99+':unread}</span>}
    </button>
    {open&&<section className="ob-panel" aria-label="Order updates">
      <div className="ob-top"><strong>My order updates</strong>
        {unread>0&&<button onClick={()=>mark(rows)}>Mark all read</button>}
      </div>
      {error&&<p role="alert">Couldn’t refresh orders. <button onClick={()=>setRefresh(n=>n+1)}>Retry</button></p>}
      {!rows&&!error&&<p role="status">Checking orders…</p>}
      {rows?.length===0&&!error&&<p>Your updates will appear here after your first order.</p>}
      {rows?.map(o=><Link key={o.id} to="/profile" className="ob-row" onClick={()=>{mark([o]);setOpen(false);}}>
        <span>{o.status==='Pending'?'Order confirmed':'Order '+o.status.toLowerCase()}
          {seen[o.id]!==o.status&&<em>New</em>}</span>
        <small>#{o.id.slice(-8).toUpperCase()} {o.time>0&&' · '+new Date(o.time).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})}</small>
      </Link>)}
      <Link className="ob-history" to="/profile" onClick={()=>setOpen(false)}>View order history →</Link>
    </section>}
  </div>;
}
