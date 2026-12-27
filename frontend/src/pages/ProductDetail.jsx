import PinCheck from './PinCheck';
// SHOPNEST REVIEWS V1
import ProductReviews from './ProductReviews';
import React,{useState,useEffect,useContext} from 'react';
import {Link,useParams} from 'react-router-dom';
import {useSelector,useDispatch} from 'react-redux';
import {AuthContext} from '../context/AuthContext';
import {addToCart} from '../redux/cartSlice';
import ProductCard from '../components/ProductCard';
import '../styles/product.css';
import './itemView.css';

const money=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'});
function read(key){
  try {
    const ids=JSON.parse(localStorage.getItem(key));
    return Array.isArray(ids)?ids:[];
  } catch {return [];}
}

export default function ProductDetail(){
  const {id}=useParams();
  const {user}=useContext(AuthContext);
  const owner=user?(user._id||user.id||user.email):'guest';
  return <Item key={id+':'+owner} id={id} owner={owner}/>;
}

function Item({id,owner}){
  const {user}=useContext(AuthContext);
  const savedKey='sn-saved:'+owner;
  const recentKey='sn-history:'+owner;
  const [saved,setSaved]=useState(()=>read(savedKey));
  // const [recent,setRecent]=useState(()=>read(recentKey).filter(x=>x!==id));
  const [recent]=useState(()=>read(recentKey).filter(x=>x!==id));
  const [catalog,setCatalog]=useState([]);
  const [p,setProduct]=useState(null);
  const [error,setError]=useState('');
  const [attempt,retry]=useState(0);
  const [zoom,setZoom]=useState(false);
  const [qty,setQty]=useState(1);
  const [notice,setNotice]=useState('');
  const dispatch=useDispatch();
  const item=useSelector(s=>s.cart.cartItems.find(row=>row.productId===id));
  const inCart=Number(item?.qty??item?.quantity??0);

  useEffect(()=>{
    if(window.location.hash!=='#reviews')window.scrollTo(0,0);
    const controller=new AbortController();
    const options={signal:controller.signal};
    let live=true;
    const timer=setTimeout(()=>controller.abort(),15000);
    setError('');
    async function load(){
      try{
        const response=await fetch('/api/products/'+encodeURIComponent(id),options);
        if(response.status===404){if(live)setError('This product is unavailable.');return;}
        if(!response.ok)throw new Error();
        const data=await response.json();
        if(data?._id!==id) throw new Error();
        if(!live)return;
        setProduct(data);
        if(window.location.hash==='#reviews')setTimeout(()=>document.getElementById('reviews')?.scrollIntoView(),100);
        const history=[id,...read(recentKey).filter(x=>x!==id)].slice(0,9);
        try {localStorage.setItem(recentKey,JSON.stringify(history));} catch {}
      } catch {
        if(live)setError('Could not load this product. Please try again.');
      }
    }
    async function recommendations(){
      try{
        const response=await fetch('/api/products',options);
        if(!response.ok)return;
        const data=await response.json();
        if(live && Array.isArray(data))setCatalog(data);
      } catch { /* The detail view stays available without suggestions. */ }
    }
    Promise.all([load(),recommendations()]).finally(()=>clearTimeout(timer));
    return ()=>{live=false;clearTimeout(timer);controller.abort();};
  },[id,recentKey,attempt]);

  function toggle(key){
    const next=saved.includes(key)?saved.filter(x=>x!==key):[...saved,key];
    try{localStorage.setItem(savedKey,JSON.stringify(next));setSaved(next);}
    catch{setNotice('Browser storage unavailable. Wishlist could not be saved.');}
  }
  function grid(title,rows){
    if(!rows.length)return null;
    return <section><h2>{title}</h2><div className="sn-grid">
      {rows.map(row=><ProductCard key={row._id} product={row} saved={saved.includes(row._id)} toggle={toggle}/>)}
    </div></section>;
  }
  if(error)return <div className="sn-store" role="alert">{error} <button className="sn-action" onClick={()=>retry(attempt+1)}>Retry</button> <Link to="/shop">Back to shop</Link></div>;
  if(!p)return <div className="sn-store" role="status">Loading product…</div>;

  const remaining=Math.max(0,p.stock-inCart);
  const amount=Math.min(qty,remaining);
  function add(){
    if(amount<1)return;
    const total=inCart+amount;
    dispatch(addToCart({...p,productId:id,image:p.imageUrl,qty:total,quantity:total}));
    setNotice('Added '+amount+' to your cart.');
    setQty(1);
  }
  const related=catalog.filter(row=>row._id!==id && row.category===p.category && row.stock>0)
    .sort((a,b)=>Math.abs(a.price-p.price)-Math.abs(b.price-p.price)).slice(0,4);
  const viewed=recent.map(key=>catalog.find(row=>row._id===key)).filter(Boolean).slice(0,4);
  return <main className="sn-store sn-item">
    <nav aria-label="Breadcrumb"><Link to="/">Home</Link> / <Link to="/shop">Shop</Link> / <Link to={'/shop?category='+encodeURIComponent(p.category)}>{p.category}</Link></nav>
    <div className="iv-layout">
      <button className="iv-photo" aria-label="Zoom product image" aria-pressed={zoom}
        onClick={()=>setZoom(!zoom)} onKeyDown={e=>{if(e.key==='Escape')setZoom(false);}}
        onPointerMove={e=>{
          if(!zoom)return;
          const el=e.currentTarget;
          const box=el.getBoundingClientRect();
          el.style.setProperty('--x',100*(e.clientX-box.left)/box.width+'%');
          el.style.setProperty('--y',100*(e.clientY-box.top)/box.height+'%');
        }}>
        <img src={p.imageUrl} alt={p.name}/><span>{zoom?'− Zoom out':'+ Zoom in'}</span>
      </button>
      <section className="iv-info">
        <small>{p.category}</small>
        <h1>{p.name}</h1>
        <p>{p.numReviews?'★ '+Number(p.ratings).toFixed(1)+' · '+p.numReviews+' verified reviews':'No ratings yet'}</p>
        <strong>{money.format(p.price)}</strong>
        <p>{p.description}</p>
        <b>{p.stock>0?p.stock+' in stock':'Out of stock'}{inCart>0?' · '+inCart+' in cart':''}</b>
        <PinCheck key={id}/>
        <div className="iv-actions">
          <div>
            <button aria-label="Decrease quantity" disabled={amount<=1} onClick={()=>setQty(amount-1)}>−</button>
            <span>{amount}</span>
            <button aria-label="Increase quantity" disabled={amount>=remaining} onClick={()=>setQty(amount+1)}>+</button>
          </div>
          <button className="sn-action" onClick={add} disabled={!amount}>
            {amount?'Add to cart · '+money.format(amount*p.price):p.stock?'Stock limit reached':'Sold out'}
          </button>
        </div>
        <div className="iv-links">
          <button aria-pressed={saved.includes(id)} onClick={()=>toggle(id)}>{saved.includes(id)?'♥ Saved':'♡ Save to wishlist'}</button>
          <Link to="/cart">View cart →</Link>
        </div>
        <p role="status">{notice}</p>
      </section>
    </div>
    <ProductReviews id={id} token={user?.token}/>
    {grid('More in '+p.category,related)}
    {grid('Recently viewed',viewed)}
  </main>;
}

