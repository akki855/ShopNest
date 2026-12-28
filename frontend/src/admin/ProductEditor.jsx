import CategoryField from './CategoryField';
import category from '../category';
import React,{useContext,useState,useEffect} from 'react';
import {Link,Navigate,useParams,useNavigate} from 'react-router-dom';
import {AuthContext} from '../context/AuthContext';
import imagePath from './imagePath';
import './productEditor.css';

export default function ProductEditor({editing=false}){
  const {user}=useContext(AuthContext);
  const {id}=useParams();
  const canEdit=user?.role==='admin'&&user.token;
  if(!canEdit)return <Navigate to="/" replace/>;
  return <Editor key={editing?id:'new'} token={user.token} id={editing?id:null}/>;
}
function Editor({token,id}){
  const go=useNavigate();
  const endpoint='/api/products'+(id?'/'+encodeURIComponent(id):'');
  const [form,setForm]=useState({name:'',category:'',price:'',stock:'',description:'',imageUrl:''});
  const [initial,setInitial]=useState('');
  const [ready,setReady]=useState(!id);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [broken,setBroken]=useState('');
  const preview=imagePath(form.imageUrl);
  useEffect(()=>{
    if(!id)return;
    const c=new AbortController();
    fetch(endpoint,{signal:c.signal}).then(async r=>{
      if(!r.ok)throw Error('Could not load this product.');
      const p=await r.json();
      if(c.signal.aborted)return;
      setInitial(p.imageUrl||'');
      setForm({name:p.name,category:p.category,price:p.price,stock:p.stock,description:p.description||'',imageUrl:p.imageUrl||''});
      setReady(true);
    }).catch(e=>{if(!c.signal.aborted)setError(e.message);});
    return ()=>c.abort();
  },[id,endpoint]);
  function field(k){
    return {value:form[k],onChange:e=>setForm({...form,[k]:e.target.value})};
  }
  async function save(e){
    e.preventDefault();
    if(busy||!ready)return;
    if(!category(form.category))return setError('Choose a category or enter a name.');
    const body={...form,category:category(form.category),price:Number(form.price),stock:Number(form.stock)};
    if(id&&(initial===form.imageUrl||!form.imageUrl.trim()))delete body.imageUrl;
    else if(!preview)return setError('Use a direct HTTPS link or a bundled image path.');
    setBusy(true);setError('');
    try{
      const r=await fetch(endpoint,{method:id?'PUT':'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(body)});
      if(!r.ok)throw Error((await r.json().catch(()=>({}))).message||'Unable to save product.');
      go('/admin/products');
    }catch(err){setError(err.message);setBusy(false);}
  }
  return <main className="sn-store sn-editor">
    <Link to="/admin/products">← Manage products</Link>
    <h2>{id?'Edit product':'Add product'}</h2>
    {!ready&&!error&&<p>Loading product…</p>}
    <form onSubmit={save}>
      <fieldset disabled={busy||!ready}>
        <label>Product name<input required {...field('name')}/></label>
        <CategoryField value={form.category} onChange={category=>setForm(prev=>({...prev,category}))}/>
        <label>Price (₹)<input required type="number" min="0" step="0.01" {...field('price')}/></label>
        <label>Stock<input required type="number" min="0" step="1" {...field('stock')}/></label>
        <label>Description<textarea required rows="4" {...field('description')}/></label>
        <label>Image link or local path<input required={!id} maxLength={2048} placeholder="https://… or /shopnest-demo/99.webp" {...field('imageUrl')}/></label>
        {id&&<small>Leave blank to keep the current image.</small>}
        {preview&&broken!==preview&&<img key={preview} alt="Product preview" referrerPolicy="no-referrer" src={preview} onError={()=>setBroken(preview)}/>}
        {preview&&broken===preview&&<p role="status">Preview unavailable. Check the image link before saving.</p>}
        {error&&<p role="alert">{error}</p>}
        <button className="sn-action" type="submit">{busy?'Saving…':id?'Save changes':'Add product'}</button>
      </fieldset>
    </form>
  </main>;
}

// PREVIOUS VERSION - category management
// import React,{useContext,useState,useEffect} from 'react';
// import {Link,Navigate,useParams,useNavigate} from 'react-router-dom';
// import {AuthContext} from '../context/AuthContext';
// import imagePath from './imagePath';
// import './productEditor.css';
// 
// export default function ProductEditor({editing=false}){
//   const {user}=useContext(AuthContext);
//   const {id}=useParams();
//   const canEdit=user?.role==='admin'&&user.token;
//   if(!canEdit)return <Navigate to="/" replace/>;
//   return <Editor key={editing?id:'new'} token={user.token} id={editing?id:null}/>;
// }
// function Editor({token,id}){
//   const go=useNavigate();
//   const endpoint='/api/products'+(id?'/'+encodeURIComponent(id):'');
//   const [form,setForm]=useState({name:'',category:'',price:'',stock:'',description:'',imageUrl:''});
//   const [initial,setInitial]=useState('');
//   const [ready,setReady]=useState(!id);
//   const [busy,setBusy]=useState(false);
//   const [error,setError]=useState('');
//   const [broken,setBroken]=useState('');
//   const preview=imagePath(form.imageUrl);
//   useEffect(()=>{
//     if(!id)return;
//     const c=new AbortController();
//     fetch(endpoint,{signal:c.signal}).then(async r=>{
//       if(!r.ok)throw Error('Could not load this product.');
//       const p=await r.json();
//       if(c.signal.aborted)return;
//       setInitial(p.imageUrl||'');
//       setForm({name:p.name,category:p.category,price:p.price,stock:p.stock,description:p.description||'',imageUrl:p.imageUrl||''});
//       setReady(true);
//     }).catch(e=>{if(!c.signal.aborted)setError(e.message);});
//     return ()=>c.abort();
//   },[id,endpoint]);
//   function field(k){
//     return {value:form[k],onChange:e=>setForm({...form,[k]:e.target.value})};
//   }
//   async function save(e){
//     e.preventDefault();
//     if(busy||!ready)return;
//     const body={...form,price:Number(form.price),stock:Number(form.stock)};
//     if(id&&(initial===form.imageUrl||!form.imageUrl.trim()))delete body.imageUrl;
//     else if(!preview)return setError('Use a direct HTTPS link or a bundled image path.');
//     setBusy(true);setError('');
//     try{
//       const r=await fetch(endpoint,{method:id?'PUT':'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(body)});
//       if(!r.ok)throw Error((await r.json().catch(()=>({}))).message||'Unable to save product.');
//       go('/admin/products');
//     }catch(err){setError(err.message);setBusy(false);}
//   }
//   return <main className="sn-store sn-editor">
//     <Link to="/admin/products">← Manage products</Link>
//     <h2>{id?'Edit product':'Add product'}</h2>
//     {!ready&&!error&&<p>Loading product…</p>}
//     <form onSubmit={save}>
//       <fieldset disabled={busy||!ready}>
//         <label>Product name<input required {...field('name')}/></label>
//         <label>Category<input required {...field('category')}/></label>
//         <label>Price (₹)<input required type="number" min="0" step="0.01" {...field('price')}/></label>
//         <label>Stock<input required type="number" min="0" step="1" {...field('stock')}/></label>
//         <label>Description<textarea required rows="4" {...field('description')}/></label>
//         <label>Image link or local path<input required={!id} maxLength={2048} placeholder="https://… or /shopnest-demo/99.webp" {...field('imageUrl')}/></label>
//         {id&&<small>Leave blank to keep the current image.</small>}
//         {preview&&broken!==preview&&<img key={preview} alt="Product preview" referrerPolicy="no-referrer" src={preview} onError={()=>setBroken(preview)}/>}
//         {preview&&broken===preview&&<p role="status">Preview unavailable. Check the image link before saving.</p>}
//         {error&&<p role="alert">{error}</p>}
//         <button className="sn-action" type="submit">{busy?'Saving…':id?'Save changes':'Add product'}</button>
//       </fieldset>
//     </form>
//   </main>;
// }
// 
