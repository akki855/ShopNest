// SHOPNEST CHECKOUT V1
const express = require('express');
const {  getMyOrders, getOrders, updateOrderStatus } = require('../controllers/orderController');
const { protect } = require('../middleware/authMiddleware');
const { admin } = require('../middleware/adminMiddleware');

const router = express.Router();

router.route('/').post(protect, (req,res)=>res.status(410).json({message:'Use checkout to place orders.'})).get(protect, admin, getOrders);
router.route('/myorders').get(protect, getMyOrders);
router.route('/:id/status').put(protect, admin, updateOrderStatus);

module.exports = router;

// PREVIOUS VERSION
// const express = require('express');
// const { addOrderItems, getMyOrders, getOrders, updateOrderStatus } = require('../controllers/orderController');
// const { protect } = require('../middleware/authMiddleware');
// const { admin } = require('../middleware/adminMiddleware');
// 
// const router = express.Router();
// 
// router.route('/').post(protect, addOrderItems).get(protect, admin, getOrders);
// router.route('/myorders').get(protect, getMyOrders);
// router.route('/:id/status').put(protect, admin, updateOrderStatus);
// 
// module.exports = router;
// 