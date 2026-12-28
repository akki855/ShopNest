// SHOPNEST REVIEWS V1
const {enrich}=require('../routes/verifiedReviews');
const Product = require('../models/Product');
const imagePath=require('./imagePath');

const getProducts = async (req, res) => {
  try {
    const products = await Product.find({});
    res.json(await enrich(products));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (product) {
      res.json((await enrich([product]))[0]);
    } else {
      res.status(404).json({ message: 'Product not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createProduct = async (req, res) => {
  try {
    const { name, description, price, category, stock } = req.body;
    const imageUrl=imagePath(req.body.imageUrl);
    if(!imageUrl)return res.status(400).json({message:'Enter an HTTPS image URL or a bundled image path.'});
    const product = new Product({
      name, description, price, category, stock, imageUrl
    });
    const createdProduct = await product.save();
    res.status(201).json(createdProduct);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateProduct = async (req, res) => {
  try {
    const { name, description, price, category, stock } = req.body;
    const product = await Product.findById(req.params.id);
    if (product) {
      product.name = name || product.name;
      product.description = description || product.description;
      product.price = price ?? product.price;
      product.category = category || product.category;
      product.stock = stock ?? product.stock;

      if(req.body.imageUrl!==undefined&&req.body.imageUrl!==''){
        const url=imagePath(req.body.imageUrl);
        if(!url)return res.status(400).json({message:'Invalid product image link.'});
        product.imageUrl=url;
      }
      const updatedProduct = await product.save();
      res.json(updatedProduct);
    } else {
      res.status(404).json({ message: 'Product not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (product) {
      await product.deleteOne();
      res.json({ message: 'Product removed' });
    } else {
      res.status(404).json({ message: 'Product not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getProducts, getProductById, createProduct, updateProduct, deleteProduct };

// PREVIOUS VERSION - product image uploads
// // SHOPNEST REVIEWS V1
// const {enrich}=require('../routes/verifiedReviews');
// const Product = require('../models/Product');
// const cloudinary = require('../config/cloudinary');
// 
// const getProducts = async (req, res) => {
//   try {
//     const products = await Product.find({});
//     res.json(await enrich(products));
//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// };
// 
// const getProductById = async (req, res) => {
//   try {
//     const product = await Product.findById(req.params.id);
//     if (product) {
//       res.json((await enrich([product]))[0]);
//     } else {
//       res.status(404).json({ message: 'Product not found' });
//     }
//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// };
// 
// const createProduct = async (req, res) => {
//   try {
//     const { name, description, price, category, stock } = req.body;
//     let imageUrl = '';
//     if (req.file) {
//       const result = await cloudinary.uploader.upload(req.file.path);
//       imageUrl = result.secure_url;
//     }
//     const product = new Product({
//       name, description, price, category, stock, imageUrl
//     });
//     const createdProduct = await product.save();
//     res.status(201).json(createdProduct);
//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// };
// 
// const updateProduct = async (req, res) => {
//   try {
//     const { name, description, price, category, stock } = req.body;
//     const product = await Product.findById(req.params.id);
//     if (product) {
//       product.name = name || product.name;
//       product.description = description || product.description;
//       product.price = price || product.price;
//       product.category = category || product.category;
//       product.stock = stock || product.stock;
// 
//       if (req.file) {
//         const result = await cloudinary.uploader.upload(req.file.path);
//         product.imageUrl = result.secure_url;
//       }
//       const updatedProduct = await product.save();
//       res.json(updatedProduct);
//     } else {
//       res.status(404).json({ message: 'Product not found' });
//     }
//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// };
// 
// const deleteProduct = async (req, res) => {
//   try {
//     const product = await Product.findById(req.params.id);
//     if (product) {
//       await product.deleteOne();
//       res.json({ message: 'Product removed' });
//     } else {
//       res.status(404).json({ message: 'Product not found' });
//     }
//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// };
// 
// module.exports = { getProducts, getProductById, createProduct, updateProduct, deleteProduct };
// 
// // PREVIOUS VERSION
// // const Product = require('../models/Product');
// // const cloudinary = require('../config/cloudinary');
// //
// // const getProducts = async (req, res) => {
// //   try {
// //     const products = await Product.find({});
// //     res.json(products);
// //   } catch (error) {
// //     res.status(500).json({ message: error.message });
// //   }
// // };
// //
// // const getProductById = async (req, res) => {
// //   try {
// //     const product = await Product.findById(req.params.id);
// //     if (product) {
// //       res.json(product);
// //     } else {
// //       res.status(404).json({ message: 'Product not found' });
// //     }
// //   } catch (error) {
// //     res.status(500).json({ message: error.message });
// //   }
// // };
// //
// // const createProduct = async (req, res) => {
// //   try {
// //     const { name, description, price, category, stock } = req.body;
// //     let imageUrl = '';
// //     if (req.file) {
// //       const result = await cloudinary.uploader.upload(req.file.path);
// //       imageUrl = result.secure_url;
// //     }
// //     const product = new Product({
// //       name, description, price, category, stock, imageUrl
// //     });
// //     const createdProduct = await product.save();
// //     res.status(201).json(createdProduct);
// //   } catch (error) {
// //     res.status(500).json({ message: error.message });
// //   }
// // };
// //
// // const updateProduct = async (req, res) => {
// //   try {
// //     const { name, description, price, category, stock } = req.body;
// //     const product = await Product.findById(req.params.id);
// //     if (product) {
// //       product.name = name || product.name;
// //       product.description = description || product.description;
// //       product.price = price || product.price;
// //       product.category = category || product.category;
// //       product.stock = stock || product.stock;
// //
// //       if (req.file) {
// //         const result = await cloudinary.uploader.upload(req.file.path);
// //         product.imageUrl = result.secure_url;
// //       }
// //       const updatedProduct = await product.save();
// //       res.json(updatedProduct);
// //     } else {
// //       res.status(404).json({ message: 'Product not found' });
// //     }
// //   } catch (error) {
// //     res.status(500).json({ message: error.message });
// //   }
// // };
// //
// // const deleteProduct = async (req, res) => {
// //   try {
// //     const product = await Product.findById(req.params.id);
// //     if (product) {
// //       await product.deleteOne();
// //       res.json({ message: 'Product removed' });
// //     } else {
// //       res.status(404).json({ message: 'Product not found' });
// //     }
// //   } catch (error) {
// //     res.status(500).json({ message: error.message });
// //   }
// // };
// //
// // module.exports = { getProducts, getProductById, createProduct, updateProduct, deleteProduct };
// //
