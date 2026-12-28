import categoryLabel from '../category';
import Highlights from './Highlights';
// ==========================================
// NEW UPDATED CODE
// ==========================================

import React,{useContext,useEffect,useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import {AuthContext} from '../context/AuthContext';

export default function Shop({home=false}){
  const {user}=useContext(AuthContext);
  const owner=user?(user._id||user.id||user.email):'guest';
  return <Catalog key={owner} home={home} storageKey={'sn-saved:'+owner}/>;
}

function Catalog({home,storageKey}){
  const [params,setParams]=useSearchParams();
  const [products,setProducts]=useState(null);
  const [error,setError]=useState(false);
  const [retry,setRetry]=useState(0);
  const [ids,setIds]=useState(()=>{
    try{
      const list=JSON.parse(localStorage.getItem(storageKey));
      return Array.isArray(list)?list:[];
    }catch{return [];}
  });
  function toggle(id){
    const next=ids.includes(id)?ids.filter(x=>x!==id):[...ids,id];
    localStorage.setItem(storageKey,JSON.stringify(next));
    setIds(next);
  }
  useEffect(()=>{
    const c=new AbortController();
    let live=true;
    const timer=setTimeout(()=>c.abort(),15000);
    fetch('/api/products',{signal:c.signal}).then(r=>{
      if(!r.ok) throw new Error();
      return r.json();
    }).then(data=>{
      if(!Array.isArray(data)) throw new Error();
      if(live)setProducts(data.map(p=>({...p,category:categoryLabel(p.category)})));
    }).catch(()=>{if(live)setError(true);}).finally(()=>clearTimeout(timer));
    return ()=>{live=false;clearTimeout(timer);c.abort();};
  },[retry]);
  if(error)return <div className="sn-store" role="alert">Products could not load. <button className="sn-action" onClick={()=>{setError(false);setRetry(retry+1);}}>Retry</button></div>;
  if(!products)return <div className="sn-store" role="status">Loading products…</div>;
  const saved=params.get('saved')==='1';
  const q=(params.get('q')||'').trim().toLowerCase();
  const cat=categoryLabel(params.get('category'));
  const sort=params.get('sort')||'';
  const categories=[...new Set(products.map(p=>p.category).filter(Boolean))];
  const results=products.filter(p=>(!saved||ids.includes(p._id))&&(!cat||cat===p.category)&&
    (p.name+' '+p.category).toLowerCase().includes(q));
  if(sort==='low')results.sort((a,b)=>a.price-b.price);
  if(sort==='high')results.sort((a,b)=>b.price-a.price);
  if(sort==='rating')results.sort((a,b)=>b.ratings-a.ratings);
  function grid(list){
    return <div className="sn-grid">{list.map(p=><ProductCard key={p._id} product={p} saved={ids.includes(p._id)} toggle={toggle}/>)}</div>;
  }
  function update(key,value){
    const next=new URLSearchParams(params);
    if(value)next.set(key,value);
    else next.delete(key);
    setParams(next);
  }
  if(home) return <main className="sn-store"><Highlights products={products} grid={grid}/></main>;
  return <main className="sn-store">
    <div className="sn-row">
      <h2>{saved?'Wishlist':q?'Results for “'+q+'”':'Shop all'} ({results.length})</h2>
      <select aria-label="Category" value={cat} onChange={e=>update('category',e.target.value)}>
          <option value="">All categories</option>
          {categories.map(c=><option key={c}>{c}</option>)}
        </select>
        <select aria-label="Sort" value={sort} onChange={e=>update('sort',e.target.value)}>
          <option value="">Default order</option><option value="low">Price: low first</option>
          <option value="high">Price: high first</option><option value="rating">Top rated</option>
        </select>
        <Link to="/shop">Reset</Link>
      </div>
    {grid(results)}
    {!results.length&&<p>{saved?'No saved products here. Tap ♡ on a product to save it.':'No matching products.'} <Link to="/shop">Browse shop →</Link></p>}
    </main>;
}

// PREVIOUS VERSION - category management
// import Highlights from './Highlights';
// // ==========================================
// // NEW UPDATED CODE
// // ==========================================
// 
// import React,{useContext,useEffect,useState} from 'react';
// import {Link,useSearchParams} from 'react-router-dom';
// import ProductCard from '../components/ProductCard';
// import {AuthContext} from '../context/AuthContext';
// 
// export default function Shop({home=false}){
//   const {user}=useContext(AuthContext);
//   const owner=user?(user._id||user.id||user.email):'guest';
//   return <Catalog key={owner} home={home} storageKey={'sn-saved:'+owner}/>;
// }
// 
// function Catalog({home,storageKey}){
//   const [params,setParams]=useSearchParams();
//   const [products,setProducts]=useState(null);
//   const [error,setError]=useState(false);
//   const [retry,setRetry]=useState(0);
//   const [ids,setIds]=useState(()=>{
//     try{
//       const list=JSON.parse(localStorage.getItem(storageKey));
//       return Array.isArray(list)?list:[];
//     }catch{return [];}
//   });
//   function toggle(id){
//     const next=ids.includes(id)?ids.filter(x=>x!==id):[...ids,id];
//     localStorage.setItem(storageKey,JSON.stringify(next));
//     setIds(next);
//   }
//   useEffect(()=>{
//     const c=new AbortController();
//     let live=true;
//     const timer=setTimeout(()=>c.abort(),15000);
//     fetch('/api/products',{signal:c.signal}).then(r=>{
//       if(!r.ok) throw new Error();
//       return r.json();
//     }).then(data=>{
//       if(!Array.isArray(data)) throw new Error();
//       if(live)setProducts(data);
//     }).catch(()=>{if(live)setError(true);}).finally(()=>clearTimeout(timer));
//     return ()=>{live=false;clearTimeout(timer);c.abort();};
//   },[retry]);
//   if(error)return <div className="sn-store" role="alert">Products could not load. <button className="sn-action" onClick={()=>{setError(false);setRetry(retry+1);}}>Retry</button></div>;
//   if(!products)return <div className="sn-store" role="status">Loading products…</div>;
//   const saved=params.get('saved')==='1';
//   const q=(params.get('q')||'').trim().toLowerCase();
//   const cat=params.get('category')||'';
//   const sort=params.get('sort')||'';
//   const categories=[...new Set(products.map(p=>p.category).filter(Boolean))];
//   const results=products.filter(p=>(!saved||ids.includes(p._id))&&(!cat||cat===p.category)&&
//     (p.name+' '+p.category).toLowerCase().includes(q));
//   if(sort==='low')results.sort((a,b)=>a.price-b.price);
//   if(sort==='high')results.sort((a,b)=>b.price-a.price);
//   if(sort==='rating')results.sort((a,b)=>b.ratings-a.ratings);
//   function grid(list){
//     return <div className="sn-grid">{list.map(p=><ProductCard key={p._id} product={p} saved={ids.includes(p._id)} toggle={toggle}/>)}</div>;
//   }
//   function update(key,value){
//     const next=new URLSearchParams(params);
//     if(value)next.set(key,value);
//     else next.delete(key);
//     setParams(next);
//   }
//   if(home) return <main className="sn-store"><Highlights products={products} grid={grid}/></main>;
//   return <main className="sn-store">
//     <div className="sn-row">
//       <h2>{saved?'Wishlist':q?'Results for “'+q+'”':'Shop all'} ({results.length})</h2>
//       <select aria-label="Category" value={cat} onChange={e=>update('category',e.target.value)}>
//           <option value="">All categories</option>
//           {categories.map(c=><option key={c}>{c}</option>)}
//         </select>
//         <select aria-label="Sort" value={sort} onChange={e=>update('sort',e.target.value)}>
//           <option value="">Default order</option><option value="low">Price: low first</option>
//           <option value="high">Price: high first</option><option value="rating">Top rated</option>
//         </select>
//         <Link to="/shop">Reset</Link>
//       </div>
//     {grid(results)}
//     {!results.length&&<p>{saved?'No saved products here. Tap ♡ on a product to save it.':'No matching products.'} <Link to="/shop">Browse shop →</Link></p>}
//     </main>;
// }
// 
// // PREVIOUS VERSION (including older backups)
// // // ==========================================
// // // NEW UPDATED CODE
// // // ==========================================
// //
// // import React,{useContext,useEffect,useState} from 'react';
// // import {Link,useSearchParams} from 'react-router-dom';
// // import ProductCard from '../components/ProductCard';
// // import {AuthContext} from '../context/AuthContext';
// //
// // export default function Shop({home=false}){
// //   const {user}=useContext(AuthContext);
// //   const owner=user?(user._id||user.id||user.email):'guest';
// //   return <Catalog key={owner} home={home} storageKey={'sn-saved:'+owner}/>;
// // }
// //
// // function Catalog({home,storageKey}){
// //   const [params,setParams]=useSearchParams();
// //   const [products,setProducts]=useState(null);
// //   const [error,setError]=useState(false);
// //   const [retry,setRetry]=useState(0);
// //   const [ids,setIds]=useState(()=>{
// //     try{
// //       const list=JSON.parse(localStorage.getItem(storageKey));
// //       return Array.isArray(list)?list:[];
// //     }catch{return [];}
// //   });
// //   function toggle(id){
// //     const next=ids.includes(id)?ids.filter(x=>x!==id):[...ids,id];
// //     localStorage.setItem(storageKey,JSON.stringify(next));
// //     setIds(next);
// //   }
// //   useEffect(()=>{
// //     const c=new AbortController();
// //     let live=true;
// //     const timer=setTimeout(()=>c.abort(),15000);
// //     fetch('/api/products',{signal:c.signal}).then(r=>{
// //       if(!r.ok) throw new Error();
// //       return r.json();
// //     }).then(data=>{
// //       if(!Array.isArray(data)) throw new Error();
// //       if(live)setProducts(data);
// //     }).catch(()=>{if(live)setError(true);}).finally(()=>clearTimeout(timer));
// //     return ()=>{live=false;clearTimeout(timer);c.abort();};
// //   },[retry]);
// //   if(error)return <div className="sn-store" role="alert">Products could not load. <button className="sn-action" onClick={()=>{setError(false);setRetry(retry+1);}}>Retry</button></div>;
// //   if(!products)return <div className="sn-store" role="status">Loading products…</div>;
// //   const saved=params.get('saved')==='1';
// //   const q=(params.get('q')||'').trim().toLowerCase();
// //   const cat=params.get('category')||'';
// //   const sort=params.get('sort')||'';
// //   const categories=[...new Set(products.map(p=>p.category).filter(Boolean))];
// //   const results=products.filter(p=>(!saved||ids.includes(p._id))&&(!cat||cat===p.category)&&
// //     (p.name+' '+p.category).toLowerCase().includes(q));
// //   if(sort==='low')results.sort((a,b)=>a.price-b.price);
// //   if(sort==='high')results.sort((a,b)=>b.price-a.price);
// //   if(sort==='rating')results.sort((a,b)=>b.ratings-a.ratings);
// //   const pick=products.find(p=>p.stock>0&&p.imageUrl);
// //   const featured=products.slice(0,4);
// //   const popular=products.slice(4).filter(p=>p.numReviews>0).sort((a,b)=>b.ratings-a.ratings).slice(0,4);
// //   function grid(list){
// //     return <div className="sn-grid">{list.map(p=><ProductCard key={p._id} product={p} saved={ids.includes(p._id)} toggle={toggle}/>)}</div>;
// //   }
// //   function update(key,value){
// //     const next=new URLSearchParams(params);
// //     if(value)next.set(key,value);
// //     else next.delete(key);
// //     setParams(next);
// //   }
// //   return <main className="sn-store">
// //     {home&&pick&&<section className="sn-hero">
// //       <div><small>SHOPNEST / EDITOR’S PICK</small>
// //         <h1>{pick.name}</h1>
// //         <Link className="sn-action" to="/shop">Shop now →</Link>
// //         <Link to={'/product/'+pick._id}>Explore product</Link>
// //       </div>
// //       <img src={pick.imageUrl} alt={pick.name}/>
// //     </section>}
// //     {home&&categories.length>0&&<section className="sn-chips" aria-label="Shop by category">
// //       <Link to="/shop">All products</Link>
// //       {categories.map(c=><Link key={c} to={'/shop?category='+encodeURIComponent(c)}>{c}</Link>)}
// //     </section>}
// //     <div className="sn-row">
// //       <h2>{home?'Featured products':saved?'Wishlist':q?'Results for “'+q+'”':'Shop all'}{!home&&' ('+results.length+')'}</h2>
// //       {home?<Link to="/shop">View all →</Link>:<>
// //         <select aria-label="Category" value={cat} onChange={e=>update('category',e.target.value)}>
// //           <option value="">All categories</option>
// //           {categories.map(c=><option key={c}>{c}</option>)}
// //         </select>
// //         <select aria-label="Sort" value={sort} onChange={e=>update('sort',e.target.value)}>
// //           <option value="">Default order</option><option value="low">Price: low first</option>
// //           <option value="high">Price: high first</option><option value="rating">Top rated</option>
// //         </select>
// //         <Link to="/shop">Reset</Link>
// //       </>}
// //     </div>
// //     {grid(home?featured:results)}
// //     {!(home?featured:results).length&&<p>{saved?'No saved products here. Tap ♡ on a product to save it.':'No matching products.'} <Link to="/shop">Browse shop →</Link></p>}
// //     {home&&popular.length>0&&<><h2>More rated picks</h2>{grid(popular)}</>}
// //   </main>;
// // }
// //
// //
// //
// // // ==========================================
// // // OLD CODE - BACKUP
// // // ==========================================
// //
// // // import React, { useEffect, useState } from 'react';
// // // import ProductCard from '../components/ProductCard';
// // // import '../styles/product.css';
// // //
// // // const Shop = () => {
// // //   const [products, setProducts] = useState([]);
// // //   const [loading, setLoading] = useState(true);
// // //   const [search, setSearch] = useState('');
// // //
// // //   useEffect(() => {
// // //     const fetchProducts = async () => {
// // //       try {
// // //         const res = await fetch('/api/products');
// // //         const data = await res.json();
// // //         setProducts(data);
// // //       } catch (error) {
// // //         console.error(error);
// // //       } finally {
// // //         setLoading(false);
// // //       }
// // //     };
// // //     fetchProducts();
// // //   }, []);
// // //
// // //   const filteredProducts = products.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
// // //
// // //   return (
// // //     <div className="shop-container">
// // //       <h2>All Products</h2>
// // //       <input
// // //         type="text"
// // //         placeholder="Search products..."
// // //         value={search}
// // //         onChange={(e) => setSearch(e.target.value)}
// // //         className="search-bar"
// // //       />
// // //       {loading ? (
// // //         <div>Loading...</div>
// // //       ) : (
// // //         <div className="product-grid">
// // //           {filteredProducts.map((product) => (
// // //             <ProductCard key={product._id} product={product} />
// // //           ))}
// // //         </div>
// // //       )}
// // //     </div>
// // //   );
// // // };
// // //
// // // export default Shop;
