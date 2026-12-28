const categoryLabel=require('../category');
function productJson(req,res,next){
  if(!req.is('application/json')||!req.body||Array.isArray(req.body))return res.status(415).json({message:'Send JSON with an image URL.'});
  if(req.method==='POST'||Object.hasOwn(req.body,'category')){
    const name=categoryLabel(req.body.category);
    if(!name)return res.status(400).json({message:'Enter a category name.'});
    req.body.category=name;
  }
  next();
}
// SHOPNEST REVIEWS V1
const express = require('express');
const { getProducts, getProductById, createProduct, updateProduct, deleteProduct } = require('../controllers/productController');
const { protect } = require('../middleware/authMiddleware');
const { admin } = require('../middleware/adminMiddleware');



const router = express.Router();
router.use('/reviews',require('./verifiedReviews').router);

router.route('/').get(getProducts).post(protect, admin, productJson, createProduct);
router.route('/:id').get(getProductById).put(protect, admin, productJson, updateProduct).delete(protect, admin, deleteProduct);

module.exports = router;

// PREVIOUS VERSION - category management
// function productJson(req,res,next){
//   if(!req.is('application/json')||!req.body||Array.isArray(req.body))return res.status(415).json({message:'Send JSON with an image URL.'});
//   next();
// }
// // SHOPNEST REVIEWS V1
// const express = require('express');
// const { getProducts, getProductById, createProduct, updateProduct, deleteProduct } = require('../controllers/productController');
// const { protect } = require('../middleware/authMiddleware');
// const { admin } = require('../middleware/adminMiddleware');
// 
// 
// 
// const router = express.Router();
// router.use('/reviews',require('./verifiedReviews').router);
// 
// router.route('/').get(getProducts).post(protect, admin, productJson, createProduct);
// router.route('/:id').get(getProductById).put(protect, admin, productJson, updateProduct).delete(protect, admin, deleteProduct);
// 
// module.exports = router;
// 
// // PREVIOUS VERSION - product image uploads
// // // SHOPNEST REVIEWS V1
// // const express = require('express');
// // const { getProducts, getProductById, createProduct, updateProduct, deleteProduct } = require('../controllers/productController');
// // const { protect } = require('../middleware/authMiddleware');
// // const { admin } = require('../middleware/adminMiddleware');
// // const multer = require('multer');
// // const upload = multer({ dest: 'uploads/' });
// //
// // const router = express.Router();
// // router.use('/reviews',require('./verifiedReviews').router);
// //
// // router.route('/').get(getProducts).post(protect, admin, upload.single('image'), createProduct);
// // router.route('/:id').get(getProductById).put(protect, admin, upload.single('image'), updateProduct).delete(protect, admin, deleteProduct);
// //
// // module.exports = router;
// //
// // // PREVIOUS VERSION
// // // const express = require('express');
// // // const { getProducts, getProductById, createProduct, updateProduct, deleteProduct } = require('../controllers/productController');
// // // const { protect } = require('../middleware/authMiddleware');
// // // const { admin } = require('../middleware/adminMiddleware');
// // // const multer = require('multer');
// // // const upload = multer({ dest: 'uploads/' });
// // //
// // // const router = express.Router();
// // //
// // // router.route('/').get(getProducts).post(protect, admin, upload.single('image'), createProduct);
// // // router.route('/:id').get(getProductById).put(protect, admin, upload.single('image'), updateProduct).delete(protect, admin, deleteProduct);
// // //
// // // module.exports = router;
// // //
// 
