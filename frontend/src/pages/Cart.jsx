import React,{useState,useEffect} from 'react';
import {useSelector,useDispatch} from 'react-redux';
import {Link,useNavigate} from 'react-router-dom';
import {removeFromCart,addToCart} from '../redux/cartSlice';
import BasketSummary from './BasketSummary';
import {money} from './basketMath';
import '../styles/cart.css';

export default function Cart(){
  const items=useSelector(s=>s.cart.cartItems);
  const dispatch=useDispatch();
  const navigate=useNavigate();
  const [code,setCode]=useState('');
  const [catalog,setCatalog]=useState(null);
  const [error,setError]=useState(false);
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    if(!items.length)return;
    let live=true;
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),12000);
    fetch('/api/products',{signal:controller.signal}).then(async r=>{
      if(!r.ok)throw new Error();
      const products=await r.json();
      if(!Array.isArray(products))throw new Error();
      if(live)setCatalog(new Map(products.map(p=>[p._id,p])));
    }).catch(()=>{if(live)setError(true);}).finally(()=>clearTimeout(timer));
    return ()=>{live=false;controller.abort();clearTimeout(timer);};
  },[attempt,items.length]);

  if(!items.length)return <main className="sn-store bag-empty">
    <h1>Your cart is empty</h1>
    <p>Explore our collections or pick something from your wishlist.</p>
    <Link className="sn-action" to="/shop">Start shopping →</Link>
    <Link to="/shop?saved=1">Open wishlist</Link>
  </main>;
  const valid=catalog&&!error&&items.every(i=>{
    const p=catalog.get(i.productId);
    return p && p.price===i.price && Number.isInteger(i.qty) && i.qty>0 && i.qty<=p.stock;
  });
  function update(i,qty){
    const p=catalog.get(i.productId);
    if(!p||qty<1||qty>p.stock)return;
    dispatch(addToCart({...i,name:p.name,imageUrl:p.imageUrl,price:p.price,stock:p.stock,qty,quantity:qty}));
  }
  return <main className="sn-store bag">
    <div className="sn-row"><h2>Your cart ({items.reduce((sum,i)=>sum+i.qty,0)})</h2><Link to="/shop">Continue shopping →</Link></div>
    <div className="bag-layout">
      <section>
        {error?<p role="alert">Could not check stock. <button onClick={()=>{setError(false);setAttempt(attempt+1);}}>Retry</button></p>:!catalog&&<p>Checking stock…</p>}
        {items.map(i=>{
          const p=catalog?.get(i.productId);
          const link='/product/'+i.productId;
          return <article key={i.productId}>
            <Link to={link}><img src={i.imageUrl} alt={i.name}/></Link>
            <div>
              <h3><Link to={link}>{i.name}</Link></h3>
              <p>{money(i.price)} each</p>
              {catalog&&(!p||!p.stock)?<p role="alert">Unavailable. Remove this item to continue.</p>:p&&(p.price!==i.price||i.qty>p.stock)&&
                <button className="bag-fix" onClick={()=>update(i,Math.min(i.qty,p.stock))}>Update to {Math.min(i.qty,p.stock)} at {money(p.price)} each</button>}
              <div className="bag-controls">
                <button aria-label={'Decrease '+i.name} disabled={!p||i.qty<=1||i.qty>p.stock||p.price!==i.price} onClick={()=>update(i,i.qty-1)}>−</button>
                <span>{i.qty}</span>
                <button aria-label={'Increase '+i.name} disabled={!p||i.qty>=p.stock||p.price!==i.price} onClick={()=>update(i,i.qty+1)}>+</button>
                <button onClick={()=>dispatch(removeFromCart(i.productId))}>Remove</button>
              </div>
            </div>
            <strong>{money(i.price*i.qty)}</strong>
          </article>;
        })}
      </section>
      <div>
        <BasketSummary items={items} code={code} change={setCode}/>
        <button className="sn-action" disabled={!valid} onClick={()=>navigate('/checkout',{state:{code}})}>Proceed to checkout →</button>
      </div>
    </div>
  </main>;
}

// PREVIOUS VERSION
// import React from 'react';
// import { useSelector, useDispatch } from 'react-redux';
// import { Link, useNavigate } from 'react-router-dom';
// import { removeFromCart, addToCart } from '../redux/cartSlice';
// import '../styles/cart.css';
// 
// const Cart = () => {
//   const cartItems = useSelector((state) => state.cart.cartItems);
//   const dispatch = useDispatch();
//   const navigate = useNavigate();
// 
//   const handleRemove = (id) => {
//     dispatch(removeFromCart(id));
//   };
// 
//   const handleUpdateQty = (item, qty) => {
//     if (qty > 0) {
//       dispatch(addToCart({ ...item, qty }));
//     }
//   };
// 
//   const totalPrice = cartItems.reduce((acc, item) => acc + item.price * item.qty, 0);
// 
//   return (
//     <div className="cart-container">
//       <h2>Shopping Cart</h2>
//       {cartItems.length === 0 ? (
//         <p>Your cart is empty. <Link to="/shop">Go Shopping</Link></p>
//       ) : (
//         <div className="cart-layout">
//           <div className="cart-items">
//             {cartItems.map((item) => (
//               <div key={item.productId} className="cart-item">
//                 <img src={item.imageUrl} alt={item.name} className="cart-item-image" />
//                 <div className="cart-item-details">
//                   <h4>{item.name}</h4>
//                   <p>₹{item.price}</p>
//                   <div className="qty-controls">
//                     <button onClick={() => handleUpdateQty(item, item.qty - 1)}>-</button>
//                     <span>{item.qty}</span>
//                     <button onClick={() => handleUpdateQty(item, item.qty + 1)}>+</button>
//                   </div>
//                   <button onClick={() => handleRemove(item.productId)} className="btn-remove">Remove</button>
//                 </div>
//               </div>
//             ))}
//           </div>
//           <div className="cart-summary">
//             <h3>Total: ₹{totalPrice.toFixed(2)}</h3>
//             <button onClick={() => navigate('/checkout')} className="btn btn-checkout">Proceed to Checkout</button>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// };
// 
// export default Cart;
// 