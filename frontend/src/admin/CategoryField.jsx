import React,{useState,useEffect} from 'react';
import category from '../category';
const create='__new_option__';
export default function CategoryField({value,onChange}){
  const [adding,add]=useState(false);
  const [list,update]=useState([]);
  const [message,show]=useState('Loading categories…');
  const [attempt,retry]=useState(0);
  useEffect(()=>{
    const c=new AbortController();
    const timer=setTimeout(()=>c.abort(),12000);
    let active=true;
    show('Loading categories…');
    fetch('/api/products',{signal:c.signal}).then(async r=>{
      if(!r.ok)throw Error();
      const data=await r.json();
      const names=data.map(p=>category(p.category)).filter(Boolean);
      if(active){update([...new Set(names)]);show('');}
    }).catch(()=>{if(active)show('Categories unavailable.');}).finally(()=>clearTimeout(timer));
    return ()=>{active=false;clearTimeout(timer);c.abort();};
  },[attempt]);
  const name=category(value);
  const options=[...new Set([...list,...(!adding&&name?[name]:[])])].sort((a,b)=>a.localeCompare(b));
  const selected=adding?create:name?'cat:'+name:'';
  return <div>
    <label>Category
      <select required value={selected} onChange={e=>{
        const key=e.target.value;
        add(key===create);
        onChange(key.startsWith('cat:')?key.slice(4):'');
      }} style={{width:'100%',padding:'12px',border:'1px solid var(--sn-line)',borderRadius:'10px',background:'var(--sn-bg)',color:'var(--sn-text)',font:'inherit'}}>
        <option value="" disabled>Select a category</option>
        {options.map(s=><option key={s} value={'cat:'+s}>{s}</option>)}
        <option value={create}>+ Add new category</option>
      </select>
    </label>
    {message&&<small role="status">{message} {message==='Categories unavailable.'&&<button type="button" onClick={()=>retry(n=>n+1)}>Retry</button>}</small>}
    {adding&&<label style={{marginTop:12}}>New category
      <input required value={value} placeholder="Example: Home Decor" onChange={e=>onChange(e.target.value)}/>
      {name&&<small aria-live="polite">{list.includes(name)?'Uses existing category':'Will save as'} · {name}</small>}
    </label>}
  </div>;
}
