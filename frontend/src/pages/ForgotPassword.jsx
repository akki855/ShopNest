import React,{useContext,useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {AuthContext} from '../context/AuthContext';
import '../styles/auth.css';
import './recovery.css';

export default function ForgotPassword(){
  const {logout}=useContext(AuthContext);
  const [step,setStep]=useState(0);
  const [email,setEmail]=useState('');
  const [code,setCode]=useState('');
  const [ticket,setTicket]=useState('');
  const [pass,setPass]=useState('');
  const [repeat,setRepeat]=useState('');
  const [visible,show]=useState(false);
  const [wait,setWait]=useState(0);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  useEffect(()=>{
    if(!wait)return;
    const t=setTimeout(()=>setWait(wait-1),1000);
    return ()=>clearTimeout(t);
  },[wait]);

  async function send(stage){
    if(busy)return;
    setError('');
    if(stage===2&&pass!==repeat){setError('Passwords do not match.');return;}
    const body={email:email.trim()};
    if(stage===1)body.code=code;
    if(stage===2){body.ticket=ticket;body.password=pass;}
    setBusy(true);
    try{
      const response=await fetch('/api/auth/recovery/'+['request','verify','complete'][stage],{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
      });
      const data=await response.json();
      if(!response.ok){setError(data.message||'Please try again.');return;}
      if(stage===0){setWait(60);setCode('');}
      if(stage===1){setTicket(data.ticket);setCode('');}
      if(stage===2){setTicket('');setPass('');setRepeat('');logout();}
      setStep(stage+1);
    }catch{setError('Could not reach ShopNest. Check the server and try again.');}
    finally{setBusy(false);}
  }
  function restart(){
    setStep(0);setTicket('');setCode('');setPass('');setRepeat('');setError('');show(false);
  }
  return <main className="auth-container sn-store sn-recover">
    <form className="auth-form" onSubmit={e=>{e.preventDefault();if(step<3)send(step);}}>
      <small>SHOPNEST · ACCOUNT RECOVERY</small>
      <h2>{['Forgot password?','Check your inbox','New password','Password changed'][step]}</h2>
      {step===0&&<>
        <p>Enter your email exactly as you registered it.</p>
        <label>Email address<input type="email" autoComplete="email" value={email} required maxLength={254} onChange={e=>setEmail(e.target.value)}/></label>
      </>}
      {step===1&&<>
        <p>If an account matches {email}, a code will arrive shortly. Use it within five minutes. You have five attempts.</p>
        <label>Six-digit code<input className="sn-code" inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{6}" maxLength={6} value={code} onChange={e=>setCode(e.target.value.replace(/[^0-9]/g,''))}/></label>
      </>}
      {step===2&&<>
        <p>Use at least 12 characters. Complete this step within five minutes.</p>
        <label>New password<input type={visible?'text':'password'} autoComplete="new-password" minLength={12} required value={pass} onChange={e=>setPass(e.target.value)}/></label>
        <label>Confirm password<input type={visible?'text':'password'} autoComplete="new-password" required value={repeat} onChange={e=>setRepeat(e.target.value)}/></label>
        <button type="button" onClick={()=>show(!visible)}>{visible?'Hide':'Show'} passwords</button>
      </>}
      {step===3&&<p>Sign in again using your new password.</p>}
      {error&&<div role="alert">{error}</div>}
      {step<3&&<button className="btn" disabled={busy} type="submit">{busy?'Please wait…':['Send code','Verify code','Change password'][step]}</button>}
      {step===1&&<button type="button" disabled={busy||wait>0} onClick={()=>send(0)}>{wait?'Resend in '+wait+'s':'Resend code'}</button>}
      {(step===1||step===2)&&<button type="button" disabled={busy} onClick={restart}>Start again</button>}
      <Link to="/login">← Back to login</Link>
    </form>
  </main>;
}
