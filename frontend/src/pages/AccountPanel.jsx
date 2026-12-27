// SHOPNEST REVIEWS V1
import React,{useContext,useEffect,useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {AuthContext} from '../context/AuthContext';
import './accountPanel.css';

function rotatePhoto(photo){
  const bytes=atob(photo);
  let out='';
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const start=((127-x)*128+y)*3;
    out+=bytes.slice(start,start+3);
  }
  return btoa(out);
}
function picture(encoded){
  if(!encoded||encoded.length!==65536)return '';
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d');
  const pixels=ctx.createImageData(128,128);
  const bytes=atob(encoded);
  for(let i=0,j=0;i<pixels.data.length;i+=4){
    for(let c=0;c<3;c++)pixels.data[i+c]=bytes.charCodeAt(j++);
    pixels.data[i+3]=255;
  }
  ctx.putImageData(pixels,0,0);
  return canvas.toDataURL();
}
async function resize(file){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024)
    throw Error('Select a JPG, PNG or WebP file up to 5 MB.');
  const img=await createImageBitmap(file);
  try{
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=128;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='white';ctx.fillRect(0,0,128,128);
    const side=Math.min(img.width,img.height);
    ctx.drawImage(img,(img.width-side)/2,(img.height-side)/2,side,side,0,0,128,128);
    const data=ctx.getImageData(0,0,128,128).data;
    let bytes='';
    for(let i=0;i<data.length;i+=4)bytes+=String.fromCharCode(data[i],data[i+1],data[i+2]);
    return btoa(bytes);
  }finally{img.close();}
}
async function request(token,method='GET',body){
  const r=await fetch('/api/auth/account'+(method==='POST'?'/password':''),{
    method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)
  });
  const data=await r.json().catch(()=>({}));
  if(!r.ok)throw Error(data.message||'Could not update your account. Check your connection and sign in again.');
  return data;
}
export default function AccountPanel(){
  const {user,login,logout}=useContext(AuthContext);
  const go=useNavigate();
  const [saved,setSaved]=useState(null);
  const [name,setName]=useState('');
  const [photo,setPhoto]=useState('');
  const [tab,setTab]=useState('');
  const [busy,setBusy]=useState(false);
  const [note,setNote]=useState('');
  const [show,setShow]=useState(false);
  const token=user.token;
  useEffect(()=>{
    let live=true;
    request(token).then(data=>{if(live)setSaved(data);}).catch(()=>{if(live)setNote('Could not load account settings. Refresh to retry.');});
    return ()=>{live=false;};
  },[token]);
  function exit(){logout();go('/login',{replace:true});}
  function open(which){
    setNote('');setShow(false);setName(saved.name);setPhoto(saved.photo);setTab(which);
  }
  async function upload(e){
    const file=e.target.files[0];e.target.value='';
    if(!file)return;
    setBusy(true);setNote('');
    try{setPhoto(await resize(file));}catch(err){setNote(err.message);}
    finally{setBusy(false);}
  }
  async function submit(e){
    e.preventDefault();
    const form=new FormData(e.currentTarget);
    setBusy(true);setNote('');
    try{
      if(tab==='password'){
        const password=form.get('password');
        if(password!==form.get('confirm'))throw Error('New passwords do not match.');
        await request(token,'POST',{current:form.get('current'),password});
        window.alert('Password changed. Please sign in again.');
        exit();return;
      }
      const data=await request(token,'PATCH',{name,photo:photo===saved.photo?undefined:photo});
      setSaved(data);setTab('');setNote('Profile saved.');
      if(JSON.parse(localStorage.getItem('userInfo')||'null')?.token===token)login({...user,name:data.name});
    }catch(err){setNote(err.message);}
    finally{setBusy(false);}
  }
  const display=saved?.name||user.name;
  const preview=React.useMemo(()=>picture(tab==='edit'?photo:saved?.photo),[tab,photo,saved]);
  return <header className="sn-settings">
    {preview?<img className="sn-avatar" src={preview} alt="Profile"/>:<span className="sn-avatar">{display.trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase()}</span>}
    <div><small>{user.role==='admin'?'Administrator':'Customer'}</small><h1>{display}</h1><p>{user.email}</p></div>
    <button onClick={exit} disabled={busy}>Log out</button>
    {saved&&!tab&&<nav><button onClick={()=>open('edit')}>Edit profile</button>
      <button onClick={()=>open('password')}>Change password</button></nav>}
    {tab&&<form onSubmit={submit}>
      <fieldset disabled={busy}>
        {tab==='edit'?<>
          <label>Display name<input value={name} required maxLength={60} onChange={e=>setName(e.target.value)}/></label>
          <label>Profile photo · up to 5 MB<input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload}/></label>
          {photo&&<button type="button" onClick={()=>setPhoto(rotatePhoto(photo))}>Rotate 90° ↻</button>}
          {photo&&<button type="button" onClick={()=>setPhoto('')}>Remove photo</button>}
        </>:<>
          {['current','password','confirm'].map((key,i)=><label key={key}>
            {['Current password','New password · 12 or more characters','Confirm new password'][i]}
            <input type={show?'text':'password'} name={key} required autoComplete={i?'new-password':'current-password'} minLength={i?12:1}/>
          </label>)}
          <button type="button" onClick={()=>setShow(!show)}>{show?'Hide':'Show'} passwords</button>
          <p>Changing your password signs you out on all devices.</p>
        </>}
        <nav><button type="submit">{busy?'Working…':tab==='edit'?'Save changes':'Update password'}</button>
        <button type="button" onClick={()=>open('')}>Cancel</button></nav>
      </fieldset>
    </form>}
    {note&&<p role="status">{note}</p>}
  </header>;
}

