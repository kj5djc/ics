'use strict';

const authService = require('./service');
const logger = require('../../logger');

async function register(req, res, next) {
  try {
    const email = (req.body.email || '').toLowerCase().trim();
    const { password, confirm_password } = req.body;
    if (password !== confirm_password) {
      return res.status(400).json({ error: { message: 'Passwords do not match.' } });
    }
    await authService.register(email, password, req);
    res.status(201).json({ data: { message: 'Verification email sent. Please check your inbox.' } });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: { message: 'Email already registered.' } });
    }
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const email = (req.body.email || '').toLowerCase().trim();
    const { password } = req.body;
    const user = await authService.login(email, password);

    req.session.regenerate(err => {
      if (err) {
        logger.error({ err }, 'Session regeneration error');
        return next(Object.assign(new Error('Login failed.'), { status: 500 }));
      }
      req.session.userId = user.id;
      req.session.user = user;
      req.session.save(saveErr => {
        if (saveErr) return next(Object.assign(new Error('Login failed.'), { status: 500 }));
        logger.info({ userId: user.id }, 'User logged in');
        res.json({ data: { user } });
      });
    });
  } catch (err) {
    next(err);
  }
}

async function verifyEmail(req, res, next) {
  try {
    const { token } = req.query;
    if (!token) return res.status(400).json({ error: { message: 'Missing token.' } });
    await authService.verifyEmail(token);
    res.json({ data: { message: 'Email verified.' } });
  } catch (err) {
    next(err);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const email = (req.body.email || '').toLowerCase().trim();
    await authService.forgotPassword(email, req);
    res.json({ data: { message: 'If that email exists, a reset link has been sent.' } });
  } catch (err) {
    next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { token, password, confirm_password } = req.body;
    if (!token) return res.status(400).json({ error: { message: 'Missing token.' } });
    if (password !== confirm_password) {
      return res.status(400).json({ error: { message: 'Passwords do not match.' } });
    }
    await authService.resetPassword(token, password);
    res.json({ data: { message: 'Password reset successfully.' } });
  } catch (err) {
    next(err);
  }
}

function logout(req, res) {
  const userId = req.session.userId;
  req.session.destroy(() => {
    logger.info({ userId }, 'User logged out');
    res.json({ data: { message: 'Logged out.' } });
  });
}

function me(req, res) {
  res.json({ data: { user: req.session.user || null } });
}

module.exports = { register, login, verifyEmail, forgotPassword, resetPassword, logout, me };
