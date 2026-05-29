'use strict';

function requireAuth(req, res, next) {
  if (!req.session?.userId) {
    if (req.accepts('json') && !req.accepts('html')) {
      const err = new Error('Unauthorized');
      err.status = 401;
      return next(err);
    }
    return res.redirect('/login');
  }
  next();
}

function attachUser(req, res, next) {
  res.locals.user = req.session?.user || null;
  next();
}

module.exports = { requireAuth, attachUser };
