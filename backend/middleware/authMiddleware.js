const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function protect(req,res,next){
  const token=req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1];
  const reject=()=>res.status(401).json({message:'Please sign in again.'});
  if(!token)return reject();
  let payload;
  try{payload=jwt.verify(token,process.env.JWT_SECRET,{algorithms:['HS256']});}
  catch{return reject();}
  try{
    const user=await User.findById(payload.id).select('-password +sessionVersion');
    if(!user||(payload.version??0)!==(user.sessionVersion??0))return reject();
    req.user=user;
  }catch{return res.status(503).json({message:'Account lookup unavailable.'});}
  return next();
}
module.exports={protect};

// PREVIOUS VERSION - before password recovery
// const jwt = require('jsonwebtoken');
// const User = require('../models/User');
// 
// const protect = async (req, res, next) => {
//   let token;
//   if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
//     try {
//       token = req.headers.authorization.split(' ')[1];
//       const decoded = jwt.verify(token, process.env.JWT_SECRET);
//       req.user = await User.findById(decoded.id).select('-password');
//       next();
//     } catch (error) {
//       res.status(401).json({ message: 'Not authorized, token failed' });
//     }
//   }
// 
//   if (!token) {
//     res.status(401).json({ message: 'Not authorized, no token' });
//   }
// };
// 
// module.exports = { protect };
// 