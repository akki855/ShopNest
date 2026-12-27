const ignored=new Set('show find me i want need please suggest recommend looking for some any a the good best cheapest cheap affordable budget top rated rating price prices compare product products items options in of and my with is are what which to buy do you have can get give under below above between than less more over upto up from rs rupees inr within se kam ke andar dikhao mujhe chahiye ka ki hai'.split(' '));
const alias={phone:'smartphone',phones:'smartphone',smartphones:'smartphone',mobile:'smartphone',mobiles:'smartphone',laptops:'laptop',notebook:'laptop',shoe:'footwear',shoes:'footwear',sneaker:'sneakers',headphone:'headphones',earphone:'earphones',watches:'watch',chairs:'chair',dresses:'dress',mens:'men',womens:'women'};
function words(t){
  return (t.toLowerCase().replace(/['’]s\b/g,'').match(/[a-z0-9]+/g)||[]).filter(w=>!ignored.has(w)).map(w=>alias[w]||w);
}
const amount=s=>parseFloat(s)*(/k$/i.test(s)?1000:1);
export function search(products,input){
  let q=input.toLowerCase().replace(/[,₹]/g,'').replace(/\b(?:rs\.?|inr)\s*/g,'');
  let low=0,high=Infinity;
  q=q.replace(/(?:between|from)\s*(\d+(?:\.\d+)?k?)\s*(?:and|to|-)\s*(\d+(?:\.\d+)?k?)/g,(_,a,b)=>{
    low=amount(a);high=amount(b);return ' ';
  }).replace(/(under|below|within|up to|upto|less than|budget(?: of)?)\s*(\d+(?:\.\d+)?k?)/g,(_,op,n)=>{
    high=amount(n)-(['under','below','less than'].includes(op)?0.01:0);return ' ';
  }).replace(/(above|over|more than)\s*(\d+(?:\.\d+)?k?)/g,(_,op,n)=>{
    low=amount(n)+0.01;return ' ';
  }).replace(/(\d+k?)\s*(se kam|ke andar)/g,(_,n,op)=>{high=amount(n)-(op==='se kam'?0.01:0);return ' ';});
  const terms=[...new Set(words(q))];
  const docs=products.filter(p=>p.stock>0).map(p=>{
    const title=words(p.name+' '+p.category);
    return {p,title,all:[...title,...title,...words(p.description||'')]};
  });
  const weights=terms.map(t=>Math.log((docs.length+1)/(1+docs.filter(d=>d.all.includes(t)).length))+1);
  const ranked=[];
  for(const {p,title,all} of docs){
    if(p.price<low||p.price>high)continue;
    if(!terms.every(t=>all.includes(t))||terms.some(t=>['smartphone','laptop','footwear','watch','men','women'].includes(t)&&!title.includes(t)))continue;
    const score=terms.reduce((sum,t,i)=>sum+weights[i]*all.filter(w=>w===t).length,0)/Math.sqrt(all.length||1);
    ranked.push({p,score});
  }
  const cheap=/cheap|affordable/.test(q);
  const top=/best|top rated/.test(q);
  return ranked.sort((a,b)=>(cheap?a.p.price-b.p.price:0)||(top?b.p.ratings-a.p.ratings:0)||b.score-a.score||a.p.price-b.p.price).map(x=>x.p);
}
