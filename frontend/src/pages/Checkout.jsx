import {StudentDemo} from './StudentDemo';
import PinCheck from './PinCheck';
// SHOPNEST CHECKOUT V1
import React,{useContext,useEffect,useRef,useState} from 'react';
import {useDispatch,useSelector} from 'react-redux';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import {AuthContext} from '../context/AuthContext';
import {clearCart} from '../redux/cartSlice';
import {totals,money} from './basketMath';
import BasketSummary from './BasketSummary';
import './delivery.css';

const fields=[
  ['fullName','Full name','name'],['phone','Mobile number','tel-national'],
  ['street','House, street and locality','street-address'],['city','City','address-level2'],
  ['state','State or union territory','address-level1']
];
const blank={fullName:'',street:'',city:'',state:'',postalCode:'',phone:''};
export default function Checkout(){
  const {user}=useContext(AuthContext);
  const items=useSelector(s=>s.cart.cartItems);
  const dispatch=useDispatch();
  const navigate=useNavigate();
  const location=useLocation();
  const code=location.state?.code==='NEST10'?'NEST10':'';
  const [address,setAddress]=useState({...blank,fullName:user?.name||''});
  const [saved,setSaved]=useState([]);
  const [method,setMethod]=useState('cod');
  const [online,setOnline]=useState(false);
  const [showDemo,setShowDemo]=useState(false);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const lock=useRef(false);
  const total=totals(items,code).total;
  const owner=user?._id||user?.id||user?.email||'guest';
  const pendingKey='sn-payment:'+owner;
  const [pending,setPending]=useState(()=>JSON.parse(sessionStorage.getItem(pendingKey)||'null'));
  const token=user?.token;
  useEffect(()=>{
    if(!token)return;
    let active=true;
    fetch('/api/payment/options',{headers:{Authorization:'Bearer '+token}})
      .then(r=>{if(!r.ok)throw new Error();return r.json();})
      .then(data=>{if(active){setOnline(data.online);setSaved(data.addresses);}})
      .catch(()=>{if(active)setMessage('Unable to load saved addresses. Check your login and server.');});
    return ()=>{active=false;};
  },[token]);
  if(!user)return <main className="sn-store"><Link to="/login">Sign in to check out →</Link></main>;
  if(!items.length&&!pending)return <Link to="/shop">Cart empty. Browse products →</Link>;

  async function request(path,body,verb='POST'){
    const res=await fetch('/api/payment/'+path,{method:verb,
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify(body)});
    const data=await res.json();
    if(!res.ok)throw new Error(data.message||'Request failed.');
    return data;
  }
  async function perform(task){
    if(lock.current)return;
    lock.current=true;
    setBusy(true);
    setMessage('');
    try {await task();}
    catch(e){setMessage(e.message||'Check your order history before retrying.');}
    finally {lock.current=false;setBusy(false);}
  }
  function done(receipt){
    sessionStorage.removeItem(pendingKey);
    sessionStorage.removeItem('sn-attempt:'+owner);
    if(!pending || pending.cart===JSON.stringify(items)) dispatch(clearCart());
    navigate('/ordersuccess',{state:{receipt},replace:true});
  }
  async function verify(response){
    const result=await request('verify',response);
    done(result.receipt);
  }
  async function submit(cardApproved=false){
    const body={items:items.map(i=>({productId:i.productId,qty:i.qty})),code,address,expected:Math.round(total*100)};
    if(method==='mock'&&!cardApproved){setShowDemo(true);return;}
    const fingerprint=Array.from(new Uint8Array(await window.crypto.subtle.digest('SHA-256',
      new TextEncoder().encode(JSON.stringify([body,method]))))).join('.');
    const simulated=method==='student'||method==='mock';
    const key=(simulated?'sn-demo-attempt:':'sn-attempt:')+owner;
    const prev=JSON.parse(sessionStorage.getItem(key)||'null');
    body.token=prev?.fingerprint===fingerprint?prev.token:window.crypto.randomUUID();
    sessionStorage.setItem(key,JSON.stringify({fingerprint,token:body.token}));
    if(simulated){
      const result=await request('demo',{...body,kind:method});
      if(!result.receipt?.simulated)throw Error('Check Profile for your demo order.');
      sessionStorage.removeItem(key);
      dispatch(clearCart());
      navigate('/ordersuccess',{state:{receipt:result.receipt},replace:true});
      return;
    }
    if(method==='order'&&!window.Razorpay)throw new Error('Razorpay could not load. Check your connection.');
    const result=await request(method,body);
    if(result.receipt)return done(result.receipt);
    const response=await new Promise((resolve,reject)=>{
      const modal=new window.Razorpay({key:result.key,order_id:result.id,amount:result.amount,
        currency:'INR',name:'ShopNest · Test',prefill:{name:address.fullName,email:user.email,contact:address.phone},
        theme:{color:'#f97316'},handler:resolve,modal:{ondismiss:()=>reject(new Error('Payment window closed. Check order history before retrying.'))}});
      modal.open();
    });
    const proof={...response,token:body.token,cart:JSON.stringify(items)};
    sessionStorage.setItem(pendingKey,JSON.stringify(proof));
    setPending(proof);
    await verify(proof);
  }
  return <main className="sn-store sn-delivery">
    <div className="sn-row"><h2>Checkout</h2><Link to="/cart">Edit cart →</Link></div>
    {message&&<p role="status">{message}</p>}
    {pending?<section>
      <h3>Verify previous test payment</h3><p>Reference {pending.razorpay_payment_id}</p>
      <button className="sn-action" disabled={busy} onClick={()=>perform(()=>verify(pending))}>Retry verification</button>
      <Link to="/profile"> Order history →</Link>
    </section>:<form onSubmit={e=>{
      e.preventDefault();
      if(e.nativeEvent.submitter?.value==='place')perform(submit);
    }}>
      <fieldset disabled={busy}>
        <h3>Delivery address · India</h3>
        {saved.map(row=><div className="sn-address" key={row._id}>
          <button type="button" onClick={()=>setAddress(row.address)}>Use {row.address.fullName} · {row.address.street}, {row.address.city} {row.address.postalCode}</button>
          <button type="button" onClick={()=>perform(async()=>{
            await request('address/'+row._id,{},'DELETE');
            setSaved(saved.filter(x=>x._id!==row._id));
          })}>Remove</button>
        </div>)}
        <PinCheck address={address} setAddress={setAddress}/>
        <div className="sn-fields">{fields.map(([key,label,auto])=>
          <label key={key}>{label}
            <input required autoComplete={auto} maxLength={key==='phone'?10:key==='postalCode'?6:180}
              inputMode={['phone','postalCode'].includes(key)?'numeric':'text'}
              pattern={key==='phone'?'[6-9][0-9]{9}':key==='postalCode'?'[1-9][0-9]{5}':undefined}
              value={address[key]} onChange={e=>setAddress({...address,[key]:e.target.value})}/>
          </label>)}</div>
        <button type="button" onClick={e=>{
          if(!e.currentTarget.form.reportValidity())return;
          perform(async()=>{
          const row=await request('address',{address});
          setSaved([row,...saved.filter(x=>x._id!==row._id)]);
          setMessage('Address saved.');
        });
      }}>Save address for later</button>
        </fieldset>
      <div className="sn-pay-side"><BasketSummary items={items} code={code}/>
        <fieldset disabled={busy}><h3>Payment method</h3>
        <label><input type="radio" name="method" checked={method==='cod'} onChange={()=>setMethod('cod')}/> <span>Cash on delivery<small>Place an order and pay on arrival.</small></span></label>
        {online&&(<label><input type="radio" name="method" checked={method==='order'} disabled={!online} onChange={()=>setMethod('order')}/> Razorpay test {online?'':'· test keys required'}</label>)}
        <label><input type="radio" name="method" checked={method==='mock'} onChange={()=>setMethod('mock')}/> <span>Razorpay demo<small>Try a dummy card, expiry and CVV.</small></span></label>
        <label><input type="radio" name="method" checked={method==='student'} onChange={()=>setMethod('student')}/> <span>Student Bypass<small>No Razorpay or card needed. Get a demo receipt.</small></span></label>
      </fieldset>
        <button type="submit" value="place" disabled={busy} className="sn-action">{busy?'Processing…':(method==='student'?'Student Bypass · ':method==='mock'?'Try dummy card · ':method==='cod'?'Place COD order · ':'Test payment · ')+money(total)}</button>
        <p className="sn-demo-hint">{method==='student'||method==='mock'?'Saved in Profile as a demo. No real charge, shipment or stock change.':'Placing an order updates the database and stock.'}</p>
      </div>
    </form>}
    {showDemo&&<StudentDemo amount={total} onClose={()=>setShowDemo(false)} onFinish={()=>{setShowDemo(false);perform(()=>submit(true));}}/>}
  </main>;
}

