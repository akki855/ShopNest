// ==========================================
// NEW UPDATED CODE
// ==========================================

import React from 'react';
import {Link} from 'react-router-dom';
import {useDispatch,useSelector} from 'react-redux';
import {addToCart} from '../redux/cartSlice';
import '../styles/product.css';

const money=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'});
export default function ProductCard({product:p,saved=false,toggle}){
  const dispatch=useDispatch();
  const item=useSelector(s=>s.cart.cartItems.find(i=>i.productId===p._id));
  const qty=Number(item?.qty??item?.quantity??0);
  const url='/product/'+p._id;
  function add(){
    dispatch(addToCart({...p,...item,productId:p._id,name:p.name,price:p.price,
      image:p.imageUrl,imageUrl:p.imageUrl,stock:p.stock,qty:qty+1,quantity:qty+1}));
  }
  return <article className="sn-card">
    <Link to={url}><img loading="lazy" src={p.imageUrl} alt={p.name}/></Link>
    {toggle&&<button className="sn-save" aria-pressed={saved} aria-label={'Save '+p.name} onClick={()=>toggle(p._id)}>{saved?'♥':'♡'}</button>}
    <div>
      <small>{p.category} · {p.numReviews>0?'★ '+Number(p.ratings).toFixed(1)+' ('+p.numReviews+')':'No reviews yet'}</small>
      <h3><Link to={url}>{p.name}</Link></h3>
      <strong>{money.format(p.price)}</strong>
      <small>{p.stock<=0?'Out of stock':p.stock<=5?'Only '+p.stock+' left':'In stock'}</small>
      <button className="sn-action" disabled={!(p.stock>qty)} onClick={add}>
        {p.stock<=0?'Sold out':qty>=p.stock?'Stock limit reached':qty?'Add another · '+qty+' in cart':'Add to cart'}
      </button>
      <Link className="sn-detail" to={url}>View details →</Link>
    </div>
  </article>;
}



// ==========================================
// OLD CODE - BACKUP
// ==========================================

// import React from 'react';
// import { Link } from 'react-router-dom';
// import '../styles/product.css';
// 
// const ProductCard = ({ product }) => {
//   return (
//     <div className="product-card">
//       <img src={product.imageUrl} alt={product.name} className="product-image" />
//       <div className="product-info">
//         <h3>{product.name}</h3>
//         <p className="price">Γé╣{product.price}</p>
//         <Link to={`/product/${product._id}`} className="btn">View Details</Link>
//       </div>
//     </div>
//   );
// };
// 
// export default ProductCard;