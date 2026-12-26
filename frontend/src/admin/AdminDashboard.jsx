import React, {
  useState,
  useEffect,
  useContext
} from 'react';

import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import '../styles/adminDashboard.css';

const AdminDashboard = () => {
  const { user } = useContext(AuthContext);

  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    if (!user) {
      navigate('/login', { replace: true });
      return;
    }

    if (user.role !== 'admin') {
      navigate('/', { replace: true });
      return;
    }

    const controller = new AbortController();

    let active = true;
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 15000);

    const fetchStats = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await fetch('/api/analytics', {
          headers: {
            Authorization: `Bearer ${user.token}`
          },
          signal: controller.signal
        });

        if (!active) return;

        if (response.status === 401) {
          throw new Error(
            'Your session may have expired. Please log in again.'
          );
        }

        if (response.status === 403) {
          throw new Error('Admin access is required.');
        }

        if (!response.ok) {
          throw new Error(
            `Unable to load dashboard. Error ${response.status}`
          );
        }

        const data = await response.json();

        if (!active) return;

        if (
          !Array.isArray(data?.recentOrders) ||
          !Number.isFinite(data?.totalOrderValue)
        ) {
          throw new Error(
            'Unexpected dashboard data. Check the analytics API.'
          );
        }

        setStats(data);
        setLastUpdated(new Date());

      } catch (err) {
        if (!active) return;

        console.error('Dashboard error:', err);

        if (timedOut) {
          setError('Request timed out. Please try again.');
        } else {
          setError(err.message || 'Unable to load dashboard.');
        }

      } finally {
        clearTimeout(timer);

        if (active) {
          setLoading(false);
        }
      }
    };

    fetchStats();

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };

  }, [user, navigate, refresh]);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2
    }).format(amount);
  };

  const refreshDashboard = () => {
    setRefresh((prev) => prev + 1);
  };

  if (!user || user.role !== 'admin') {
    return null;
  }

  const cards = stats ? [
    {
      title: 'Total Orders',
      value: stats.totalOrders,
      icon: '📦',
      color: '#f97316'
    },
    {
      title: 'Total Products',
      value: stats.totalProducts,
      icon: '🛍️',
      color: '#38bdf8'
    },
    {
      title: 'Total Customers',
      value: stats.totalUsers,
      icon: '👥',
      color: '#a78bfa'
    },
    {
      title: 'Total Order Value',
      value: formatCurrency(stats.totalOrderValue),
      icon: '₹',
      color: '#22c55e'
    },
    {
      title: 'Pending Orders',
      value: stats.pendingOrders,
      icon: '⏳',
      color: '#facc15'
    },
    {
      title: 'Shipped Orders',
      value: stats.shippedOrders,
      icon: '🚚',
      color: '#60a5fa'
    },
    {
      title: 'Delivered Orders',
      value: stats.deliveredOrders,
      icon: '✅',
      color: '#4ade80'
    },
    {
      title: 'Low Stock',
      value: stats.lowStockProducts,
      icon: '⚠️',
      color: '#fb923c'
    },
    {
      title: 'Out of Stock',
      value: stats.outOfStockProducts,
      icon: '🚫',
      color: '#f87171'
    }
  ] : [];

  return (
    <div className="admin-dashboard">

      <div className="admin-heading">

        <div>
          <h1>Admin Dashboard</h1>

          <p>
            Welcome back, <strong>{user.name}</strong>
          </p>

          {lastUpdated && (
            <small>
              Last updated at{' '}
              {lastUpdated.toLocaleTimeString('en-IN')}
            </small>
          )}
        </div>

        <button
          className="admin-refresh"
          onClick={refreshDashboard}
          disabled={loading}
        >
          {loading ? 'Refreshing...' : '↻ Refresh'}
        </button>

      </div>

      {loading && !stats && (
        <div className="admin-loading" role="status">
          <div className="admin-spinner"></div>
          <p>Loading dashboard...</p>
        </div>
      )}

      {error && (
        <div className="admin-error" role="alert">
          <p>{error}</p>

          {stats && (
            <p>Showing previously loaded statistics.</p>
          )}

          <button
            onClick={refreshDashboard}
            disabled={loading}
          >
            Try Again
          </button>
        </div>
      )}

      {stats && (
        <>
          <div className="admin-stats-grid">

            {cards.map((card) => (
              <div
                className="admin-stat-card"
                key={card.title}
              >
                <div className="admin-card-header">

                  <span>{card.title}</span>

                  <span
                    className="admin-card-icon"
                    aria-hidden="true"
                  >
                    {card.icon}
                  </span>

                </div>

                <h2 style={{ color: card.color }}>
                  {card.value}
                </h2>

              </div>
            ))}

          </div>

          <div className="admin-section">

            <div className="admin-section-header">

              <h2>Recent Orders</h2>

              <button
                className="admin-view-all"
                onClick={() => navigate('/admin/orders')}
              >
                View All →
              </button>

            </div>

            {stats.recentOrders.length === 0 ? (

              <p className="admin-empty">
                No orders have been placed yet.
              </p>

            ) : (

              <div className="admin-table-wrapper">

                <table className="admin-table">

                  <thead>
                    <tr>
                      <th>Order ID</th>
                      <th>Customer</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>

                  <tbody>

                    {stats.recentOrders.map((order) => (

                      <tr key={order._id}>

                        <td>
                          #{order._id.slice(-6).toUpperCase()}
                        </td>

                        <td>
                          {order.userId?.name || 'Unknown User'}
                        </td>

                        <td>
                          {formatCurrency(order.totalAmount)}
                        </td>

                        <td>
                          <span
                            className={
                              'admin-status ' +
                              (order.status || '').toLowerCase()
                            }
                          >
                            {order.status}
                          </span>
                        </td>

                        <td>
                          {new Date(
                            order.createdAt
                          ).toLocaleDateString('en-IN')}
                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>
            )}

          </div>
        </>
      )}

      <div className="admin-section">

        <h2>Administrative Controls</h2>

        <div className="admin-action-grid">

          <button
            onClick={() => navigate('/admin/add-product')}
          >
            + Add Product
          </button>

          <button
            onClick={() => navigate('/admin/products')}
          >
            📦 Manage Products
          </button>

          <button
            onClick={() => navigate('/admin/orders')}
          >
            🚚 Manage Orders
          </button>

          <button
            onClick={() => navigate('/admin/users')}
          >
            👥 Manage Users
          </button>

        </div>

      </div>

    </div>
  );
};

export default AdminDashboard;





// import React, { useEffect, useState, useContext } from 'react';
// import { AuthContext } from '../context/AuthContext';
// import { useNavigate } from 'react-router-dom';

// const AdminDashboard = () => {
//   const { user } = useContext(AuthContext);
//   const navigate = useNavigate();
//   const [stats, setStats] = useState(null);

//   useEffect(() => {
//     if (!user || user.role !== 'admin') {
//       navigate('/');
//       return;
//     }

//     const fetchStats = async () => {
//       try {
//         const res = await fetch('/api/analytics', {
//           headers: { Authorization: `Bearer ${user.token}` }
//         });
//         const data = await res.json();
//         if (res.ok) {
//           setStats(data);
//         } else {
//           if (res.status === 401) {
//             navigate('/login');
//           }
//           setStats({ totalOrders: 0, totalProducts: 0, totalUsers: 0, totalRevenue: 0 });
//         }
//       } catch (error) {
//         console.error(error);
//       }
//     };
//     fetchStats();
//   }, [user, navigate]);

//   const cardStyle = {
//     padding: '25px',
//     background: '#18181b',
//     border: '1px solid rgba(255, 255, 255, 0.05)',
//     borderRadius: '12px',
//     boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
//     textAlign: 'center',
//     display: 'flex',
//     flexDirection: 'column',
//     justifyContent: 'center',
//     gap: '10px'
//   };

//   const numberStyle = {
//     fontSize: '2.5rem',
//     fontWeight: '700',
//     color: '#f97316'
//   };

//   return (
//     <div style={{ padding: '20px', maxWidth: '1000px', margin: '0 auto' }}>
//       <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '5px' }}>
//         <img src="/ShopNestLogo.png" alt="Logo" style={{ height: '40px', width: '40px', borderRadius: '8px', objectFit: 'cover', filter: 'drop-shadow(0 0px 10px rgba(249, 115, 22, 0.3))' }} />
//         <h2 style={{ margin: 0 }}>Admin Dashboard</h2>
//       </div>
//       <p style={{ color: '#a1a1aa', marginBottom: '30px', fontSize: '1.1rem' }}>Welcome back, <span style={{color: '#fff'}}>{user?.name}</span></p>
      
//       {stats ? (
//         <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
//           <div style={cardStyle}>
//             <h4 style={{ color: '#a1a1aa', fontSize: '1rem' }}>Total Orders</h4>
//             <div style={numberStyle}>{stats.totalOrders}</div>
//           </div>
//           <div style={cardStyle}>
//             <h4 style={{ color: '#a1a1aa', fontSize: '1rem' }}>Total Products</h4>
//             <div style={numberStyle}>{stats.totalProducts}</div>
//           </div>
//           <div style={cardStyle}>
//             <h4 style={{ color: '#a1a1aa', fontSize: '1rem' }}>Total Users</h4>
//             <div style={numberStyle}>{stats.totalUsers}</div>
//           </div>
//           <div style={cardStyle}>
//             <h4 style={{ color: '#a1a1aa', fontSize: '1rem' }}>Total Revenue</h4>
//             <div style={numberStyle}>₹{stats.totalRevenue.toFixed(2)}</div>
//           </div>
//         </div>
//       ) : (
//         <div style={{ textAlign: 'center', margin: '50px 0', color: '#f97316' }}>Loading metrics...</div>
//       )}

//       <div style={{ marginTop: '40px', padding: '30px', background: '#18181b', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
//         <h3 style={{ marginBottom: '25px', color: '#f97316' }}>Administrative Controls</h3>
//         <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
//           <button className="btn" onClick={() => navigate('/admin/add-product')}>+ Add Product</button>
//           <button className="btn" onClick={() => navigate('/admin/products')} style={{ background: '#3f3f46' }}>📦 Manage Products</button>
//           <button className="btn" onClick={() => navigate('/admin/orders')} style={{ background: '#3f3f46' }}>🚚 Manage Orders</button>
//           <button className="btn" onClick={() => navigate('/admin/users')} style={{ background: '#3f3f46' }}>👥 Users Directory</button>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default AdminDashboard;
