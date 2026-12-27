const escape = value => String(value??'').replace(/[&<>"']/g,c=>({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
})[c]);
const currency = new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'});
const money = value=>currency.format(value);
function render(order,names=new Map()){
  const a=order.address;
  const cod=order.paymentMethod==='COD';
  const due=cod?'Due on delivery':'Test payment confirmed';
  const address=[a.street,a.city,a.state,a.postalCode,a.country].filter(Boolean).join(', ');
  const status=order.status||'Pending';
  const lines=order.items.map(item=>[
    names.get(String(item.productId))||'Product #'+String(item.productId).slice(-6),
    item.qty+' × '+money(item.price),money(item.qty*item.price)
  ]);
  const totals=[['Subtotal',money(order.subtotal)]];
  if(order.discount)totals.push(['Discount · '+order.coupon,'−'+money(order.discount)]);
  totals.push(['Delivery',order.delivery?money(order.delivery):'Free'],[due,money(order.totalAmount)]);
  const note=cod?'Demo COD order. No payment is required.':'Razorpay test mode. No real money was collected.';
  const subject='ShopNest | Order confirmed #'+order._id;
  const text=[subject,'Hello '+a.fullName+',','Order status: '+status,order.paymentMethod,
    ...lines.map(row=>row.join(' · ')),...totals.map(row=>row.join('  ')),note,
    'Delivery address: '+address,'ShopNest demo store — no actual shipment.'].join('\n');
  const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
  <body style="margin:0;background:#f6f4ef;color:#24211e;font:16px/1.5 Arial,sans-serif">
  <div style="padding:22px 10px"><div style="max-width:570px;margin:auto;background:white;border:1px solid #e7dfd6;border-radius:18px;overflow:hidden">
  <div style="background:#191817;color:white;padding:20px 24px;border-bottom:4px solid #ff812d;font-size:25px;font-weight:bold">ShopNest<span style="color:#ff812d">.</span></div>
  <div style="padding:22px"><div style="color:#984000;font-size:12px;letter-spacing:2px;font-weight:bold">ORDER CONFIRMED</div>
  <h1 style="font-size:25px;margin:8px 0">Thank you, ${escape(a.fullName)}!</h1>
  <div style="font-size:13px;color:#63584f;overflow-wrap:anywhere">Order #${escape(order._id)}</div>
  <p>Status · <b>${escape(status)}</b> &nbsp; Payment · <b>${escape(order.paymentMethod)}</b></p>
  <table width="100%" style="border-collapse:collapse;font-size:15px;color:#24211e">
  ${lines.map(([name,unit,amount])=>`<tr><td style="padding:13px 0;border-top:1px solid #eee"><b>${escape(name)}</b><br><span style="color:#63584f;font-size:13px">${unit}</span></td><td align="right" style="border-top:1px solid #eee">${amount}</td></tr>`).join('')}
  ${totals.map(([key,value],i)=>`<tr style="${i===totals.length-1?'background:#fff0dd;font-weight:bold;color:#853700':''}"><td style="padding:9px">${escape(key)}</td><td style="padding:9px" align="right">${value}</td></tr>`).join('')}
  </table><p>${note}</p><div style="background:#f7f6f4;padding:16px;border-radius:10px"><b>Delivery address</b><br>${escape(a.fullName)}<br>${escape(address)}</div>
  <p style="font-size:13px;color:#63584f">Track your order in ShopNest under Profile → Order history.</p>
  <small>Demo store · No actual shipment.</small></div></div></div></body></html>`;
  return {subject,text,html};
}
async function send(to,content){
  const {GMAIL_USER:user,GMAIL_PASS:pass}=process.env;
  if(!user||!pass||!/^([^\s,;<>@]+)@[^\s,;<>@]+$/.test(to||''))throw Error('Check email configuration.');
  const client=require('nodemailer').createTransport({service:'gmail',auth:{user,pass}});
  await client.sendMail({from:{name:'ShopNest',address:user},to:{address:to},...content});
}
async function notify(order,email,Product){
  if(process.env.SHOPNEST_EMAIL!=='true')return;
  try {
    const products=await Product.find({_id:{$in:order.items.map(i=>i.productId)}}).select('name').lean();
    const names=new Map(products.map(p=>[String(p._id),p.name]));
    await send(email,render(order,names));
    console.log('ShopNest confirmation accepted by mail server.');
  } catch(e){console.error('Order saved, confirmation email failed.',e.code||e.name);}
}
module.exports={notify,render,send};
