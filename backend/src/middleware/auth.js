const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { query } = require('../config/db');

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Authentication required. Please log in.' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, config.jwt.secret);

    const users = await query(
      'SELECT id, name, email, role, status, phone, expertise_domain, organization_name FROM users WHERE id = ? LIMIT 1',
      [decoded.id]
    );

    if (!users.length) {
      return res.status(401).json({ message: 'Account no longer exists.' });
    }

    const user = users[0];
    if (user.status !== 'active') {
      return res.status(403).json({
        message: `Account is currently ${user.status}. Contact administrator for assistance.`,
      });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Session expired. Please log in again.' });
    }
    return res.status(401).json({ message: 'Invalid authentication token.' });
  }
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Access denied. This action requires one of these roles: ${allowedRoles.join(', ')}.`,
      });
    }
    next();
  };
}

module.exports = {
  authenticate,
  authorizeRoles,
};
