const jwt = require('jsonwebtoken');
exports.authGuard = (req, res, next) => {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return res.status(401).json({ success: false, message: 'Authentication token required' });
  try { const decoded = jwt.verify(token, process.env.JWT_SECRET); req.user = { id: decoded.id, role: decoded.role }; next(); }
  catch { return res.status(401).json({ success: false, message: 'Invalid or expired token' }); }
};
exports.authorize = (...roles) => (req, res, next) => roles.includes(req.user.role) ? next() : res.status(403).json({ success: false, message: 'Forbidden' });
