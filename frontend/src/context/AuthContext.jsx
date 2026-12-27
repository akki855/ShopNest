// SHOPNEST NAV SYNC
import React, { createContext, useState } from 'react';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(
    localStorage.getItem('userInfo') ? JSON.parse(localStorage.getItem('userInfo')) : null
  );

  const token=user?.token;
  React.useEffect(()=>{
    if(!token)return;
    let active=true;
    let current;
    async function sync(){
      if(document.hidden||!active)return;
      current?.abort();
      const controller=new AbortController();
      current=controller;
      const timeout=setTimeout(()=>controller.abort(),10000);
      try{
        const r=await fetch('/api/auth/me',{
          cache:'no-store',signal:controller.signal,
          headers:{Authorization:'Bearer '+token}
        });
        const data=r.ok?await r.json():null;
        if(!active||controller.signal.aborted)return;
        const stored=JSON.parse(localStorage.getItem('userInfo')||'null');
        if(stored?.token!==token)return;
        if(r.status===401){
          localStorage.removeItem('userInfo');
          setUser(null);
          return;
        }
        if(!data||String(stored._id||stored.id)!==String(data._id)||
          !['user','admin'].includes(data.role))return;
        if(stored.role!==data.role){
          const next={...stored,role:data.role};
          localStorage.setItem('userInfo',JSON.stringify(next));
          setUser(next);
        }
      }catch{ /* Leave the session intact on network failures. */ }
      finally{clearTimeout(timeout);}
    }
    sync();
    window.addEventListener('focus',sync);
    const timer=setInterval(sync,60000);
    return ()=>{
      active=false;
      current?.abort();
      clearInterval(timer);
      window.removeEventListener('focus',sync);
    };
  },[token]);

  const login = (userData) => {
    setUser(userData);
    localStorage.setItem('userInfo', JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('userInfo');
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

// PREVIOUS VERSION
// import React, { createContext, useState } from 'react';
// 
// export const AuthContext = createContext();
// 
// export const AuthProvider = ({ children }) => {
//   const [user, setUser] = useState(
//     localStorage.getItem('userInfo') ? JSON.parse(localStorage.getItem('userInfo')) : null
//   );
// 
//   const login = (userData) => {
//     setUser(userData);
//     localStorage.setItem('userInfo', JSON.stringify(userData));
//   };
// 
//   const logout = () => {
//     setUser(null);
//     localStorage.removeItem('userInfo');
//   };
// 
//   return (
//     <AuthContext.Provider value={{ user, login, logout }}>
//       {children}
//     </AuthContext.Provider>
//   );
// };
// 