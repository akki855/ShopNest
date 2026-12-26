// import React from 'react';

// const About = () => {
//   const containerStyle = {
//     maxWidth: '900px',
//     margin: '0 auto',
//     padding: '40px',
//     background: '#18181b',
//     borderRadius: '16px',
//     border: '1px solid rgba(255, 255, 255, 0.05)',
//     boxShadow: '0 10px 40px rgba(0,0,0,0.5)',
//     textAlign: 'center'
//   };

//   const socialBtnStyle = {
//     display: 'inline-block',
//     margin: '10px',
//     padding: '10px 20px',
//     background: '#27272a',
//     color: '#fff',
//     borderRadius: '8px',
//     textDecoration: 'none',
//     transition: 'all 0.3s ease',
//     border: '1px solid rgba(255, 255, 255, 0.1)'
//   };

//   return (
//     <div style={containerStyle}>
//       <img
//         src="/dp.jpg"
//         alt="@theshivanshvasu"
//         style={{ width: '180px', height: '180px', borderRadius: '50%', objectFit: 'cover', border: '4px solid #f97316', marginBottom: '20px', boxShadow: '0 4px 20px rgba(249, 115, 22, 0.4)' }}
//       />
//       <h2 style={{ fontSize: '2.5rem', marginBottom: '10px', color: '#fff' }}>About Me</h2>
//       <h3 style={{ fontSize: '1.5rem', color: '#f97316', marginBottom: '15px' }}>Shivansh Vasu (@theshivanshvasu)</h3>

//       <p style={{ color: '#a1a1aa', fontSize: '1.2rem', lineHeight: '1.8', maxWidth: '600px', margin: '0 auto 30px auto' }}>
//         <strong>Join the community and grow together!</strong> Welcome to my platform where we build, deploy, and scale highly engineered systems.
//       </p>

//       <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '10px', marginTop: '20px' }}>
//         <a href="https://theshivanshvasu.com" target="_blank" rel="noreferrer" style={socialBtnStyle}>🌐 Website</a>
//         <a href="https://youtube.com/@shivanshvasu" target="_blank" rel="noreferrer" style={{ ...socialBtnStyle, background: 'rgba(239, 68, 68, 0.2)', borderColor: '#ef4444', color: '#ef4444' }}>📺 YouTube</a>
//         <a href="https://instagram.com/theshivanshvasuofficial" target="_blank" rel="noreferrer" style={{ ...socialBtnStyle, background: 'rgba(236, 72, 153, 0.2)', borderColor: '#ec4899', color: '#ec4899' }}>📸 Instagram</a>
//         <a href="https://www.linkedin.com/in/theshivanshvasu" target="_blank" rel="noreferrer" style={{ ...socialBtnStyle, background: 'rgba(59, 130, 246, 0.2)', borderColor: '#3b82f6', color: '#3b82f6' }}>💼 LinkedIn</a>
//         <a href="https://x.com/theshivanshvasu" target="_blank" rel="noreferrer" style={socialBtnStyle}>✖️ X (Twitter)</a>
//         <a href="https://whatsapp.com/channel/0029VbAWGE5ICVfcjjKTAS0B" target="_blank" rel="noreferrer" style={{ ...socialBtnStyle, background: 'rgba(16, 185, 129, 0.2)', borderColor: '#10b981', color: '#10b981' }}>💬 WhatsApp</a>
//         <a href="https://linktr.ee/shivanshvasu" target="_blank" rel="noreferrer" style={socialBtnStyle}>🔗 Linktree</a>
//       </div>
//     </div>
//   );
// };

// export default About;




import React from 'react';

const About = () => {
  const containerStyle = {
    maxWidth: '1000px',
    margin: '40px auto',
    padding: '40px 24px',
    background: '#18181b',
    borderRadius: '16px',
    border: '1px solid rgba(255,255,255,0.08)',
    boxShadow: '0 10px 40px rgba(0,0,0,0.3)',
    color: '#fff',
    textAlign: 'center'
  };

  const cardStyle = {
    background: '#27272a',
    padding: '24px',
    borderRadius: '12px',
    border: '1px solid rgba(255,255,255,0.08)'
  };

  return (
    <div style={containerStyle}>
      <div style={{ fontSize: '55px', marginBottom: '10px' }}>
        🛍️
      </div>

      <h1 style={{ fontSize: '2.5rem', marginBottom: '12px' }}>
        About <span style={{ color: '#f97316' }}>ShopNest</span>
      </h1>

      <p style={{
        color: '#d4d4d8',
        fontSize: '1.1rem',
        lineHeight: '1.8',
        maxWidth: '750px',
        margin: '0 auto 30px'
      }}>
        Welcome to ShopNest, your destination for convenient online
        shopping. We bring a variety of products together in one place
        so you can explore your options and shop with ease.
      </p>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '20px',
        margin: '30px 0'
      }}>
        <div style={cardStyle}>
          <div style={{ fontSize: '32px' }}>🎯</div>
          <h3>Our Mission</h3>
          <p style={{ color: '#a1a1aa', lineHeight: '1.7' }}>
            To make online shopping simple, convenient, and enjoyable
            through an easy-to-use shopping experience.
          </p>
        </div>

        <div style={cardStyle}>
          <div style={{ fontSize: '32px' }}>🛒</div>
          <h3>Our Products</h3>
          <p style={{ color: '#a1a1aa', lineHeight: '1.7' }}>
            Explore a range of products, discover items you love,
            and manage your cart in one convenient place.
          </p>
        </div>

        <div style={cardStyle}>
          <div style={{ fontSize: '32px' }}>💡</div>
          <h3>Our Promise</h3>
          <p style={{ color: '#a1a1aa', lineHeight: '1.7' }}>
            We aim to provide a smooth browsing experience,
            clear product information, and a convenient checkout.
          </p>
        </div>
      </div>

      <div style={{
        marginTop: '35px',
        padding: '24px',
        borderTop: '1px solid #3f3f46'
      }}>
        <h2 style={{ color: '#f97316' }}>Why ShopNest?</h2>
        <p style={{
          color: '#a1a1aa',
          fontSize: '1rem',
          lineHeight: '1.8',
          maxWidth: '700px',
          margin: '0 auto'
        }}>
          ShopNest is designed to bring essential e-commerce features
          together, including product browsing, cart management,
          user accounts, and an easy shopping journey.
        </p>
      </div>
    </div>
  );
};

export default About;