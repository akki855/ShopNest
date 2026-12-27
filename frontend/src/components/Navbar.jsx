// SHOPNEST NAV SYNC
import './homeLink.css';
import OrderBell from './OrderBell';
// ==========================================
// NEW UPDATED CODE
// ==========================================

import React,{useContext,useEffect,useState} from 'react';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import {useSelector} from 'react-redux';
import {AuthContext} from '../context/AuthContext';
import '../styles/storefront.css';

export default function Navbar(){
  const {user,logout}=useContext(AuthContext);
  const count=useSelector(s=>s.cart.cartItems.reduce((n,i)=>n+Number(i.qty??i.quantity??1),0));
  const {pathname,search}=useLocation();
  const go=useNavigate();
  const [open,setOpen]=useState(false);
  const [profile,setProfile]=useState(false);
  const [light,setLight]=useState(()=>localStorage.getItem('sn-theme')==='light');
  const [q,setQ]=useState('');
  useEffect(()=>{
    setOpen(false);
    setProfile(false);
    setQ(new URLSearchParams(search).get('q')||'');
  },[pathname,search]);
  useEffect(()=>{
    document.body.classList.toggle('sn-light',light);
    localStorage.setItem('sn-theme',light?'light':'dark');
  },[light]);
  function submit(e){
    e.preventDefault();
    setOpen(false);
    setProfile(false);
    go('/shop'+(q.trim()?'?q='+encodeURIComponent(q.trim()):''));
  }
  return <header className="sn-head" onKeyDown={e=>{
    if(e.key==='Escape'){setProfile(false);setOpen(false);}
  }}>
    <nav aria-label="Main">
      <Link className="sn-logo" to="/"><img src="/ShopNestLogo.png" alt=""/>ShopNest<span>.</span></Link>
      <form role="search" onSubmit={submit}>
        <input aria-label="Search products" type="search" placeholder="Search products or categories" value={q} onChange={e=>setQ(e.target.value)}/>
        <button>Search</button>
      </form>
      <Link to="/" className="sn-home" aria-label="Home" title="Home"
        aria-current={pathname==='/'?'page':undefined}
        onClick={()=>{setOpen(false);setProfile(false);window.scrollTo(0,0);}}>
        <svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true" fill="none"
          stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1Z"/>
        </svg>
      </Link>
      <Link to="/shop?saved=1" aria-label="Wishlist" title="Wishlist" className="sn-heart">♡</Link>
      {user?.token&&<OrderBell key={user._id||user.id||user.email} user={user} closeMenus={()=>{setOpen(false);setProfile(false);}}/>}
      <Link to="/cart">Cart <b>{count}</b></Link>
      <button className="sn-menu" aria-expanded={open} aria-label="Menu" onClick={()=>setOpen(!open)}>☰</button>
      <div className={'sn-links '+(open?'is-open':'')} onClick={e=>{if(e.target.closest('a')){setOpen(false);setProfile(false);}}}>
        <Link to="/shop">Shop</Link>
        {user?.role==='admin'&&<Link to="/admin">Admin</Link>}
        <button onClick={()=>setLight(!light)}>{light?'☾ Dark':'☀ Light'}</button>
        {user?<div className="sn-account">
          <button aria-expanded={profile} onClick={()=>setProfile(!profile)}>{user.name} ▾</button>
          {profile&&<div><Link to="/profile">Profile &amp; orders</Link>
            <button onClick={()=>{logout();go('/login');}}>Log out</button></div>}
        </div>:<Link to="/login">Login</Link>}
      </div>
    </nav>
  </header>;
}

