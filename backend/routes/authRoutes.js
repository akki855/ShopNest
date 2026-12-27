// ACCOUNT PANEL V1
// SHOPNEST NAV SYNC
const express = require('express');
const { registerUser, loginUser, getUsers } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { admin } = require('../middleware/adminMiddleware');
const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/users', protect, admin, getUsers);

router.use('/recovery', require('./passwordRecovery'));

router.get('/me', protect, (req,res)=>{
  res.set('Cache-Control','no-store');
  const {_id,role}=req.user;
  res.json({_id,role});
});

router.use('/account',protect,require('./accountRoutes'));
module.exports = router;

// PREVIOUS VERSION
// // SHOPNEST NAV SYNC
// const express = require('express');
// const { registerUser, loginUser, getUsers } = require('../controllers/authController');
// const { protect } = require('../middleware/authMiddleware');
// const { admin } = require('../middleware/adminMiddleware');
// const router = express.Router();
// 
// router.post('/register', registerUser);
// router.post('/login', loginUser);
// router.get('/users', protect, admin, getUsers);
// 
// router.use('/recovery', require('./passwordRecovery'));
// 
// router.get('/me', protect, (req,res)=>{
//   res.set('Cache-Control','no-store');
//   const {_id,role}=req.user;
//   res.json({_id,role});
// });
// 
// module.exports = router;
// 
// // PREVIOUS VERSION
// // const express = require('express');
// // const { registerUser, loginUser, getUsers } = require('../controllers/authController');
// // const { protect } = require('../middleware/authMiddleware');
// // const { admin } = require('../middleware/adminMiddleware');
// // const router = express.Router();
// // 
// // router.post('/register', registerUser);
// // router.post('/login', loginUser);
// // router.get('/users', protect, admin, getUsers);
// // 
// // router.use('/recovery', require('./passwordRecovery'));
// // 
// // module.exports = router;
// // 
// // // PREVIOUS VERSION - before password recovery
// // // const express = require('express');
// // // const { registerUser, loginUser, getUsers } = require('../controllers/authController');
// // // const { protect } = require('../middleware/authMiddleware');
// // // const { admin } = require('../middleware/adminMiddleware');
// // // const router = express.Router();
// // // 
// // // router.post('/register', registerUser);
// // // router.post('/login', loginUser);
// // // router.get('/users', protect, admin, getUsers);
// // // 
// // // module.exports = router;
// // // 