// PREVIOUS VERSION - before PIN checker
// // SHOPNEST REVIEWS V1
// import ProductReviews from './ProductReviews';
// import React,{useState,useEffect,useContext} from 'react';
// import {Link,useParams} from 'react-router-dom';
// import {useSelector,useDispatch} from 'react-redux';
// import {AuthContext} from '../context/AuthContext';
// import {addToCart} from '../redux/cartSlice';
// import ProductCard from '../components/ProductCard';
// import '../styles/product.css';
// import './itemView.css';
// 
// const money=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'});
// function read(key){
//   try {
//     const ids=JSON.parse(localStorage.getItem(key));
//     return Array.isArray(ids)?ids:[];
//   } catch {return [];}
// }
// 
// export default function ProductDetail(){
//   const {id}=useParams();
//   const {user}=useContext(AuthContext);
//   const owner=user?(user._id||user.id||user.email):'guest';
//   return <Item key={id+':'+owner} id={id} owner={owner}/>;
// }
// 
// function Item({id,owner}){
//   const {user}=useContext(AuthContext);
//   const savedKey='sn-saved:'+owner;
//   const recentKey='sn-history:'+owner;
//   const [saved,setSaved]=useState(()=>read(savedKey));
//   const [recent,setRecent]=useState(()=>read(recentKey).filter(x=>x!==id));
//   const [catalog,setCatalog]=useState([]);
//   const [p,setProduct]=useState(null);
//   const [error,setError]=useState('');
//   const [attempt,retry]=useState(0);
//   const [zoom,setZoom]=useState(false);
//   const [qty,setQty]=useState(1);
//   const [notice,setNotice]=useState('');
//   const dispatch=useDispatch();
//   const item=useSelector(s=>s.cart.cartItems.find(row=>row.productId===id));
//   const inCart=Number(item?.qty??item?.quantity??0);
// 
//   useEffect(()=>{
//     if(window.location.hash!=='#reviews')window.scrollTo(0,0);
//     const controller=new AbortController();
//     const options={signal:controller.signal};
//     let live=true;
//     const timer=setTimeout(()=>controller.abort(),15000);
//     setError('');
//     async function load(){
//       try{
//         const response=await fetch('/api/products/'+encodeURIComponent(id),options);
//         if(response.status===404){if(live)setError('This product is unavailable.');return;}
//         if(!response.ok)throw new Error();
//         const data=await response.json();
//         if(data?._id!==id) throw new Error();
//         if(!live)return;
//         setProduct(data);
//         if(window.location.hash==='#reviews')setTimeout(()=>document.getElementById('reviews')?.scrollIntoView(),100);
//         const history=[id,...read(recentKey).filter(x=>x!==id)].slice(0,9);
//         try {localStorage.setItem(recentKey,JSON.stringify(history));} catch {}
//       } catch {
//         if(live)setError('Could not load this product. Please try again.');
//       }
//     }
//     async function recommendations(){
//       try{
//         const response=await fetch('/api/products',options);
//         if(!response.ok)return;
//         const data=await response.json();
//         if(live && Array.isArray(data))setCatalog(data);
//       } catch { /* The detail view stays available without suggestions. */ }
//     }
//     Promise.all([load(),recommendations()]).finally(()=>clearTimeout(timer));
//     return ()=>{live=false;clearTimeout(timer);controller.abort();};
//   },[id,recentKey,attempt]);
// 
//   function toggle(key){
//     const next=saved.includes(key)?saved.filter(x=>x!==key):[...saved,key];
//     try{localStorage.setItem(savedKey,JSON.stringify(next));setSaved(next);}
//     catch{setNotice('Browser storage unavailable. Wishlist could not be saved.');}
//   }
//   function grid(title,rows){
//     if(!rows.length)return null;
//     return <section><h2>{title}</h2><div className="sn-grid">
//       {rows.map(row=><ProductCard key={row._id} product={row} saved={saved.includes(row._id)} toggle={toggle}/>)}
//     </div></section>;
//   }
//   if(error)return <div className="sn-store" role="alert">{error} <button className="sn-action" onClick={()=>retry(attempt+1)}>Retry</button> <Link to="/shop">Back to shop</Link></div>;
//   if(!p)return <div className="sn-store" role="status">Loading product…</div>;
// 
//   const remaining=Math.max(0,p.stock-inCart);
//   const amount=Math.min(qty,remaining);
//   function add(){
//     if(amount<1)return;
//     const total=inCart+amount;
//     dispatch(addToCart({...p,productId:id,image:p.imageUrl,qty:total,quantity:total}));
//     setNotice('Added '+amount+' to your cart.');
//     setQty(1);
//   }
//   const related=catalog.filter(row=>row._id!==id && row.category===p.category && row.stock>0)
//     .sort((a,b)=>Math.abs(a.price-p.price)-Math.abs(b.price-p.price)).slice(0,4);
//   const viewed=recent.map(key=>catalog.find(row=>row._id===key)).filter(Boolean).slice(0,4);
//   return <main className="sn-store sn-item">
//     <nav aria-label="Breadcrumb"><Link to="/">Home</Link> / <Link to="/shop">Shop</Link> / <Link to={'/shop?category='+encodeURIComponent(p.category)}>{p.category}</Link></nav>
//     <div className="iv-layout">
//       <button className="iv-photo" aria-label="Zoom product image" aria-pressed={zoom}
//         onClick={()=>setZoom(!zoom)} onKeyDown={e=>{if(e.key==='Escape')setZoom(false);}}
//         onPointerMove={e=>{
//           if(!zoom)return;
//           const el=e.currentTarget;
//           const box=el.getBoundingClientRect();
//           el.style.setProperty('--x',100*(e.clientX-box.left)/box.width+'%');
//           el.style.setProperty('--y',100*(e.clientY-box.top)/box.height+'%');
//         }}>
//         <img src={p.imageUrl} alt={p.name}/><span>{zoom?'− Zoom out':'+ Zoom in'}</span>
//       </button>
//       <section className="iv-info">
//         <small>{p.category}</small>
//         <h1>{p.name}</h1>
//         <p>{p.numReviews?'★ '+Number(p.ratings).toFixed(1)+' · '+p.numReviews+' verified reviews':'No ratings yet'}</p>
//         <strong>{money.format(p.price)}</strong>
//         <p>{p.description}</p>
//         <b>{p.stock>0?p.stock+' in stock':'Out of stock'}{inCart>0?' · '+inCart+' in cart':''}</b>
//         <div className="iv-actions">
//           <div>
//             <button aria-label="Decrease quantity" disabled={amount<=1} onClick={()=>setQty(amount-1)}>−</button>
//             <span>{amount}</span>
//             <button aria-label="Increase quantity" disabled={amount>=remaining} onClick={()=>setQty(amount+1)}>+</button>
//           </div>
//           <button className="sn-action" onClick={add} disabled={!amount}>
//             {amount?'Add to cart · '+money.format(amount*p.price):p.stock?'Stock limit reached':'Sold out'}
//           </button>
//         </div>
//         <div className="iv-links">
//           <button aria-pressed={saved.includes(id)} onClick={()=>toggle(id)}>{saved.includes(id)?'♥ Saved':'♡ Save to wishlist'}</button>
//           <Link to="/cart">View cart →</Link>
//         </div>
//         <p role="status">{notice}</p>
//       </section>
//     </div>
//     <ProductReviews id={id} token={user?.token}/>
//     {grid('More in '+p.category,related)}
//     {grid('Recently viewed',viewed)}
//   </main>;
// }
// 
// // PREVIOUS VERSION
// // import React,{useState,useEffect,useContext} from 'react';
// // import {Link,useParams} from 'react-router-dom';
// // import {useSelector,useDispatch} from 'react-redux';
// // import {AuthContext} from '../context/AuthContext';
// // import {addToCart} from '../redux/cartSlice';
// // import ProductCard from '../components/ProductCard';
// // import '../styles/product.css';
// // import './itemView.css';
// // 
// // const money=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'});
// // function read(key){
// //   try {
// //     const ids=JSON.parse(localStorage.getItem(key));
// //     return Array.isArray(ids)?ids:[];
// //   } catch {return [];}
// // }
// // 
// // export default function ProductDetail(){
// //   const {id}=useParams();
// //   const {user}=useContext(AuthContext);
// //   const owner=user?(user._id||user.id||user.email):'guest';
// //   return <Item key={id+':'+owner} id={id} owner={owner}/>;
// // }
// // 
// // function Item({id,owner}){
// //   const savedKey='sn-saved:'+owner;
// //   const recentKey='sn-history:'+owner;
// //   const [saved,setSaved]=useState(()=>read(savedKey));
// //   const [recent,setRecent]=useState(()=>read(recentKey).filter(x=>x!==id));
// //   const [catalog,setCatalog]=useState([]);
// //   const [p,setProduct]=useState(null);
// //   const [error,setError]=useState('');
// //   const [attempt,retry]=useState(0);
// //   const [zoom,setZoom]=useState(false);
// //   const [qty,setQty]=useState(1);
// //   const [notice,setNotice]=useState('');
// //   const dispatch=useDispatch();
// //   const item=useSelector(s=>s.cart.cartItems.find(row=>row.productId===id));
// //   const inCart=Number(item?.qty??item?.quantity??0);
// // 
// //   useEffect(()=>{
// //     window.scrollTo(0,0);
// //     const controller=new AbortController();
// //     const options={signal:controller.signal};
// //     let live=true;
// //     const timer=setTimeout(()=>controller.abort(),15000);
// //     setError('');
// //     async function load(){
// //       try{
// //         const response=await fetch('/api/products/'+encodeURIComponent(id),options);
// //         if(response.status===404){if(live)setError('This product is unavailable.');return;}
// //         if(!response.ok)throw new Error();
// //         const data=await response.json();
// //         if(data?._id!==id) throw new Error();
// //         if(!live)return;
// //         setProduct(data);
// //         const history=[id,...read(recentKey).filter(x=>x!==id)].slice(0,9);
// //         try {localStorage.setItem(recentKey,JSON.stringify(history));} catch {}
// //       } catch {
// //         if(live)setError('Could not load this product. Please try again.');
// //       }
// //     }
// //     async function recommendations(){
// //       try{
// //         const response=await fetch('/api/products',options);
// //         if(!response.ok)return;
// //         const data=await response.json();
// //         if(live && Array.isArray(data))setCatalog(data);
// //       } catch { /* The detail view stays available without suggestions. */ }
// //     }
// //     Promise.all([load(),recommendations()]).finally(()=>clearTimeout(timer));
// //     return ()=>{live=false;clearTimeout(timer);controller.abort();};
// //   },[id,recentKey,attempt]);
// // 
// //   function toggle(key){
// //     const next=saved.includes(key)?saved.filter(x=>x!==key):[...saved,key];
// //     try{localStorage.setItem(savedKey,JSON.stringify(next));setSaved(next);}
// //     catch{setNotice('Browser storage unavailable. Wishlist could not be saved.');}
// //   }
// //   function grid(title,rows){
// //     if(!rows.length)return null;
// //     return <section><h2>{title}</h2><div className="sn-grid">
// //       {rows.map(row=><ProductCard key={row._id} product={row} saved={saved.includes(row._id)} toggle={toggle}/>)}
// //     </div></section>;
// //   }
// //   if(error)return <div className="sn-store" role="alert">{error} <button className="sn-action" onClick={()=>retry(attempt+1)}>Retry</button> <Link to="/shop">Back to shop</Link></div>;
// //   if(!p)return <div className="sn-store" role="status">Loading product…</div>;
// // 
// //   const remaining=Math.max(0,p.stock-inCart);
// //   const amount=Math.min(qty,remaining);
// //   function add(){
// //     if(amount<1)return;
// //     const total=inCart+amount;
// //     dispatch(addToCart({...p,productId:id,image:p.imageUrl,qty:total,quantity:total}));
// //     setNotice('Added '+amount+' to your cart.');
// //     setQty(1);
// //   }
// //   const related=catalog.filter(row=>row._id!==id && row.category===p.category && row.stock>0)
// //     .sort((a,b)=>Math.abs(a.price-p.price)-Math.abs(b.price-p.price)).slice(0,4);
// //   const viewed=recent.map(key=>catalog.find(row=>row._id===key)).filter(Boolean).slice(0,4);
// //   return <main className="sn-store sn-item">
// //     <nav aria-label="Breadcrumb"><Link to="/">Home</Link> / <Link to="/shop">Shop</Link> / <Link to={'/shop?category='+encodeURIComponent(p.category)}>{p.category}</Link></nav>
// //     <div className="iv-layout">
// //       <button className="iv-photo" aria-label="Zoom product image" aria-pressed={zoom}
// //         onClick={()=>setZoom(!zoom)} onKeyDown={e=>{if(e.key==='Escape')setZoom(false);}}
// //         onPointerMove={e=>{
// //           if(!zoom)return;
// //           const el=e.currentTarget;
// //           const box=el.getBoundingClientRect();
// //           el.style.setProperty('--x',100*(e.clientX-box.left)/box.width+'%');
// //           el.style.setProperty('--y',100*(e.clientY-box.top)/box.height+'%');
// //         }}>
// //         <img src={p.imageUrl} alt={p.name}/><span>{zoom?'− Zoom out':'+ Zoom in'}</span>
// //       </button>
// //       <section className="iv-info">
// //         <small>{p.category}</small>
// //         <h1>{p.name}</h1>
// //         <p>{p.numReviews?'★ '+Number(p.ratings).toFixed(1)+' · '+p.numReviews+' demo ratings':'No ratings yet'}</p>
// //         <strong>{money.format(p.price)}</strong>
// //         <p>{p.description}</p>
// //         <b>{p.stock>0?p.stock+' in stock':'Out of stock'}{inCart>0?' · '+inCart+' in cart':''}</b>
// //         <div className="iv-actions">
// //           <div>
// //             <button aria-label="Decrease quantity" disabled={amount<=1} onClick={()=>setQty(amount-1)}>−</button>
// //             <span>{amount}</span>
// //             <button aria-label="Increase quantity" disabled={amount>=remaining} onClick={()=>setQty(amount+1)}>+</button>
// //           </div>
// //           <button className="sn-action" onClick={add} disabled={!amount}>
// //             {amount?'Add to cart · '+money.format(amount*p.price):p.stock?'Stock limit reached':'Sold out'}
// //           </button>
// //         </div>
// //         <div className="iv-links">
// //           <button aria-pressed={saved.includes(id)} onClick={()=>toggle(id)}>{saved.includes(id)?'♥ Saved':'♡ Save to wishlist'}</button>
// //           <Link to="/cart">View cart →</Link>
// //         </div>
// //         <p role="status">{notice}</p>
// //       </section>
// //     </div>
// //     {grid('More in '+p.category,related)}
// //     {grid('Recently viewed',viewed)}
// //   </main>;
// // }
// // 
// // // PREVIOUS VERSION
// // // import React, { useEffect, useState } from 'react';
// // // import { useParams, Link } from 'react-router-dom';
// // // import { useDispatch } from 'react-redux';
// // // import { addToCart } from '../redux/cartSlice';
// // // import '../styles/product.css';
// // // 
// // // const ProductDetail = () => {
// // //   const { id } = useParams();
// // //   const [product, setProduct] = useState(null);
// // //   const [loading, setLoading] = useState(true);
// // //   const dispatch = useDispatch();
// // // 
// // //   useEffect(() => {
// // //     const fetchProduct = async () => {
// // //       try {
// // //         const res = await fetch(`/api/products/${id}`);
// // //         const data = await res.json();
// // //         setProduct(data);
// // //       } catch (error) {
// // //         console.error(error);
// // //       } finally {
// // //         setLoading(false);
// // //       }
// // //     };
// // //     fetchProduct();
// // //   }, [id]);
// // // 
// // //   const handleAddToCart = () => {
// // //     if (product) {
// // //       dispatch(addToCart({
// // //         productId: product._id,
// // //         name: product.name,
// // //         price: product.price,
// // //         imageUrl: product.imageUrl,
// // //         qty: 1
// // //       }));
// // //       alert('Successfully added to your cart!');
// // //     }
// // //   };
// // // 
// // //   if (loading) return <div style={{ textAlign: 'center', margin: '100px', color: 'var(--sn-accent)' }}>Loading Product...</div>;
// // //   if (!product) return <div style={{ textAlign: 'center', margin: '100px', color: 'var(--sn-danger)' }}>Product Not Found</div>;
// // // 
// // //   return (
// // //     <div className="product-detail-wrapper" style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px' }}>
// // //       
// // //       {/* Breadcrumb Navigation */}
// // //       <div style={{ color: 'var(--sn-muted)', marginBottom: '20px', fontSize: '0.95rem' }}>
// // //         <Link to="/" style={{ color: 'var(--sn-accent)' }}>Home</Link> / <Link to="/shop" style={{ color: 'var(--sn-accent)' }}>Shop</Link> / {product.category} / <span style={{ color: 'var(--sn-text)' }}>{product.name}</span>
// // //       </div>
// // // 
// // //       <div className="product-detail">
// // //         {/* Left Side: Image */}
// // //         <div className="detail-image-container">
// // //           <img src={product.imageUrl} alt={product.name} className="detail-image" />
// // //         </div>
// // // 
// // //         {/* Right Side: Information Block */}
// // //         <div className="detail-info">
// // //           
// // //           <h2 style={{ fontSize: 'clamp(26px,4vw,44px)', marginBottom: '10px' }}>{product.name}</h2>
// // // 
// // //           <p className="detail-price" style={{ fontSize: '2.5rem', margin: '15px 0' }}>₹{product.price.toFixed(2)}</p>
// // // 
// // //           {/* Description */}
// // //           <div style={{ marginBottom: '25px' }}>
// // //             <h4 style={{ color: 'var(--sn-text)', marginBottom: '10px' }}>Product Description</h4>
// // //             <p style={{ color: 'var(--sn-muted)', lineHeight: '1.8' }}>{product.description}</p>
// // //           </div>
// // // 
// // //           {/* Cart & Stock Actions */}
// // //           <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
// // //             <button onClick={handleAddToCart} className="btn" style={{ flexGrow: '1', padding: '18px', fontSize: '1.2rem' }}>
// // //               Add to Shopping Cart
// // //             </button>
// // //           </div>
// // //           
// // //           <p style={{ marginTop: '20px', color: product.stock > 0 ? 'var(--sn-good)' : 'var(--sn-danger)', fontWeight: '600' }}>
// // //             {product.stock > 0 ? `● In Stock (${product.stock} units available)` : `● Temporarily Out of Stock`}
// // //           </p>
// // // 
// // //         </div>
// // //       </div>
// // //     </div>
// // //   );
// // // };
// // // 
// // // export default ProductDetail;
// // // 
// // // 
// // // // PREVIOUS VERSION
// // // // import React, { useEffect, useState } from 'react';
// // // // import { useParams, Link } from 'react-router-dom';
// // // // import { useDispatch } from 'react-redux';
// // // // import { addToCart } from '../redux/cartSlice';
// // // // import '../styles/product.css';
// // // // 
// // // // const ProductDetail = () => {
// // // //   const { id } = useParams();
// // // //   const [product, setProduct] = useState(null);
// // // //   const [loading, setLoading] = useState(true);
// // // //   const dispatch = useDispatch();
// // // // 
// // // //   useEffect(() => {
// // // //     const fetchProduct = async () => {
// // // //       try {
// // // //         const res = await fetch(`/api/products/${id}`);
// // // //         const data = await res.json();
// // // //         setProduct(data);
// // // //       } catch (error) {
// // // //         console.error(error);
// // // //       } finally {
// // // //         setLoading(false);
// // // //       }
// // // //     };
// // // //     fetchProduct();
// // // //   }, [id]);
// // // // 
// // // //   const handleAddToCart = () => {
// // // //     if (product) {
// // // //       dispatch(addToCart({
// // // //         productId: product._id,
// // // //         name: product.name,
// // // //         price: product.price,
// // // //         imageUrl: product.imageUrl,
// // // //         qty: 1
// // // //       }));
// // // //       alert('Successfully added to your cart!');
// // // //     }
// // // //   };
// // // // 
// // // //   if (loading) return <div style={{ textAlign: 'center', margin: '100px', color: '#f97316' }}>Loading Product...</div>;
// // // //   if (!product) return <div style={{ textAlign: 'center', margin: '100px', color: '#ef4444' }}>Product Not Found</div>;
// // // // 
// // // //   return (
// // // //     <div className="product-detail-wrapper" style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px' }}>
// // // //       
// // // //       {/* Breadcrumb Navigation */}
// // // //       <div style={{ color: '#a1a1aa', marginBottom: '20px', fontSize: '0.95rem' }}>
// // // //         <Link to="/" style={{ color: '#f97316' }}>Home</Link> / <Link to="/shop" style={{ color: '#f97316' }}>Shop</Link> / {product.category} / <span style={{ color: '#fff' }}>{product.name}</span>
// // // //       </div>
// // // // 
// // // //       <div className="product-detail">
// // // //         {/* Left Side: Image */}
// // // //         <div className="detail-image-container">
// // // //           <img src={product.imageUrl} alt={product.name} className="detail-image" />
// // // //         </div>
// // // // 
// // // //         {/* Right Side: Information Block */}
// // // //         <div className="detail-info">
// // // //           
// // // //           <h2 style={{ fontSize: '2.8rem', marginBottom: '10px' }}>{product.name}</h2>
// // // // 
// // // //           <p className="detail-price" style={{ fontSize: '2.5rem', margin: '15px 0' }}>₹{product.price.toFixed(2)}</p>
// // // // 
// // // //           {/* Description */}
// // // //           <div style={{ marginBottom: '25px' }}>
// // // //             <h4 style={{ color: '#fff', marginBottom: '10px' }}>Product Description</h4>
// // // //             <p style={{ color: '#a1a1aa', lineHeight: '1.8' }}>{product.description}</p>
// // // //           </div>
// // // // 
// // // //           {/* Cart & Stock Actions */}
// // // //           <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
// // // //             <button onClick={handleAddToCart} className="btn" style={{ flexGrow: '1', padding: '18px', fontSize: '1.2rem' }}>
// // // //               Add to Shopping Cart
// // // //             </button>
// // // //           </div>
// // // //           
// // // //           <p style={{ marginTop: '20px', color: product.stock > 0 ? '#10b981' : '#ef4444', fontWeight: '600' }}>
// // // //             {product.stock > 0 ? `● In Stock (${product.stock} units available)` : `● Temporarily Out of Stock`}
// // // //           </p>
// // // // 
// // // //         </div>
// // // //       </div>
// // // //     </div>
// // // //   );
// // // // };
// // // // 
// // // // export default ProductDetail;
// // // // 
