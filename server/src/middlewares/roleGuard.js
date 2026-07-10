const roleGuard = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ 
        error: `Forbidden: Action restricted to roles: [${allowedRoles.join(', ')}]` 
      });
    }

    next();
  };
};

module.exports = roleGuard;
