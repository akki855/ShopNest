import React, { useContext, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import '../styles/auth.css';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  function demo() {
    setEmail(
      'shopnest-' +
      crypto.randomUUID().slice(0, 12) +
      '@example.com'
    );
    setError('');
  }

  async function submit(event) {
    event.preventDefault();

    if (busy) return;

    if (!name.trim()) {
      return setError('Enter your name.');
    }

    if (!/^[a-z0-9_.+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email.trim())) {
      return setError('Enter a valid email address.');
    }

    if (password.trim().length < 6) {
      return setError('Password must contain at least 6 characters.');
    }

    if (new TextEncoder().encode(password).length > 72) {
      return setError('Password is too long. Maximum 72 bytes.');
    }

    setBusy(true);
    setError('');

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password
        })
      });

      if (response.status === 429) {
        return setError(
          'Too many attempts. Please try again later.'
        );
      }

      if (response.status >= 500) {
        return setError(
          'Registration could not be confirmed. Try signing in.'
        );
      }

      if (!response.ok) {
        return setError(
          'Unable to create account. Try another email or sign in.'
        );
      }

      const data = await response.json();

      if (!data.token) {
        return setError('Please sign in to continue.');
      }

      await login(data);
      navigate('/', { replace: true });

    } catch {
      setError(
        'Unable to connect to the server. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-container">
      <form
        className="auth-form"
        onSubmit={submit}
        noValidate
        onChange={() => setError('')}
      >
        <h2>Create Account</h2>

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
          type="text"
          placeholder="Full Name"
          autoComplete="name"
          maxLength={120}
          disabled={busy}
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        <input
          type="email"
          placeholder="Email Address"
          autoComplete="email"
          maxLength={254}
          disabled={busy}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <div style={{ marginTop: '-8px' }}>
          <button
            type="button"
            disabled={busy}
            onClick={demo}
            style={{
              background: 'rgba(249,115,22,0.1)',
              color: '#f97316',
              border: '1px solid #f97316',
              borderRadius: '20px',
              padding: '8px 16px',
              cursor: 'pointer',
              fontSize: '13px',
              fontWeight: '600'
            }}
          >
            Use Demo Email
          </button>

          <small
            style={{
              display: 'block',
              marginTop: '8px',
              opacity: 0.75,
              lineHeight: 1.5
            }}
          >
            Try ShopNest without using your personal email.
            Password recovery is unavailable for demo emails.
          </small>
        </div>

        <input
          type="password"
          placeholder="Password (Min. 6characters)"
          autoComplete="new-password"
          disabled={busy}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <button
          type="submit"
          className="btn"
          disabled={busy}
          style={{
            opacity: busy ? 0.7 : 1,
            cursor: busy ? 'wait' : 'pointer'
          }}
        >
          {busy ? 'Creating Account...' : 'Register'}
        </button>

        <p>
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </form>
    </div>
  );
}


// import React, { useState, useContext } from 'react';
// import { useNavigate, Link } from 'react-router-dom';
// import { AuthContext } from '../context/AuthContext';
// import '../styles/auth.css';

// const Register = () => {
//   const [name, setName] = useState('');
//   const [email, setEmail] = useState('');
//   const [password, setPassword] = useState('');
//   const { login } = useContext(AuthContext);
//   const navigate = useNavigate();

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     try {
//       const res = await fetch('/api/auth/register', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ name, email, password })
//       });
//       const data = await res.json();
//       if (res.ok) {
//         alert('Registration Successful! Please check your email for the Welcome OTP.');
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
//         <h2>Register</h2>
//         <input type="text" placeholder="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
//         <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
//         <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
//         <button type="submit" className="btn">Register</button>
//         <p>Already have an account? <Link to="/login">Login</Link></p>
//       </form>
//     </div>
//   );
// };

// export default Register;
