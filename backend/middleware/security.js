'use strict';
const helmet = require('helmet');
const cors = require('cors');
const { rateLimit } = require('express-rate-limit');
const { createHash } = require('node:crypto');

function limit(limit, extra = {}) {
  return rateLimit({
    windowMs: 15 * 60 * 1000, limit, standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message: 'Too many attempts. Please try again later.' },
    ...extra
  });
}

function configure(app, express, env = process.env) {
  const live = env.NODE_ENV === 'production';
  // Only use this on Render behind its ingress, with no direct public Node port.
  if (live && env.RENDER === 'true') app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet({
    strictTransportSecurity: live ? { maxAge: 15552000, includeSubDomains: false } : false,
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    contentSecurityPolicy: live ? {
      directives: {
        defaultSrc: ["'self'"], objectSrc: ["'none'"], baseUri: ["'self'"],
        frameAncestors: ["'none'"], frameSrc: ["'self'", 'https://*.razorpay.com'],
        scriptSrc: ["'self'", 'https://checkout.razorpay.com'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'],
        connectSrc: ["'self'", 'https:'], formAction: ["'self'"]
      }
    } : false
  }));
  const origins = live ? [] : ['http://localhost:3000','http://127.0.0.1:3000'];
  if (env.FRONTEND_URL) {
    const url = new URL(env.FRONTEND_URL);
    if (live && url.protocol !== 'https:') throw Error('Use an HTTPS FRONTEND_URL in production.');
    origins.push(url.origin);
  }
  app.use(cors({ origin: origins, credentials: true }));
  app.use('/api', (req,res,next) => { res.set('Cache-Control','no-store'); next(); });
  app.use(express.json({ limit: '100kb' }));
  const failed = { skipSuccessfulRequests: true };
  const account = () => limit(10, { ...failed, keyGenerator(req) {
    const email = req.body?.email;
    return createHash('sha256').update(typeof email === 'string' ? email.trim().toLowerCase() : '').digest('hex');
  }});
  app.post('/api/auth/login', limit(40,failed), account());
  app.post('/api/auth/register', limit(10));
  app.post('/api/auth/account/password', limit(15,failed));
}
function fallback(app) {
  app.use('/api', (req,res) => res.status(404).json({message:'API route not found.'}));
}
function errors(err,req,res,next) {
  if (res.headersSent) return next(err);
  const status = [400,401,403,404,409,413,415,422,429].includes(err.status) ? err.status : 500;
  res.status(status).json({message:status === 413 ? 'Request too large.' :
    status === 500 ? 'Request failed. Please try again.' : 'Request rejected.'});
}
module.exports = { configure, fallback, errors };