// PREVIOUS VERSION
// import React,{useContext,useEffect,useState} from 'react';
// import {useNavigate} from 'react-router-dom';
// import {AuthContext} from '../context/AuthContext';
// import './accountPanel.css';
// 
// function picture(encoded){
//   if(!encoded||encoded.length!==65536)return '';
//   const canvas=document.createElement('canvas');
//   canvas.width=canvas.height=128;
//   const ctx=canvas.getContext('2d');
//   const pixels=ctx.createImageData(128,128);
//   const bytes=atob(encoded);
//   for(let i=0,j=0;i<pixels.data.length;i+=4){
//     for(let c=0;c<3;c++)pixels.data[i+c]=bytes.charCodeAt(j++);
//     pixels.data[i+3]=255;
//   }
//   ctx.putImageData(pixels,0,0);
//   return canvas.toDataURL();
// }
// async function resize(file){
//   if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024)
//     throw Error('Select a JPG, PNG or WebP file up to 5 MB.');
//   const img=await createImageBitmap(file);
//   try{
//     const canvas=document.createElement('canvas');
//     canvas.width=canvas.height=128;
//     const ctx=canvas.getContext('2d');
//     ctx.fillStyle='white';ctx.fillRect(0,0,128,128);
//     const side=Math.min(img.width,img.height);
//     ctx.drawImage(img,(img.width-side)/2,(img.height-side)/2,side,side,0,0,128,128);
//     const data=ctx.getImageData(0,0,128,128).data;
//     let bytes='';
//     for(let i=0;i<data.length;i+=4)bytes+=String.fromCharCode(data[i],data[i+1],data[i+2]);
//     return btoa(bytes);
//   }finally{img.close();}
// }
// async function request(token,method='GET',body){
//   const r=await fetch('/api/auth/account'+(method==='POST'?'/password':''),{
//     method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)
//   });
//   const data=await r.json().catch(()=>({}));
//   if(!r.ok)throw Error(data.message||'Could not update your account. Check your connection and sign in again.');
//   return data;
// }
// export default function AccountPanel(){
//   const {user,login,logout}=useContext(AuthContext);
//   const go=useNavigate();
//   const [saved,setSaved]=useState(null);
//   const [name,setName]=useState('');
//   const [photo,setPhoto]=useState('');
//   const [tab,setTab]=useState('');
//   const [busy,setBusy]=useState(false);
//   const [note,setNote]=useState('');
//   const [show,setShow]=useState(false);
//   const token=user.token;
//   useEffect(()=>{
//     let live=true;
//     request(token).then(data=>{if(live)setSaved(data);}).catch(()=>{if(live)setNote('Could not load account settings. Refresh to retry.');});
//     return ()=>{live=false;};
//   },[token]);
//   function exit(){logout();go('/login',{replace:true});}
//   function open(which){
//     setNote('');setShow(false);setName(saved.name);setPhoto(saved.photo);setTab(which);
//   }
//   async function upload(e){
//     const file=e.target.files[0];e.target.value='';
//     if(!file)return;
//     setBusy(true);setNote('');
//     try{setPhoto(await resize(file));}catch(err){setNote(err.message);}
//     finally{setBusy(false);}
//   }
//   async function submit(e){
//     e.preventDefault();
//     const form=new FormData(e.currentTarget);
//     setBusy(true);setNote('');
//     try{
//       if(tab==='password'){
//         const password=form.get('password');
//         if(password!==form.get('confirm'))throw Error('New passwords do not match.');
//         await request(token,'POST',{current:form.get('current'),password});
//         window.alert('Password changed. Please sign in again.');
//         exit();return;
//       }
//       const data=await request(token,'PATCH',{name,photo:photo===saved.photo?undefined:photo});
//       setSaved(data);setTab('');setNote('Profile saved.');
//       if(JSON.parse(localStorage.getItem('userInfo')||'null')?.token===token)login({...user,name:data.name});
//     }catch(err){setNote(err.message);}
//     finally{setBusy(false);}
//   }
//   const display=saved?.name||user.name;
//   const preview=React.useMemo(()=>picture(tab==='edit'?photo:saved?.photo),[tab,photo,saved]);
//   return <header className="sn-settings">
//     {preview?<img className="sn-avatar" src={preview} alt="Profile"/>:<span className="sn-avatar">{display.trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase()}</span>}
//     <div><small>{user.role==='admin'?'Administrator':'Customer'}</small><h1>{display}</h1><p>{user.email}</p></div>
//     <button onClick={exit} disabled={busy}>Log out</button>
//     {saved&&!tab&&<nav><button onClick={()=>open('edit')}>Edit profile</button>
//       <button onClick={()=>open('password')}>Change password</button></nav>}
//     {tab&&<form onSubmit={submit}>
//       <fieldset disabled={busy}>
//         {tab==='edit'?<>
//           <label>Display name<input value={name} required maxLength={60} onChange={e=>setName(e.target.value)}/></label>
//           <label>Profile photo · up to 5 MB<input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload}/></label>
//           {photo&&<button type="button" onClick={()=>setPhoto('')}>Remove photo</button>}
//         </>:<>
//           {['current','password','confirm'].map((key,i)=><label key={key}>
//             {['Current password','New password · 12 or more characters','Confirm new password'][i]}
//             <input type={show?'text':'password'} name={key} required autoComplete={i?'new-password':'current-password'} minLength={i?12:1}/>
//           </label>)}
//           <button type="button" onClick={()=>setShow(!show)}>{show?'Hide':'Show'} passwords</button>
//           <p>Changing your password signs you out on all devices.</p>
//         </>}
//         <nav><button type="submit">{busy?'Working…':tab==='edit'?'Save changes':'Update password'}</button>
//         <button type="button" onClick={()=>open('')}>Cancel</button></nav>
//       </fieldset>
//     </form>}
//     {note&&<p role="status">{note}</p>}
//   </header>;
// }
// 