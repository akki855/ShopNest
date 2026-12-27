// ACCOUNT PANEL V1
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  sessionVersion: {type:Number,default:0,select:false},
  resetAfter: {type:Date,select:false},
  resetHash: {type:String,select:false},
  resetExpires: {type:Date,select:false},
  resetLeft: {type:Number,select:false},
  resetGrant: {type:String,select:false},
  grantExpires: {type:Date,select:false},
  avatarPixels: {type:String,select:false},
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);

// PREVIOUS VERSION
// const mongoose = require('mongoose');
// 
// const userSchema = new mongoose.Schema({
//   name: { type: String, required: true },
//   email: { type: String, required: true, unique: true },
//   password: { type: String, required: true },
//   sessionVersion: {type:Number,default:0,select:false},
//   resetAfter: {type:Date,select:false},
//   resetHash: {type:String,select:false},
//   resetExpires: {type:Date,select:false},
//   resetLeft: {type:Number,select:false},
//   resetGrant: {type:String,select:false},
//   grantExpires: {type:Date,select:false},
//   role: { type: String, enum: ['user', 'admin'], default: 'user' },
// }, { timestamps: true });
// 
// module.exports = mongoose.model('User', userSchema);
// 
// // PREVIOUS VERSION - before password recovery
// // const mongoose = require('mongoose');
// // 
// // const userSchema = new mongoose.Schema({
// //   name: { type: String, required: true },
// //   email: { type: String, required: true, unique: true },
// //   password: { type: String, required: true },
// //   role: { type: String, enum: ['user', 'admin'], default: 'user' },
// // }, { timestamps: true });
// // 
// // module.exports = mongoose.model('User', userSchema);
// // 