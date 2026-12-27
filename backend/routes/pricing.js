function check(ok,message) {
  if(!ok) throw Object.assign(new Error(message),{publicMessage:message});
}
function shipping(input) {
  const a={country:'India'};
  for(const key of ['fullName','street','city','state','postalCode','phone']){
    const v=input?.[key];
    check(typeof v==='string' && v.trim().length>0 && v.length<=180,'Check delivery address: '+key);
    a[key]=v.trim();
  }
  check(/^[6-9][0-9]{9}$/.test(a.phone),'Enter a 10-digit Indian mobile number.');
  check(/^[1-9][0-9]{5}$/.test(a.postalCode),'Enter a six-digit PIN code.');
  return a;
}
function lines(input) {
  check(Array.isArray(input)&&input.length>0&&input.length<=100,'Check cart size.');
  const seen=new Set();
  return input.map(row=>{
    const id=row?.productId;
    check(typeof id==='string'&&/^[a-f0-9]{24}$/.test(id)&&!seen.has(id),'Invalid or duplicate product.');
    seen.add(id);
    check(Number.isSafeInteger(row.qty)&&row.qty>0&&row.qty<=999,'Check quantity.');
    return {productId:id,qty:row.qty};
  });
}
function price(items,products,code) {
  check(code===''||code==='NEST10','Invalid coupon.');
  let subtotal=0;
  const rows=items.map(({productId,qty})=>{
    const p=products.find(v=>String(v._id)===productId);
    check(p && p.stock>=qty,'Stock changed. Return to cart.');
    const unit=Math.round(p.price*100);
    check(Number.isSafeInteger(unit)&&unit>0,'Invalid catalogue price.');
    subtotal+=unit*qty;
    return {productId,qty,price:unit/100};
  });
  check(Number.isSafeInteger(subtotal),'Invalid total.');
  const discount=code?Math.min(50000,Math.round(subtotal/10)):0;
  const delivery=subtotal<99900?4900:0;
  return {items:rows,subtotal:subtotal/100,discount:discount/100,delivery:delivery/100,
    coupon:code,totalAmount:(subtotal-discount+delivery)/100};
}
module.exports={check,shipping,lines,price};
