import React,{useEffect,useRef,useState} from 'react';
import {Link,useLocation} from 'react-router-dom';
import {search} from './catalogSearch';
import './shopHelper.css';

const money=n=>Number(n).toLocaleString('en-IN',{style:'currency',currency:'INR'});
const ideas=['Phones under ₹20,000','Shoes under 3k','Cheapest laptop','Compare two phones'];
export default function ShopHelper(){
  const {pathname}=useLocation();
  const [open,setOpen]=useState(false);
  const [text,setText]=useState('');
  const [query,setQuery]=useState('');
  const [items,setItems]=useState([]);
  const [state,setState]=useState('');
  const [selected,select]=useState([]);
  const input=useRef(null);
  const trigger=useRef(null);
  useEffect(()=>{setOpen(false);},[pathname]);
  useEffect(()=>{
    if(!open)return;
    const c=new AbortController();
    let live=true;
    setState('Loading catalogue…');
    input.current?.focus();
    const timer=setTimeout(()=>c.abort(),12000);
    fetch('/api/products',{signal:c.signal,cache:'no-store'}).then(async r=>{
      if(!r.ok)throw Error();
      const data=await r.json();
      if(!Array.isArray(data))throw Error();
      if(live){setItems(data);setState('');}
    }).catch(()=>{if(live)setState('Could not load products. Close and reopen to retry.');}).finally(()=>clearTimeout(timer));
    return ()=>{live=false;c.abort();clearTimeout(timer);};
  },[open]);
  function ask(value){
    const s=value.trim();
    if(!s)return;
    setQuery(s);setText('');select([]);
  }
  function close(){setOpen(false);trigger.current?.focus();}
  if(!['/','/shop'].includes(pathname)&&!pathname.startsWith('/product/'))return null;
  const match=query.match(/^compare\s+(.+?)\s+(?:vs\.?|and|with)\s+(.+)$/i);
  const results=match?[...new Set(match.slice(1).map(t=>search(items,t)[0]).filter(Boolean))]:search(items,query.replace(/^compare two /i,''));
  const pair=match?results:selected.map(id=>items.find(p=>p._id===id&&p.stock>0)).filter(Boolean);
  return <aside className="sh-help" onKeyDown={e=>{if(e.key==='Escape')close();}}>
    {open&&<section aria-label="Shopping assistant">
      <header><strong>ShopNest assistant</strong><button onClick={close} aria-label="Close assistant">×</button></header>
      <div className="sh-scroll" key={query}>
        <p>Find in-stock items by name, category or budget. Select two to compare.</p>
        <div className="sh-ideas">{ideas.map(q=><button key={q} onClick={()=>ask(q)}>{q}</button>)}</div>
        {state?<p role="status">{state}</p>:query&&<>
          <p className="sh-question">{query}</p>
          {pair.length===2&&<div className="sh-compare">
            {pair.map(p=><Link onClick={close} to={'/product/'+p._id} key={p._id}><strong>{p.name}</strong><br/>{money(p.price)}<br/>{p.stock} in stock<br/>{p.numReviews?'★ '+p.ratings.toFixed(1):'No reviews'}<p>{p.description}</p></Link>)}
            <b>Price difference · {money(Math.abs(pair[0].price-pair[1].price))}</b>
          </div>}
          {match&&pair.length<2?<p>Enter two different product names, for example “Compare Oppo A57 vs Realme C35”.</p>:!match&&<>
            <p role="status">{results.length?results.length+' matches · showing '+Math.min(results.length,8):'No match. Try a shorter product name or a higher budget.'}</p>
            {results.slice(0,8).map(p=><article key={p._id}>
              <Link to={'/product/'+p._id} onClick={close}><img src={p.imageUrl} alt=""/><span>{p.name}<br/><b>{money(p.price)}</b></span></Link>
              <button aria-pressed={selected.includes(p._id)} onClick={()=>select(selected.includes(p._id)?selected.filter(x=>x!==p._id):[...selected.slice(-1),p._id])}>{selected.includes(p._id)?'✓ Picked':'Compare'}</button>
            </article>)}
          </>}
        </>}
      </div>
      <form onSubmit={e=>{e.preventDefault();ask(text);}}>
        <input ref={input} aria-label="Find a product" placeholder="Try headphones under 5k" maxLength={120} value={text} onChange={e=>setText(e.target.value)}/>
        <button>Find</button>
      </form>
    </section>}
    <button className="sh-toggle" ref={trigger} aria-expanded={open} onClick={()=>setOpen(!open)}>{open?'Close':'✦ Ask ShopNest'}</button>
  </aside>;
}