// PREVIOUS VERSION
// import OrderBell from './OrderBell';
// // ==========================================
// // NEW UPDATED CODE
// // ==========================================
// 
// import React,{useContext,useEffect,useState} from 'react';
// import {Link,useLocation,useNavigate} from 'react-router-dom';
// import {useSelector} from 'react-redux';
// import {AuthContext} from '../context/AuthContext';
// import '../styles/storefront.css';
// 
// export default function Navbar(){
//   const {user,logout}=useContext(AuthContext);
//   const count=useSelector(s=>s.cart.cartItems.reduce((n,i)=>n+Number(i.qty??i.quantity??1),0));
//   const {pathname,search}=useLocation();
//   const go=useNavigate();
//   const [open,setOpen]=useState(false);
//   const [profile,setProfile]=useState(false);
//   const [light,setLight]=useState(()=>localStorage.getItem('sn-theme')==='light');
//   const [q,setQ]=useState('');
//   useEffect(()=>{
//     setOpen(false);
//     setProfile(false);
//     setQ(new URLSearchParams(search).get('q')||'');
//   },[pathname,search]);
//   useEffect(()=>{
//     document.body.classList.toggle('sn-light',light);
//     localStorage.setItem('sn-theme',light?'light':'dark');
//   },[light]);
//   function submit(e){
//     e.preventDefault();
//     setOpen(false);
//     setProfile(false);
//     go('/shop'+(q.trim()?'?q='+encodeURIComponent(q.trim()):''));
//   }
//   return <header className="sn-head" onKeyDown={e=>{
//     if(e.key==='Escape'){setProfile(false);setOpen(false);}
//   }}>
//     <nav aria-label="Main">
//       <Link className="sn-logo" to="/"><img src="/ShopNestLogo.png" alt=""/>ShopNest<span>.</span></Link>
//       <form role="search" onSubmit={submit}>
//         <input aria-label="Search products" type="search" placeholder="Search products or categories" value={q} onChange={e=>setQ(e.target.value)}/>
//         <button>Search</button>
//       </form>
//       <Link to="/shop?saved=1" aria-label="Wishlist" title="Wishlist" className="sn-heart">♡</Link>
//       {user?.token&&<OrderBell key={user._id||user.id||user.email} user={user} closeMenus={()=>{setOpen(false);setProfile(false);}}/>}
//       <Link to="/cart">Cart <b>{count}</b></Link>
//       <button className="sn-menu" aria-expanded={open} aria-label="Menu" onClick={()=>setOpen(!open)}>☰</button>
//       <div className={'sn-links '+(open?'is-open':'')} onClick={e=>{if(e.target.closest('a')){setOpen(false);setProfile(false);}}}>
//         <Link to="/shop">Shop</Link>
//         {user?.role==='admin'&&<Link to="/admin">Admin</Link>}
//         <button onClick={()=>setLight(!light)}>{light?'☾ Dark':'☀ Light'}</button>
//         {user?<div className="sn-account">
//           <button aria-expanded={profile} onClick={()=>setProfile(!profile)}>{user.name} ▾</button>
//           {profile&&<div><Link to="/profile">Profile &amp; orders</Link>
//             <button onClick={()=>{logout();go('/login');}}>Log out</button></div>}
//         </div>:<Link to="/login">Login</Link>}
//       </div>
//     </nav>
//   </header>;
// }
// 
// 
// 
// 
// // PREVIOUS VERSION - before order notifications
// // // ==========================================
// // // NEW UPDATED CODE
// // // ==========================================
// // 
// // import React,{useContext,useEffect,useState} from 'react';
// // import {Link,useLocation,useNavigate} from 'react-router-dom';
// // import {useSelector} from 'react-redux';
// // import {AuthContext} from '../context/AuthContext';
// // import '../styles/storefront.css';
// // 
// // export default function Navbar(){
// //   const {user,logout}=useContext(AuthContext);
// //   const count=useSelector(s=>s.cart.cartItems.reduce((n,i)=>n+Number(i.qty??i.quantity??1),0));
// //   const {pathname,search}=useLocation();
// //   const go=useNavigate();
// //   const [open,setOpen]=useState(false);
// //   const [profile,setProfile]=useState(false);
// //   const [light,setLight]=useState(()=>localStorage.getItem('sn-theme')==='light');
// //   const [q,setQ]=useState('');
// //   useEffect(()=>{
// //     setOpen(false);
// //     setProfile(false);
// //     setQ(new URLSearchParams(search).get('q')||'');
// //   },[pathname,search]);
// //   useEffect(()=>{
// //     document.body.classList.toggle('sn-light',light);
// //     localStorage.setItem('sn-theme',light?'light':'dark');
// //   },[light]);
// //   function submit(e){
// //     e.preventDefault();
// //     setOpen(false);
// //     setProfile(false);
// //     go('/shop'+(q.trim()?'?q='+encodeURIComponent(q.trim()):''));
// //   }
// //   return <header className="sn-head" onKeyDown={e=>{
// //     if(e.key==='Escape'){setProfile(false);setOpen(false);}
// //   }}>
// //     <nav aria-label="Main">
// //       <Link className="sn-logo" to="/"><img src="/ShopNestLogo.png" alt=""/>ShopNest<span>.</span></Link>
// //       <form role="search" onSubmit={submit}>
// //         <input aria-label="Search products" type="search" placeholder="Search products or categories" value={q} onChange={e=>setQ(e.target.value)}/>
// //         <button>Search</button>
// //       </form>
// //       <Link to="/shop?saved=1" aria-label="Wishlist" title="Wishlist" className="sn-heart">♡</Link>
// //       <Link to="/cart">Cart <b>{count}</b></Link>
// //       <button className="sn-menu" aria-expanded={open} aria-label="Menu" onClick={()=>setOpen(!open)}>☰</button>
// //       <div className={'sn-links '+(open?'is-open':'')} onClick={e=>{if(e.target.closest('a')){setOpen(false);setProfile(false);}}}>
// //         <Link to="/shop">Shop</Link>
// //         {user?.role==='admin'&&<Link to="/admin">Admin</Link>}
// //         <button onClick={()=>setLight(!light)}>{light?'☾ Dark':'☀ Light'}</button>
// //         {user?<div className="sn-account">
// //           <button aria-expanded={profile} onClick={()=>setProfile(!profile)}>{user.name} ▾</button>
// //           {profile&&<div><Link to="/profile">Profile &amp; orders</Link>
// //             <button onClick={()=>{logout();go('/login');}}>Log out</button></div>}
// //         </div>:<Link to="/login">Login</Link>}
// //       </div>
// //     </nav>
// //   </header>;
// // }
// // 
// // 
// // 
// // // ==========================================
// // // OLD CODE - BACKUP
// // // ==========================================
// // 
// // // import React, { useContext } from 'react';
// // // import { Link, useNavigate } from 'react-router-dom';
// // // import { AuthContext } from '../context/AuthContext';
// // // import { useSelector } from 'react-redux';
// // // import '../styles/navbar.css';
// // // 
// // // const Navbar = () => {
// // //   const { user, logout } = useContext(AuthContext);
// // //   const cartItems = useSelector((state) => state.cart.cartItems);
// // //   const navigate = useNavigate();
// // // 
// // //   const handleLogout = () => {
// // //     logout();
// // //     navigate('/login');
// // //   };
// // // 
// // //   return (
// // //     <nav className="navbar">
// // //       <div className="navbar-brand">
// // //         <Link to="/">
// // //           <img src="/ShopNestLogo.png" alt="ShopNest" style={{ height: '36px', width: '36px', borderRadius: '8px', objectFit: 'cover', filter: 'drop-shadow(0 2px 8px rgba(249, 115, 22, 0.35))' }} />
// // //           ShopNest
// // //         </Link>
// // //       </div>
// // //       <ul className="navbar-links">
// // //         <li><Link to="/shop">Shop</Link></li>
// // //         <li><Link to="/cart">Cart ({cartItems.length})</Link></li>
// // //         {user ? (
// // //           <>
// // //             <li><Link to="/profile">Hi, {user.name}</Link></li>
// // //             {user.role === 'admin' && <li><Link to="/admin">Admin</Link></li>}
// // //             <li><button onClick={handleLogout} className="btn-logout">Logout</button></li>
// // //           </>
// // //         ) : (
// // //           <li><Link to="/login">Login</Link></li>
// // //         )}
// // //       </ul>
// // //     </nav>
// // //   );
// // // };
// // // 
// // // export default Navbar;