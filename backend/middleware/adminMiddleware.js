const admin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(req.user ? 403 : 401).json({ message: 'Not authorized as an admin' });
  }
};

module.exports = { admin };
