// Shared validation rules for product image references. No server-side downloads.
module.exports=function imagePath(value){
  if(typeof value!=='string')return null;
  const s=value.trim();
  if(!s||s.length>2048||/[\s\\]/.test(s))return null;
  if(/^\/shopnest-demo\/[\w.-]+\.(png|jpe?g|webp|avif|gif)$/i.test(s))return s;
  if(!/^https:\/\//i.test(s))return null;
  try{
    const url=new URL(s);
    return url.hostname&&!url.username&&!url.password?url.href:null;
  }catch{return null;}
};
