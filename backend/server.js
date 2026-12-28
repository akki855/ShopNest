const express = require('express');
const dotenv = require('dotenv');
const security = require('./middleware/security');
const connectDB = require('./config/db');
const path = require('path');

//dotenv.config();
//connectDB();
dotenv.config();
const app = express();

security.configure(app, express);

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/payment', require('./routes/paymentRoutes'));
app.use('/api/analytics', require('./routes/analyticsRoutes'));

security.fallback(app);

// Serve frontend in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../frontend/build')));
  
  app.use((req, res) => {
    res.sendFile(path.resolve(__dirname, '../frontend/build/index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.send('ShopNest API is running in Development mode...');
  });
}

app.use(security.errors);
const PORT = process.env.PORT || 5000;
async function startServer() {
  if (!process.env.JWT_SECRET || !process.env.MONGO_URI) throw Error('Missing configuration');
  await connectDB();
  app.listen(PORT, () => console.log('Server running on port ' + PORT));
}
startServer().catch(() => {
  console.error('Startup failed. Check the database and environment settings.');
  process.exitCode = 1;
});