// PREVIOUS VERSION - before PIN checker
// // SHOPNEST CHECKOUT V1
// import React,{useContext,useEffect,useRef,useState} from 'react';
// import {useDispatch,useSelector} from 'react-redux';
// import {Link,useLocation,useNavigate} from 'react-router-dom';
// import {AuthContext} from '../context/AuthContext';
// import {clearCart} from '../redux/cartSlice';
// import {totals,money} from './basketMath';
// import BasketSummary from './BasketSummary';
// import './delivery.css';
// 
// const fields=[
//   ['fullName','Full name','name'],['phone','Mobile number','tel-national'],
//   ['street','House, street and locality','street-address'],['city','City','address-level2'],
//   ['state','State or union territory','address-level1'],['postalCode','PIN code','postal-code']
// ];
// const blank={fullName:'',street:'',city:'',state:'',postalCode:'',phone:''};
// export default function Checkout(){
//   const {user}=useContext(AuthContext);
//   const items=useSelector(s=>s.cart.cartItems);
//   const dispatch=useDispatch();
//   const navigate=useNavigate();
//   const location=useLocation();
//   const code=location.state?.code==='NEST10'?'NEST10':'';
//   const [address,setAddress]=useState({...blank,fullName:user?.name||''});
//   const [saved,setSaved]=useState([]);
//   const [method,setMethod]=useState('cod');
//   const [online,setOnline]=useState(false);
//   const [busy,setBusy]=useState(false);
//   const [message,setMessage]=useState('');
//   const lock=useRef(false);
//   const total=totals(items,code).total;
//   const owner=user?._id||user?.id||user?.email||'guest';
//   const pendingKey='sn-payment:'+owner;
//   const [pending,setPending]=useState(()=>JSON.parse(sessionStorage.getItem(pendingKey)||'null'));
//   const token=user?.token;
//   useEffect(()=>{
//     if(!token)return;
//     let active=true;
//     fetch('/api/payment/options',{headers:{Authorization:'Bearer '+token}})
//       .then(r=>{if(!r.ok)throw new Error();return r.json();})
//       .then(data=>{if(active){setOnline(data.online);setSaved(data.addresses);}})
//       .catch(()=>{if(active)setMessage('Unable to load saved addresses. Check your login and server.');});
//     return ()=>{active=false;};
//   },[token]);
//   if(!user)return <main className="sn-store"><Link to="/login">Sign in to check out →</Link></main>;
//   if(!items.length&&!pending)return <Link to="/shop">Cart empty. Browse products →</Link>;
// 
//   async function request(path,body,verb='POST'){
//     const res=await fetch('/api/payment/'+path,{method:verb,
//       headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
//       body:JSON.stringify(body)});
//     const data=await res.json();
//     if(!res.ok)throw new Error(data.message||'Request failed.');
//     return data;
//   }
//   async function perform(task){
//     if(lock.current)return;
//     lock.current=true;
//     setBusy(true);
//     setMessage('');
//     try {await task();}
//     catch(e){setMessage(e.message||'Check your order history before retrying.');}
//     finally {lock.current=false;setBusy(false);}
//   }
//   function done(receipt){
//     sessionStorage.removeItem(pendingKey);
//     sessionStorage.removeItem('sn-attempt:'+owner);
//     if(!pending || pending.cart===JSON.stringify(items)) dispatch(clearCart());
//     navigate('/ordersuccess',{state:{receipt},replace:true});
//   }
//   async function verify(response){
//     const result=await request('verify',response);
//     done(result.receipt);
//   }
//   async function submit(){
//     const body={items:items.map(i=>({productId:i.productId,qty:i.qty})),code,address,expected:Math.round(total*100)};
//     const fingerprint=Array.from(new Uint8Array(await window.crypto.subtle.digest('SHA-256',
//       new TextEncoder().encode(JSON.stringify([body,method]))))).join('.');
//     const key='sn-attempt:'+owner;
//     const prev=JSON.parse(sessionStorage.getItem(key)||'null');
//     body.token=prev?.fingerprint===fingerprint?prev.token:window.crypto.randomUUID();
//     sessionStorage.setItem(key,JSON.stringify({fingerprint,token:body.token}));
//     if(method==='order'&&!window.Razorpay)throw new Error('Razorpay could not load. Check your connection.');
//     const result=await request(method,body);
//     if(result.receipt)return done(result.receipt);
//     const response=await new Promise((resolve,reject)=>{
//       const modal=new window.Razorpay({key:result.key,order_id:result.id,amount:result.amount,
//         currency:'INR',name:'ShopNest · Test',prefill:{name:address.fullName,email:user.email,contact:address.phone},
//         theme:{color:'#f97316'},handler:resolve,modal:{ondismiss:()=>reject(new Error('Payment window closed. Check order history before retrying.'))}});
//       modal.open();
//     });
//     const proof={...response,token:body.token,cart:JSON.stringify(items)};
//     sessionStorage.setItem(pendingKey,JSON.stringify(proof));
//     setPending(proof);
//     await verify(proof);
//   }
//   return <main className="sn-store sn-delivery">
//     <div className="sn-row"><h2>Checkout</h2><Link to="/cart">Edit cart →</Link></div>
//     {message&&<p role="status">{message}</p>}
//     {pending?<section>
//       <h3>Verify previous test payment</h3><p>Reference {pending.razorpay_payment_id}</p>
//       <button className="sn-action" disabled={busy} onClick={()=>perform(()=>verify(pending))}>Retry verification</button>
//       <Link to="/profile"> Order history →</Link>
//     </section>:<form onSubmit={e=>{
//       e.preventDefault();
//       if(e.nativeEvent.submitter?.value==='place')perform(submit);
//     }}>
//       <fieldset disabled={busy}>
//         <h3>Delivery address · India</h3>
//         {saved.map(row=><div className="sn-address" key={row._id}>
//           <button type="button" onClick={()=>setAddress(row.address)}>Use {row.address.fullName} · {row.address.street}, {row.address.city} {row.address.postalCode}</button>
//           <button type="button" onClick={()=>perform(async()=>{
//             await request('address/'+row._id,{},'DELETE');
//             setSaved(saved.filter(x=>x._id!==row._id));
//           })}>Remove</button>
//         </div>)}
//         <div className="sn-fields">{fields.map(([key,label,auto])=>
//           <label key={key}>{label}
//             <input required autoComplete={auto} maxLength={key==='phone'?10:key==='postalCode'?6:180}
//               inputMode={['phone','postalCode'].includes(key)?'numeric':'text'}
//               pattern={key==='phone'?'[6-9][0-9]{9}':key==='postalCode'?'[1-9][0-9]{5}':undefined}
//               value={address[key]} onChange={e=>setAddress({...address,[key]:e.target.value})}/>
//           </label>)}</div>
//         <button type="button" onClick={e=>{
//           if(!e.currentTarget.form.reportValidity())return;
//           perform(async()=>{
//           const row=await request('address',{address});
//           setSaved([row,...saved.filter(x=>x._id!==row._id)]);
//           setMessage('Address saved.');
//         });
//       }}>Save address for later</button>
//         <h3>Payment method</h3>
//         <label><input type="radio" name="method" checked={method==='cod'} onChange={()=>setMethod('cod')}/> Cash on delivery</label>
//         <label><input type="radio" name="method" checked={method==='order'} disabled={!online} onChange={()=>setMethod('order')}/> Razorpay test {online?'':'· test keys required'}</label>
//       </fieldset>
//       <div><BasketSummary items={items} code={code}/>
//         <button type="submit" value="place" disabled={busy} className="sn-action">{busy?'Processing…':(method==='cod'?'Place COD order · ':'Test payment · ')+money(total)}</button>
//         <p>Demo store. Placing an order updates the database and stock.</p>
//       </div>
//     </form>}
//   </main>;
// }
// 
// // PREVIOUS VERSION
// // import React, { useState, useContext } from 'react';
// // import { useSelector, useDispatch } from 'react-redux';
// // import BasketSummary from './BasketSummary';
// // import {totals} from './basketMath';
// // import '../styles/cart.css';
// // import { useLocation, Link, useNavigate } from 'react-router-dom';
// // import { AuthContext } from '../context/AuthContext';
// // import { clearCart } from '../redux/cartSlice';
// // 
// // const Checkout = () => {
// //   const { user } = useContext(AuthContext);
// //   const cartItems = useSelector((state) => state.cart.cartItems);
// //   const dispatch = useDispatch();
// //   const navigate = useNavigate();
// // 
// //   const [address, setAddress] = useState({
// //     fullName: '', street: '', city: '', postalCode: '', country: ''
// //   });
// // 
// //   const location = useLocation();
// //   const code = location.state?.code === 'NEST10' ? 'NEST10' : '';
// //   const {total:totalPrice} = totals(cartItems,code);
// //   if (!cartItems.length) return <Link to="/shop">Cart empty. Browse products →</Link>;
// // 
// //   const handlePayment = async () => {
// //     try {
// //       const orderRes = await fetch('/api/payment/order', {
// //         method: 'POST',
// //         headers: { 'Content-Type': 'application/json' },
// //         body: JSON.stringify({ amount: totalPrice })
// //       });
// //       const orderData = await orderRes.json();
// // 
// //       if (!orderRes.ok) {
// //         // Razorpay unconfigured exception handler
// //         const fallback = window.confirm("Razorpay keys unconfigured on backend. Use Student Bypass Mode to place test order?");
// //         if (fallback) {
// //           return bypassPayment();
// //         } else {
// //           return alert("Payment failed to initialize");
// //         }
// //       }
// // 
// //       const options = {
// //         key: 'rzp_test_dummykey123', // Student dummy fallback
// //         amount: orderData.amount,
// //         currency: orderData.currency,
// //         name: 'ShopNest',
// //         description: 'Test Transaction',
// //         order_id: orderData.id,
// //         handler: async function (response) {
// //           const verifyRes = await fetch('/api/payment/verify', {
// //             method: 'POST',
// //             headers: { 'Content-Type': 'application/json' },
// //             body: JSON.stringify(response)
// //           });
// //           if (verifyRes.ok) {
// //             const saveOrderRes = await fetch('/api/orders', {
// //               method: 'POST',
// //               headers: { 
// //                 'Content-Type': 'application/json',
// //                 Authorization: `Bearer ${user.token}`
// //               },
// //               body: JSON.stringify({
// //                 items: cartItems,
// //                 totalAmount: totalPrice,
// //                 address,
// //                 paymentId: response.razorpay_payment_id
// //               })
// //             });
// // 
// //             if (saveOrderRes.ok) {
// //               dispatch(clearCart());
// //               navigate('/ordersuccess');
// //             } else {
// //               alert('Order saving failed');
// //             }
// //           } else {
// //             alert('Payment verification failed');
// //           }
// //         },
// //         prefill: {
// //           name: address.fullName,
// //           email: user?.email,
// //           contact: '9999999999'
// //         },
// //         theme: {
// //           color: '#f97316'
// //         }
// //       };
// //       
// //       const rzp1 = new window.Razorpay(options);
// //       rzp1.open();
// //     } catch (error) {
// //       console.error(error);
// //     }
// //   };
// // 
// //   const bypassPayment = async () => {
// //     const saveOrderRes = await fetch('/api/orders', {
// //       method: 'POST',
// //       headers: { 
// //         'Content-Type': 'application/json',
// //         Authorization: `Bearer ${user.token}`
// //       },
// //       body: JSON.stringify({
// //         items: cartItems,
// //         totalAmount: totalPrice,
// //         address,
// //         paymentId: 'bypass_txn_' + Date.now()
// //       })
// //     });
// //     if (saveOrderRes.ok) {
// //       dispatch(clearCart());
// //       navigate('/ordersuccess');
// //     }
// //   };
// // 
// //   const handleSubmit = (e) => {
// //     e.preventDefault();
// //     if (!user) {
// //       alert("Please login first");
// //       navigate('/login');
// //       return;
// //     }
// //     handlePayment();
// //   };
// // 
// //   return (
// //     <div className="checkout-container">
// //       <h2>Checkout</h2>
// //       <div className="checkout-content">
// //         <form onSubmit={handleSubmit} className="shipping-form">
// //           <h3>Shipping Address</h3>
// //           <input type="text" placeholder="Full Name" required value={address.fullName} onChange={(e) => setAddress({...address, fullName: e.target.value})} />
// //           <input type="text" placeholder="Street" required value={address.street} onChange={(e) => setAddress({...address, street: e.target.value})} />
// //           <input type="text" placeholder="City" required value={address.city} onChange={(e) => setAddress({...address, city: e.target.value})} />
// //           <input type="text" placeholder="Postal Code" required value={address.postalCode} onChange={(e) => setAddress({...address, postalCode: e.target.value})} />
// //           <input type="text" placeholder="Country" required value={address.country} onChange={(e) => setAddress({...address, country: e.target.value})} />
// //           <BasketSummary items={cartItems} code={code}/>
// //           <button type="submit" className="btn bag-pay">Continue to test payment</button>
// //         </form>
// //       </div>
// //     </div>
// //   );
// // };
// // 
// // export default Checkout;
// // 
// // // PREVIOUS VERSION
// // // import React, { useState, useContext } from 'react';
// // // import { useSelector, useDispatch } from 'react-redux';
// // // import { useNavigate } from 'react-router-dom';
// // // import { AuthContext } from '../context/AuthContext';
// // // import { clearCart } from '../redux/cartSlice';
// // // 
// // // const Checkout = () => {
// // //   const { user } = useContext(AuthContext);
// // //   const cartItems = useSelector((state) => state.cart.cartItems);
// // //   const dispatch = useDispatch();
// // //   const navigate = useNavigate();
// // // 
// // //   const [address, setAddress] = useState({
// // //     fullName: '', street: '', city: '', postalCode: '', country: ''
// // //   });
// // // 
// // //   const totalPrice = cartItems.reduce((acc, item) => acc + item.price * item.qty, 0);
// // // 
// // //   const handlePayment = async () => {
// // //     try {
// // //       const orderRes = await fetch('/api/payment/order', {
// // //         method: 'POST',
// // //         headers: { 'Content-Type': 'application/json' },
// // //         body: JSON.stringify({ amount: totalPrice })
// // //       });
// // //       const orderData = await orderRes.json();
// // // 
// // //       if (!orderRes.ok) {
// // //         // Razorpay unconfigured exception handler
// // //         const fallback = window.confirm("Razorpay keys unconfigured on backend. Use Student Bypass Mode to place test order?");
// // //         if (fallback) {
// // //           return bypassPayment();
// // //         } else {
// // //           return alert("Payment failed to initialize");
// // //         }
// // //       }
// // // 
// // //       const options = {
// // //         key: 'rzp_test_dummykey123', // Student dummy fallback
// // //         amount: orderData.amount,
// // //         currency: orderData.currency,
// // //         name: 'ShopNest',
// // //         description: 'Test Transaction',
// // //         order_id: orderData.id,
// // //         handler: async function (response) {
// // //           const verifyRes = await fetch('/api/payment/verify', {
// // //             method: 'POST',
// // //             headers: { 'Content-Type': 'application/json' },
// // //             body: JSON.stringify(response)
// // //           });
// // //           if (verifyRes.ok) {
// // //             const saveOrderRes = await fetch('/api/orders', {
// // //               method: 'POST',
// // //               headers: { 
// // //                 'Content-Type': 'application/json',
// // //                 Authorization: `Bearer ${user.token}`
// // //               },
// // //               body: JSON.stringify({
// // //                 items: cartItems,
// // //                 totalAmount: totalPrice,
// // //                 address,
// // //                 paymentId: response.razorpay_payment_id
// // //               })
// // //             });
// // // 
// // //             if (saveOrderRes.ok) {
// // //               dispatch(clearCart());
// // //               navigate('/ordersuccess');
// // //             } else {
// // //               alert('Order saving failed');
// // //             }
// // //           } else {
// // //             alert('Payment verification failed');
// // //           }
// // //         },
// // //         prefill: {
// // //           name: address.fullName,
// // //           email: user?.email,
// // //           contact: '9999999999'
// // //         },
// // //         theme: {
// // //           color: '#f97316'
// // //         }
// // //       };
// // //       
// // //       const rzp1 = new window.Razorpay(options);
// // //       rzp1.open();
// // //     } catch (error) {
// // //       console.error(error);
// // //     }
// // //   };
// // // 
// // //   const bypassPayment = async () => {
// // //     const saveOrderRes = await fetch('/api/orders', {
// // //       method: 'POST',
// // //       headers: { 
// // //         'Content-Type': 'application/json',
// // //         Authorization: `Bearer ${user.token}`
// // //       },
// // //       body: JSON.stringify({
// // //         items: cartItems,
// // //         totalAmount: totalPrice,
// // //         address,
// // //         paymentId: 'bypass_txn_' + Date.now()
// // //       })
// // //     });
// // //     if (saveOrderRes.ok) {
// // //       dispatch(clearCart());
// // //       navigate('/ordersuccess');
// // //     }
// // //   };
// // // 
// // //   const handleSubmit = (e) => {
// // //     e.preventDefault();
// // //     if (!user) {
// // //       alert("Please login first");
// // //       navigate('/login');
// // //       return;
// // //     }
// // //     handlePayment();
// // //   };
// // // 
// // //   return (
// // //     <div className="checkout-container">
// // //       <h2>Checkout</h2>
// // //       <div className="checkout-content">
// // //         <form onSubmit={handleSubmit} className="shipping-form">
// // //           <h3>Shipping Address</h3>
// // //           <input type="text" placeholder="Full Name" required value={address.fullName} onChange={(e) => setAddress({...address, fullName: e.target.value})} />
// // //           <input type="text" placeholder="Street" required value={address.street} onChange={(e) => setAddress({...address, street: e.target.value})} />
// // //           <input type="text" placeholder="City" required value={address.city} onChange={(e) => setAddress({...address, city: e.target.value})} />
// // //           <input type="text" placeholder="Postal Code" required value={address.postalCode} onChange={(e) => setAddress({...address, postalCode: e.target.value})} />
// // //           <input type="text" placeholder="Country" required value={address.country} onChange={(e) => setAddress({...address, country: e.target.value})} />
// // //           <div className="checkout-summary">
// // //             <h4>Total to Pay: ₹{totalPrice.toFixed(2)}</h4>
// // //             <button type="submit" className="btn">Pay Now</button>
// // //           </div>
// // //         </form>
// // //       </div>
// // //     </div>
// // //   );
// // // };
// // // 
// // // export default Checkout;
// // // 
