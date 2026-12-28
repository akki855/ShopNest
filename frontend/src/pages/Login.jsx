import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import '../styles/auth.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError('');

    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: email.trim(),
          password
        })
      });

      if (res.status === 429) {
        setError('Too many login attempts. Please try again later.');
        return;
      }

      if (res.status >= 500) {
        setError('Server is temporarily unavailable. Please try again.');
        return;
      }

      if (!res.ok) {
        setError('Incorrect email or password. Please try again.');
        return;
      }

      const data = await res.json();

      if (!data.token) {
        setError('Unable to start your session. Please try again.');
        return;
      }

      await login(data);
      navigate('/', { replace: true });

    } catch {
      setError('Unable to connect to the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <form
        onSubmit={handleSubmit}
        className="auth-form"
        noValidate
        onChange={() => setError('')}
      >
        <h2>Welcome Back</h2>

        {error && (
          <div
            role="alert"
            style={{
              background: 'rgba(239,68,68,0.12)',
              border: '1px solid rgba(239,68,68,0.4)',
              borderLeft: '4px solid #ef4444',
              color: '#f87171',
              padding: '14px',
              borderRadius: '10px',
              fontSize: '14px',
              lineHeight: '1.5'
            }}
          >
            {error}
          </div>
        )}

        <input
          type="email"
          placeholder="Email Address"
          autoComplete="email"
          value={email}
          disabled={loading}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <div style={{ position: 'relative' }}>
          <input
            type={showPassword ? 'text' : 'password'}
            placeholder="Password"
            autoComplete="current-password"
            value={password}
            disabled={loading}
            onChange={(e) => setPassword(e.target.value)}
            style={{
              width: '100%',
              paddingRight: '70px',
              boxSizing: 'border-box'
            }}
            required
          />

          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            style={{
              position: 'absolute',
              right: '15px',
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'transparent',
              border: 'none',
              color: '#f97316',
              cursor: 'pointer',
              fontSize: '13px',
              fontWeight: '600',
              width: 'auto',
              padding: 0
            }}
          >
            {showPassword ? 'Hide' : 'Show'}
          </button>
        </div>

        <Link
          to="/forgot-password"
          style={{
            textAlign: 'right',
            color: '#f97316',
            fontSize: '14px',
            textDecoration: 'none'
          }}
        >
          Forgot password?
        </Link>

        <button
          type="submit"
          className="btn"
          disabled={loading}
          style={{
            opacity: loading ? 0.7 : 1,
            cursor: loading ? 'wait' : 'pointer'
          }}
        >
          {loading ? 'Signing in...' : 'Login'}
        </button>

        <p>
          Don't have an account?{' '}
          <Link to="/register">Register</Link>
        </p>
      </form>
    </div>
  );
};

export default Login;


// import React, { useState, useContext } from 'react';
// import { useNavigate, Link } from 'react-router-dom';
// import { AuthContext } from '../context/AuthContext';
// import '../styles/auth.css';

// const Login = () => {
//   const [email, setEmail] = useState('');
//   const [password, setPassword] = useState('');
//   const { login } = useContext(AuthContext);
//   const navigate = useNavigate();

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     try {
//       const res = await fetch('/api/auth/login', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ email, password })
//       });
//       const data = await res.json();
//       if (res.ok) {
//         login(data);
//         navigate('/');
//       } else {
//         alert(data.message);
//       }
//     } catch (error) {
//       console.error(error);
//     }
//   };

//   return (
//     <div className="auth-container">
//       <form onSubmit={handleSubmit} className="auth-form">
//         <h2>Login</h2>
//         <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
//         <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
//         <Link to="/forgot-password">Forgot password?</Link>
//         <button type="submit" className="btn">Login</button>
//         <p>Don't have an account? <Link to="/register">Register</Link></p>
//       </form>
//     </div>
//   );
// };

// export default Login;

// // PREVIOUS VERSION - before password recovery
// // import React, { useState, useContext } from 'react';
// // import { useNavigate, Link } from 'react-router-dom';
// // import { AuthContext } from '../context/AuthContext';
// // import '../styles/auth.css';
// // 
// // const Login = () => {
// //   const [email, setEmail] = useState('');
// //   const [password, setPassword] = useState('');
// //   const { login } = useContext(AuthContext);
// //   const navigate = useNavigate();
// // 
// //   const handleSubmit = async (e) => {
// //     e.preventDefault();
// //     try {
// //       const res = await fetch('/api/auth/login', {
// //         method: 'POST',
// //         headers: { 'Content-Type': 'application/json' },
// //         body: JSON.stringify({ email, password })
// //       });
// //       const data = await res.json();
// //       if (res.ok) {
// //         login(data);
// //         navigate('/');
// //       } else {
// //         alert(data.message);
// //       }
// //     } catch (error) {
// //       console.error(error);
// //     }
// //   };
// // 
// //   return (
// //     <div className="auth-container">
// //       <form onSubmit={handleSubmit} className="auth-form">
// //         <h2>Login</h2>
// //         <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
// //         <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
// //         <button type="submit" className="btn">Login</button>
// //         <p>Don't have an account? <Link to="/register">Register</Link></p>
// //       </form>
// //     </div>
// //   );
// // };
// // 
// // export default Login;
// // 