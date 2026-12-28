import DemoHistory from './DemoHistory';
// ACCOUNT PANEL V1
import AccountPanel from './AccountPanel';
// SHOPNEST TRACK V1
import OrderTimeline from './OrderTimeline';
import React, {useContext, useEffect, useState} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {AuthContext} from '../context/AuthContext';



export default function Profile() {
  const {user, logout} = useContext(AuthContext);
  const navigate = useNavigate();
  const [orders, setOrders] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!user) {
      navigate('/login', {replace:true});
      return;
    }
    let live = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    async function load() {
      setOrders(null);
      setFailed(false);
      try {
        const res = await fetch('/api/orders/myorders', {
          headers:{Authorization:'Bearer ' + user.token},
          signal:controller.signal
        });
        if (!live) return;
        if (res.status === 401) {
          logout();
          navigate('/login', {replace:true});
          return;
        }
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (!Array.isArray(data)) throw new Error();
        if (live) setOrders(data.sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt)));
      } catch {
        if (live) setFailed(true);
      } finally {
        clearTimeout(timer);
      }
    }
    load();
    return () => {
      live = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [user, logout, navigate, attempt]);

  if (!user) return null;
  return <main className="sn-profile">
    <AccountPanel key={user._id||user.id||user.email}/>
    <section>
      <h2>Order history</h2>
      <DemoHistory key={user._id||user.id||user.email} user={user}/>
      <h3>Standard orders</h3>
      {failed ? <div role="alert">Couldn’t load your orders. <button onClick={()=>setAttempt(n=>n+1)}>Retry</button></div>
        : !orders ? <p role="status">Loading orders…</p>
        : !orders.length ? <div className="sn-first">
            <h3>No standard orders yet</h3>
            <p>Your purchases will appear here once you place an order.</p>
            <Link className="btn" to="/shop">Browse products →</Link>
          </div>
        : orders.map(order=><OrderTimeline key={order._id} order={order} token={user.token} reload={()=>setAttempt(n=>n+1)}/>)}
    </section>
  </main>;
}

