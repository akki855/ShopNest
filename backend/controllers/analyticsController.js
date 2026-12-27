// SHOPNEST TRACK V1
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');

const getAdminStats = async (req, res) => {
  try {
    const [
      orderSummary,
      totalProducts,
      totalUsers,
      lowStockProducts,
      outOfStockProducts,
      recentOrders
    ] = await Promise.all([

      Order.aggregate([
        {
          $group: {
            _id: null,

            totalOrders: {
              $sum: 1
            },

            totalOrderValue: {
              $sum: { $cond: [{ $eq: ['$status','Cancelled'] }, 0, '$totalAmount'] }
            },

            pendingOrders: {
              $sum: {
                $cond: [
                  { $eq: ['$status', 'Pending'] },
                  1,
                  0
                ]
              }
            },

            shippedOrders: {
              $sum: {
                $cond: [
                  { $eq: ['$status', 'Shipped'] },
                  1,
                  0
                ]
              }
            },

            deliveredOrders: {
              $sum: {
                $cond: [
                  { $eq: ['$status', 'Delivered'] },
                  1,
                  0
                ]
              }
            }
          }
        }
      ]),

      Product.countDocuments({}),

      User.countDocuments({
        role: 'user'
      }),

      Product.countDocuments({
        stock: {
          $gt: 0,
          $lte: 5
        }
      }),

      Product.countDocuments({
        stock: {
          $lte: 0
        }
      }),

      Order.find({})
        .select('userId totalAmount status createdAt')
        .populate('userId', 'name')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean()

    ]);

    const stats = orderSummary[0] || {};

    res.status(200).json({
      totalOrders: stats.totalOrders || 0,

      totalProducts,

      totalUsers,

      totalOrderValue: stats.totalOrderValue || 0,

      pendingOrders: stats.pendingOrders || 0,

      shippedOrders: stats.shippedOrders || 0,

      deliveredOrders: stats.deliveredOrders || 0,

      lowStockProducts,

      outOfStockProducts,

      recentOrders
    });

  } catch (error) {
    console.error('Analytics Error:', error.message);

    res.status(500).json({
      message: 'Unable to fetch dashboard statistics'
    });
  }
};

module.exports = {
  getAdminStats
};

// const Order = require('../models/Order');
// const Product = require('../models/Product');
// const User = require('../models/User');

// const getAdminStats = async (req, res) => {
//   try {
//     const totalOrders = await Order.countDocuments({});
//     const totalProducts = await Product.countDocuments({});
//     const totalUsers = await User.countDocuments({ role: 'user' });

//     const orders = await Order.find({});
//     const totalRevenue = orders.reduce((acc, item) => acc + item.totalAmount, 0);

//     res.json({ totalOrders, totalProducts, totalUsers, totalRevenue });
//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// };

// module.exports = { getAdminStats };

// PREVIOUS VERSION
// const Order = require('../models/Order');
// const Product = require('../models/Product');
// const User = require('../models/User');
// 
// const getAdminStats = async (req, res) => {
//   try {
//     const [
//       orderSummary,
//       totalProducts,
//       totalUsers,
//       lowStockProducts,
//       outOfStockProducts,
//       recentOrders
//     ] = await Promise.all([
// 
//       Order.aggregate([
//         {
//           $group: {
//             _id: null,
// 
//             totalOrders: {
//               $sum: 1
//             },
// 
//             totalOrderValue: {
//               $sum: '$totalAmount'
//             },
// 
//             pendingOrders: {
//               $sum: {
//                 $cond: [
//                   { $eq: ['$status', 'Pending'] },
//                   1,
//                   0
//                 ]
//               }
//             },
// 
//             shippedOrders: {
//               $sum: {
//                 $cond: [
//                   { $eq: ['$status', 'Shipped'] },
//                   1,
//                   0
//                 ]
//               }
//             },
// 
//             deliveredOrders: {
//               $sum: {
//                 $cond: [
//                   { $eq: ['$status', 'Delivered'] },
//                   1,
//                   0
//                 ]
//               }
//             }
//           }
//         }
//       ]),
// 
//       Product.countDocuments({}),
// 
//       User.countDocuments({
//         role: 'user'
//       }),
// 
//       Product.countDocuments({
//         stock: {
//           $gt: 0,
//           $lte: 5
//         }
//       }),
// 
//       Product.countDocuments({
//         stock: {
//           $lte: 0
//         }
//       }),
// 
//       Order.find({})
//         .select('userId totalAmount status createdAt')
//         .populate('userId', 'name')
//         .sort({ createdAt: -1 })
//         .limit(5)
//         .lean()
// 
//     ]);
// 
//     const stats = orderSummary[0] || {};
// 
//     res.status(200).json({
//       totalOrders: stats.totalOrders || 0,
// 
//       totalProducts,
// 
//       totalUsers,
// 
//       totalOrderValue: stats.totalOrderValue || 0,
// 
//       pendingOrders: stats.pendingOrders || 0,
// 
//       shippedOrders: stats.shippedOrders || 0,
// 
//       deliveredOrders: stats.deliveredOrders || 0,
// 
//       lowStockProducts,
// 
//       outOfStockProducts,
// 
//       recentOrders
//     });
// 
//   } catch (error) {
//     console.error('Analytics Error:', error.message);
// 
//     res.status(500).json({
//       message: 'Unable to fetch dashboard statistics'
//     });
//   }
// };
// 
// module.exports = {
//   getAdminStats
// };
// 
// // const Order = require('../models/Order');
// // const Product = require('../models/Product');
// // const User = require('../models/User');
// 
// // const getAdminStats = async (req, res) => {
// //   try {
// //     const totalOrders = await Order.countDocuments({});
// //     const totalProducts = await Product.countDocuments({});
// //     const totalUsers = await User.countDocuments({ role: 'user' });
// 
// //     const orders = await Order.find({});
// //     const totalRevenue = orders.reduce((acc, item) => acc + item.totalAmount, 0);
// 
// //     res.json({ totalOrders, totalProducts, totalUsers, totalRevenue });
// //   } catch (error) {
// //     res.status(500).json({ message: error.message });
// //   }
// // };
// 
// // module.exports = { getAdminStats };
// 