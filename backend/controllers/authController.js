const User = require('../models/User');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const sendEmail = require('../utils/sendEmail');

const generateToken = (id,version=0) => {
  return jwt.sign({ id, version }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    if (typeof password !== 'string' || password.trim().length < 12 || Buffer.byteLength(password) > 72)
      return res.status(400).json({message:'Use at least 12 characters and at most 72 UTF-8 bytes.'});
    if (typeof name !== 'string' || !name.trim() || name.length > 120 || typeof email !== 'string' || email.length > 254)
      return res.status(400).json({message:'Check your name and email.'});
    
    if(typeof email!=='string'||typeof name!=='string'||typeof password!=='string'||
      !/^[-a-zA-Z0-9_.+]+@[a-zA-Z0-9.-]+\.[A-Za-z]{2,}$/.test(email))
      return res.status(400).json({message:'Please check the registration fields.'});
    const userExists = await User.findOne({ email });
    if (userExists) return res.status(400).json({ message: 'Unable to register. Check your details or sign in.' });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({ name, email, password: hashedPassword });
    if (user) {
      
      const message = '<h2>Welcome to ShopNest!</h2><p>Your account has been created.</p>';

      await sendEmail({
        email: user.email,
        subject: 'Welcome to ShopNest',
        message
      });

      res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id,user.sessionVersion)
      });
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Account request failed. Please try again.' });
  }
};

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if(typeof email!=='string'||typeof password!=='string')return res.status(400).json({message:'Invalid input.'});
    const user = await User.findOne({ email }).select('+sessionVersion');

    if (user && (await bcrypt.compare(password, user.password))) {
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id,user.sessionVersion)
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Account request failed. Please try again.' });
  }
};

const getUsers = async (req, res) => {
  try {
    const users = await User.find({}).select('name email role createdAt updatedAt profileImageUrl');
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Account request failed. Please try again.' });
  }
};

module.exports = { registerUser, loginUser, getUsers };

// PREVIOUS VERSION - before password recovery
// const User = require('../models/User');
// const jwt = require('jsonwebtoken');
// const bcrypt = require('bcryptjs');
// const sendEmail = require('../utils/sendEmail');
// 
// const generateToken = (id) => {
//   return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
// };
// 
// const registerUser = async (req, res) => {
//   try {
//     const { name, email, password } = req.body;
//     
//     const userExists = await User.findOne({ email });
//     if (userExists) return res.status(400).json({ message: 'User already exists' });
// 
//     const salt = await bcrypt.genSalt(10);
//     const hashedPassword = await bcrypt.hash(password, salt);
// 
//     const user = await User.create({ name, email, password: hashedPassword });
//     if (user) {
//       
//       // Generate a mock OTP
//       const otp = Math.floor(100000 + Math.random() * 900000);
//       
//       // Send Welcome / OTP Email
//       const message = `
//         <h2>Welcome to ShopNest, ${name}!</h2>
//         <p>Thank you for registering on our platform.</p>
//         <p>Your one-time verification/discount OTP is: <strong>${otp}</strong></p>
//       `;
// 
//       await sendEmail({
//         email: user.email,
//         subject: 'Welcome to ShopNest - Your OTP',
//         message
//       });
// 
//       res.status(201).json({
//         _id: user._id,
//         name: user.name,
//         email: user.email,
//         role: user.role,
//         token: generateToken(user._id)
//       });
//     } else {
//       res.status(400).json({ message: 'Invalid user data' });
//     }
//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// };
// 
// const loginUser = async (req, res) => {
//   try {
//     const { email, password } = req.body;
//     const user = await User.findOne({ email });
// 
//     if (user && (await bcrypt.compare(password, user.password))) {
//       res.json({
//         _id: user._id,
//         name: user.name,
//         email: user.email,
//         role: user.role,
//         token: generateToken(user._id)
//       });
//     } else {
//       res.status(401).json({ message: 'Invalid email or password' });
//     }
//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// };
// 
// const getUsers = async (req, res) => {
//   try {
//     const users = await User.find({}).select('-password');
//     res.json(users);
//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// };
// 
// module.exports = { registerUser, loginUser, getUsers };
// 