// PREVIOUS VERSION
// // SHOPNEST TRACK V1
// import OrderTimeline from './OrderTimeline';
// import React, {useContext, useEffect, useState} from 'react';
// import {Link, useNavigate} from 'react-router-dom';
// import {AuthContext} from '../context/AuthContext';
// 
// 
// 
// export default function Profile() {
//   const {user, logout} = useContext(AuthContext);
//   const navigate = useNavigate();
//   const [orders, setOrders] = useState(null);
//   const [failed, setFailed] = useState(false);
//   const [attempt, setAttempt] = useState(0);
// 
//   useEffect(() => {
//     if (!user) {
//       navigate('/login', {replace:true});
//       return;
//     }
//     let live = true;
//     const controller = new AbortController();
//     const timer = setTimeout(() => controller.abort(), 15000);
//     async function load() {
//       setOrders(null);
//       setFailed(false);
//       try {
//         const res = await fetch('/api/orders/myorders', {
//           headers:{Authorization:'Bearer ' + user.token},
//           signal:controller.signal
//         });
//         if (!live) return;
//         if (res.status === 401) {
//           logout();
//           navigate('/login', {replace:true});
//           return;
//         }
//         if (!res.ok) throw new Error();
//         const data = await res.json();
//         if (!Array.isArray(data)) throw new Error();
//         if (live) setOrders(data.sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt)));
//       } catch {
//         if (live) setFailed(true);
//       } finally {
//         clearTimeout(timer);
//       }
//     }
//     load();
//     return () => {
//       live = false;
//       clearTimeout(timer);
//       controller.abort();
//     };
//   }, [user, logout, navigate, attempt]);
// 
//   if (!user) return null;
//   const initials = user.name.trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase();
// 
//   return <main className="sn-profile">
//     <header>
//       <span className="sn-avatar" aria-hidden="true">{initials}</span>
//       <div>
//         <small>{user.role === 'admin' ? 'Administrator' : 'Customer'}</small>
//         <h1>{user.name}</h1>
//         <p>{user.email}</p>
//       </div>
//       <button onClick={()=>{logout(); navigate('/login',{replace:true});}}>Log out</button>
//     </header>
//     <section>
//       <h2>Order history</h2>
//       {failed ? <div role="alert">Couldn’t load your orders. <button onClick={()=>setAttempt(n=>n+1)}>Retry</button></div>
//         : !orders ? <p role="status">Loading orders…</p>
//         : !orders.length ? <div className="sn-first">
//             <h3>No orders yet</h3>
//             <p>Your purchases will appear here once you place an order.</p>
//             <Link className="btn" to="/shop">Browse products →</Link>
//           </div>
//         : orders.map(order=><OrderTimeline key={order._id} order={order} token={user.token} reload={()=>setAttempt(n=>n+1)}/>)}
//     </section>
//   </main>;
// }
// 
// 
// // PREVIOUS VERSION
// // import React, {useContext, useEffect, useState} from 'react';
// // import {Link, useNavigate} from 'react-router-dom';
// // import {AuthContext} from '../context/AuthContext';
// // 
// // const money = new Intl.NumberFormat('en-IN', {style:'currency', currency:'INR'});
// // 
// // export default function Profile() {
// //   const {user, logout} = useContext(AuthContext);
// //   const navigate = useNavigate();
// //   const [orders, setOrders] = useState(null);
// //   const [failed, setFailed] = useState(false);
// //   const [attempt, setAttempt] = useState(0);
// // 
// //   useEffect(() => {
// //     if (!user) {
// //       navigate('/login', {replace:true});
// //       return;
// //     }
// //     let live = true;
// //     const controller = new AbortController();
// //     const timer = setTimeout(() => controller.abort(), 15000);
// //     async function load() {
// //       setOrders(null);
// //       setFailed(false);
// //       try {
// //         const res = await fetch('/api/orders/myorders', {
// //           headers:{Authorization:'Bearer ' + user.token},
// //           signal:controller.signal
// //         });
// //         if (!live) return;
// //         if (res.status === 401) {
// //           logout();
// //           navigate('/login', {replace:true});
// //           return;
// //         }
// //         if (!res.ok) throw new Error();
// //         const data = await res.json();
// //         if (!Array.isArray(data)) throw new Error();
// //         if (live) setOrders(data.sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt)));
// //       } catch {
// //         if (live) setFailed(true);
// //       } finally {
// //         clearTimeout(timer);
// //       }
// //     }
// //     load();
// //     return () => {
// //       live = false;
// //       clearTimeout(timer);
// //       controller.abort();
// //     };
// //   }, [user, logout, navigate, attempt]);
// // 
// //   if (!user) return null;
// //   const initials = user.name.trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase();
// // 
// //   return <main className="sn-profile">
// //     <header>
// //       <span className="sn-avatar" aria-hidden="true">{initials}</span>
// //       <div>
// //         <small>{user.role === 'admin' ? 'Administrator' : 'Customer'}</small>
// //         <h1>{user.name}</h1>
// //         <p>{user.email}</p>
// //       </div>
// //       <button onClick={()=>{logout(); navigate('/login',{replace:true});}}>Log out</button>
// //     </header>
// //     <section>
// //       <h2>Order history</h2>
// //       {failed ? <div role="alert">Couldn’t load your orders. <button onClick={()=>setAttempt(n=>n+1)}>Retry</button></div>
// //         : !orders ? <p role="status">Loading orders…</p>
// //         : !orders.length ? <div className="sn-first">
// //             <h3>No orders yet</h3>
// //             <p>Your purchases will appear here once you place an order.</p>
// //             <Link className="btn" to="/shop">Browse products →</Link>
// //           </div>
// //         : orders.map(order=><article key={order._id}>
// //             <div><strong>Order #{order._id}</strong>
// //               <p>{new Date(order.createdAt).toLocaleDateString('en-IN',{dateStyle:'medium'})}</p>
// //             </div>
// //             <strong>{money.format(order.totalAmount)}</strong>
// //             <span className={'sn-stage '+order.status}>{order.status}</span>
// //           </article>)}
// //     </section>
// //   </main>;
// // }
// // 
// // // PREVIOUS VERSION
// // // import React, { useEffect, useState, useContext } from 'react';
// // // import { AuthContext } from '../context/AuthContext';
// // // import { useNavigate, Link } from 'react-router-dom';
// // // 
// // // const Profile = () => {
// // //   const { user, logout } = useContext(AuthContext);
// // //   const navigate = useNavigate();
// // //   const [orders, setOrders] = useState([]);
// // //   const [loading, setLoading] = useState(true);
// // // 
// // //   useEffect(() => {
// // //     if (!user) {
// // //       navigate('/login');
// // //       return;
// // //     }
// // //     const fetchMyOrders = async () => {
// // //       try {
// // //         const res = await fetch('/api/orders/myorders', {
// // //           headers: { Authorization: `Bearer ${user.token}` }
// // //         });
// // //         const data = await res.json();
// // //         if (res.ok) {
// // //           setOrders(Array.isArray(data) ? data : []);
// // //         } else {
// // //           // Token obsolete or 401: clear and bounce
// // //           if (res.status === 401) {
// // //              logout();
// // //              navigate('/login');
// // //           }
// // //           setOrders([]);
// // //         }
// // //       } catch (error) {
// // //         console.error(error);
// // //       } finally {
// // //         setLoading(false);
// // //       }
// // //     };
// // //     fetchMyOrders();
// // //   }, [user, navigate]);
// // // 
// // //   const handleLogout = () => {
// // //     logout();
// // //     navigate('/login');
// // //   };
// // // 
// // //   const containerStyle = { maxWidth: '1000px', margin: '40px auto', padding: '30px', background: '#18181b', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)', color: '#fafafa' };
// // //   const badgeStyle = { background: 'rgba(249,115,22,0.1)', color: '#f97316', padding: '6px 12px', borderRadius: '8px', fontSize: '0.9rem', fontWeight: 'bold', display: 'inline-block' };
// // // 
// // //   if (!user) return null;
// // // 
// // //   return (
// // //     <div style={containerStyle}>
// // //       <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '30px', marginBottom: '30px' }}>
// // //         <div>
// // //           <h2 style={{ color: '#fff', fontSize: '2.2rem', marginBottom: '10px' }}>My Profile</h2>
// // //           <p style={{ color: '#a1a1aa', fontSize: '1.2rem', marginBottom: '5px' }}><strong>Name:</strong> {user.name}</p>
// // //           <p style={{ color: '#a1a1aa', fontSize: '1.2rem', marginBottom: '15px' }}><strong>Email:</strong> {user.email}</p>
// // //           <span style={badgeStyle}>Account Type: {user.role.toUpperCase()}</span>
// // //         </div>
// // //         <button onClick={handleLogout} className="btn" style={{ background: '#ef4444', boxShadow: 'none' }}>Logout</button>
// // //       </div>
// // // 
// // //       <h3 style={{ color: '#f97316', marginBottom: '20px', fontSize: '1.5rem' }}>Order History</h3>
// // //       {loading ? (
// // //         <p style={{ color: '#a1a1aa' }}>Fetching your orders...</p>
// // //       ) : orders.length === 0 ? (
// // //         <div style={{ background: '#09090b', padding: '30px', borderRadius: '8px', textAlign: 'center', border: '1px solid #27272a' }}>
// // //           <p style={{ color: '#a1a1aa', marginBottom: '15px' }}>You haven't placed any orders yet.</p>
// // //           <Link to="/shop" className="btn">Start Shopping</Link>
// // //         </div>
// // //       ) : (
// // //         <div style={{ display: 'grid', gap: '20px' }}>
// // //           {orders.map(order => (
// // //             <div key={order._id} style={{ background: '#09090b', padding: '20px', borderRadius: '12px', border: '1px solid #27272a', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '20px' }}>
// // //               <div>
// // //                 <p style={{ color: '#a1a1aa', fontSize: '0.9rem', marginBottom: '5px' }}>Order ID: <span style={{ color: '#fff' }}>{order._id}</span></p>
// // //                 <p style={{ color: '#a1a1aa', fontSize: '0.9rem', marginBottom: '5px' }}>Placed On: <span style={{ color: '#fff' }}>{new Date(order.createdAt).toLocaleDateString()}</span></p>
// // //                 <p style={{ color: '#a1a1aa', fontSize: '0.9rem' }}>Total: <strong style={{ color: '#10b981' }}>₹{order.totalAmount.toFixed(2)}</strong></p>
// // //               </div>
// // //               <div>
// // //                 <span style={{ 
// // //                   background: order.status === 'Delivered' ? 'rgba(16,185,129,0.1)' : order.status === 'Shipped' ? 'rgba(59,130,246,0.1)' : 'rgba(245,158,11,0.1)', 
// // //                   color: order.status === 'Delivered' ? '#10b981' : order.status === 'Shipped' ? '#3b82f6' : '#f59e0b',
// // //                   padding: '8px 16px', borderRadius: '20px', fontWeight: 'bold' 
// // //                 }}>
// // //                   {order.status}
// // //                 </span>
// // //               </div>
// // //             </div>
// // //           ))}
// // //         </div>
// // //       )}
// // //     </div>
// // //   );
// // // };
// // // 
// // // export default Profile;
// // // 