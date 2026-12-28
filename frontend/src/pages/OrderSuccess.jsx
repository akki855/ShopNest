import {DemoReceipt} from './StudentDemo';
// SHOPNEST CHECKOUT V1
import React from 'react';
import {Link,useLocation} from 'react-router-dom';
import {money} from './basketMath';
export default function OrderSuccess(){
  const {receipt,demo}=useLocation().state||{};
  if(demo)return <DemoReceipt demo={demo}/>;
  return <main className="sn-store bag-empty">
    <h1>{receipt?.simulated?'Demo order confirmed':receipt?'Order confirmed':'Order details'}</h1>
    {receipt&&<>
      <p>Reference #{receipt.id}</p>
      <h3>{receipt.simulated?receipt.method+' · Simulated payment · No charge':receipt.method==='COD'?'Due on delivery':'Test payment confirmed'} · {money(receipt.total)}</h3>
    </>}
    <Link className="sn-action" to="/profile">View order history →</Link>
    <Link to="/shop">Continue shopping</Link>
  </main>;
}

// PREVIOUS VERSION
// import React from 'react';
// import { Link } from 'react-router-dom';
// 
// const OrderSuccess = () => {
//   const containerStyle = {
//     maxWidth: '600px',
//     margin: '50px auto',
//     padding: '50px 30px',
//     background: '#18181b',
//     borderRadius: '16px',
//     border: '1px solid rgba(255, 255, 255, 0.05)',
//     boxShadow: '0 10px 40px rgba(0,0,0,0.5)',
//     textAlign: 'center'
//   };
// 
//   return (
//     <div style={containerStyle}>
//       <h2 style={{ fontSize: '2.5rem', marginBottom: '20px', color: '#10b981' }}>Payment Successful!</h2>
//       <p style={{ color: '#a1a1aa', fontSize: '1.2rem', marginBottom: '40px' }}>
//         Thank you for your order. We have securely received your payment and will process your shipment shortly.
//       </p>
//       <Link to="/shop" className="btn">Continue Shopping</Link>
//     </div>
//   );
// };
// 
// export default OrderSuccess;
// 