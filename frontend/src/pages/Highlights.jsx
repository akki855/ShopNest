import React, {useEffect, useState} from 'react';
import {Link} from 'react-router-dom';
import './highlights.css';

const collections = [
  ['Electronics','Sound on.','Headphones','gold'],
  ['Footwear','Find your stride.','Red Running','red'],
  ['Home & Furniture','Room to relax.','Chair','sand'],
  ['Smartphones','Stay connected.','iPhone','blue']
];
const categoryUrl = name => '/shop?category=' + encodeURIComponent(name);
const rupees = new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2,minimumFractionDigits:0});

function Slider({slides}) {
  const [index,setIndex] = useState(0);
  const [paused,setPaused] = useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [hover,setHover] = useState(false);
  const count = slides.length;
  useEffect(()=>{
    if (paused || hover || count<2) return;
    const timer=setInterval(()=>setIndex(i=>(i+1)%count),6000);
    return ()=>clearInterval(timer);
  },[paused,hover,count]);
  if (!count) return null;
  const {product:p,title,tone}=slides[index%count];
  function move(n){setPaused(true);setIndex((n+count)%count);}
  return <section aria-label="Featured products" aria-roledescription="carousel"
    className={'sn-show '+tone} onMouseEnter={()=>setHover(true)} onMouseLeave={()=>setHover(false)}
    onFocus={e=>{if(e.target.matches(':focus-visible'))setPaused(true);}}>
    <div className="sn-copy">
      <small>SHOPNEST &nbsp; / &nbsp; {p.category}</small>
      <h1>{title}</h1>
      <p>{p.name} · {rupees.format(p.price)}</p>
      <Link to={'/product/'+p._id}>View product →</Link>
      <Link to={categoryUrl(p.category)}>Shop category</Link>
    </div>
    <img key={p._id} src={p.imageUrl} alt={p.name}/>
    {count>1&&<div className="sn-switch">
      <button onClick={()=>move(index-1)} aria-label="Previous product">←</button>
      <span>{index%count+1} / {count}</span>
      <button onClick={()=>move(index+1)} aria-label="Next product">→</button>
      <button onClick={()=>setPaused(v=>!v)}>{paused?'Play':'Pause'}</button>
    </div>}
  </section>;
}

export default function Highlights({products,grid}){
  const stock=products.filter(p=>p.stock>0 && p.imageUrl);
  const slides=collections.map(([category,title,match,tone])=>{
    const options=stock.filter(p=>p.category===category);
    return {title,tone,product:options.find(p=>p.name.includes(match))||options[0]};
  }).filter(s=>s.product);
  const categories=[...new Set(products.map(p=>p.category).filter(Boolean))];
  const picks=slides.map(s=>s.product);
  const budget=stock.filter(p=>p.price<1000 && !picks.includes(p)).sort((a,b)=>a.price-b.price).slice(0,4);
  const selected=picks.length?picks:stock.slice(0,4);
  return <>
    <Slider slides={slides}/>
    <div className="sn-row"><h2>Shop by category</h2><Link to="/shop">View all {products.length} products →</Link></div>
    <div className="sn-depts">{categories.map(c=>{
      const group=products.filter(p=>p.category===c);
      const item=group.find(p=>p.imageUrl?.startsWith('/shopnest-demo/'))||group[0];
      return <Link key={c} to={categoryUrl(c)}>
        <img loading="lazy" src={item.imageUrl} alt=""/>
        <span>{c}<small>{group.length} {group.length===1?'product':'products'}</small></span>
      </Link>;
    })}</div>
    {!!selected.length&&<><h2>Featured picks</h2>{grid(selected)}</>}
    {!!budget.length&&<><h2>Under ₹1,000</h2>{grid(budget)}</>}
    {!selected.length&&<p>No products are available right now. <Link to="/shop">Browse the shop →</Link></p>}
  </>;
}
