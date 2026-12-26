export function totals(items,code){
  const cents=items.reduce((sum,i)=>sum+Math.round(i.price*100)*i.qty,0);
  const delivery=cents>0 && cents<99900?4900:0;
  const discount=code==='NEST10'?Math.min(50000,Math.round(cents/10)):0;
  return {subtotal:cents/100,delivery:delivery/100,discount:discount/100,total:(cents+delivery-discount)/100};
}
export const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(n);
