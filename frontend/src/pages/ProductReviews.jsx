import React,{useState,useEffect} from 'react';
import {Link} from 'react-router-dom';
import './verified.css';

export default function ProductReviews({id,token}){
  const url='/api/products/reviews/'+id;
  const [rows,setRows]=useState(null);
  const [account,setAccount]=useState(null);
  const [stars,rate]=useState(0);
  const [comment,write]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    let live=true;
    async function load(){
      try{
        const res=await fetch(url);
        if(!res.ok)throw Error();
        const data=await res.json();
        if(!Array.isArray(data))throw Error();
        if(live)setRows(data);
        if(!token)return;
        const r=await fetch(url+'/mine',{headers:{Authorization:'Bearer '+token}});
        if(!r.ok)throw Error();
        const a=await r.json();
        if(live){setAccount(a);rate(a.mine?.stars||0);write(a.mine?.comment||'');}
      }catch{if(live)setError('Could not load reviews. Refresh or sign in again.');}
    }
    load();return ()=>{live=false;};
  },[url,token]);
  async function save(method){
    if(method==='DELETE'&&!window.confirm('Delete your review?'))return;
    setBusy(true);setError('');
    try{
      const r=await fetch(url,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
        body:method==='PUT'?JSON.stringify({stars,comment}):undefined});
      if(!r.ok)throw Error((await r.json()).message);
      window.location.hash='reviews';
      window.location.reload();
    }catch(e){setError(e.message||'Please try again.');setBusy(false);}
  }
  return <section id="reviews" className="sn-reviews">
    <h2>Customer reviews</h2>
    {!token?<Link to="/login">Sign in to review a delivered purchase →</Link>:
      account?.allowed?<form onSubmit={e=>{e.preventDefault();save('PUT');}}>
        <h3>{account.mine?'Edit your review':'Rate your purchase'}</h3>
        <div>{[1,2,3,4,5].map(n=><button key={n} className="review-star" aria-label={n+' stars'} type="button" aria-pressed={n===stars} onClick={()=>rate(n)}>{n<=stars?'★':'☆'}</button>)}</div>
        <textarea required maxLength={600} aria-label="Your review" value={comment} onChange={e=>write(e.target.value)} placeholder="What did you like or dislike?"/>
        <p>Your first name and review will be public. Leave out personal details.</p>
        <button disabled={!stars||!comment.trim()||busy} className="sn-action">{account.mine?'Update review':'Post review'}</button>
        {account.mine&&<button type="button" disabled={busy} onClick={()=>save('DELETE')}>Delete review</button>}
      </form>:account&&<p>You can review this item once your order is delivered.</p>}
    {error&&<p role="alert">{error}</p>}
    {rows?.length===0&&<p>No verified reviews yet.</p>}
    {rows?.length===20&&<p>Showing the latest 20 reviews.</p>}
    {rows?.map((row,n)=><article key={n}>
      <strong>{row.author}</strong> · Verified purchase · {new Date(row.updatedAt).toLocaleDateString('en-IN')}
      <div aria-label={row.stars+' out of 5'}>{'★'.repeat(row.stars)}{'☆'.repeat(5-row.stars)}</div>
      <p>{row.comment}</p>
    </article>)}
  </section>;
}
