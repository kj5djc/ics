'use strict';

const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const config = require('../../config');
const usersModel = require('../users/model');
const { sendVerificationEmail, sendPasswordResetEmail } = require('../email');
const logger = require('../../logger');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getBaseUrl(req) {
  const raw = config.appBaseUrl.replace(/\/+$/, '');
  if (raw) return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  return `${req.protocol}://${req.get('host')}`;
}

async function register(email, password, req) {
  if (!email || !EMAIL_RE.test(email)) throw Object.assign(new Error('Invalid email address.'), { status: 400 });
  if (!password || password.length < 8) throw Object.assign(new Error('Password must be at least 8 characters.'), { status: 400 });

  const username = email.split('@')[0];
  const passwordHash = await bcrypt.hash(password, config.bcryptRounds);
  const verificationToken = crypto.randomBytes(32).toString('hex');
  const verificationTokenExpiresAt = new Date(Date.now() + config.emailVerificationExpiryMs);

  const userId = await usersModel.create({ username, email, passwordHash, verificationToken, verificationTokenExpiresAt });
  const verifyUrl = `${getBaseUrl(req)}/verify-email?token=${verificationToken}`;
  await sendVerificationEmail(email, verifyUrl);
  logger.info({ email }, 'User registered — verification email sent');
  return userId;
}

async function login(email, password) {
  if (!email || !EMAIL_RE.test(email)) throw Object.assign(new Error('Invalid email or password.'), { status: 401 });

  const user = await usersModel.findByEmail(email);
  if (!user) throw Object.assign(new Error('Invalid email or password.'), { status: 401 });

  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) throw Object.assign(new Error('Invalid email or password.'), { status: 401 });

  if (!user.email_verified) {
    throw Object.assign(new Error('Please verify your email address before signing in.'), { status: 403 });
  }

  return { id: user.id, username: user.username, email: user.email };
}

async function verifyEmail(token) {
  const user = await usersModel.findByVerificationToken(token);
  if (!user) throw Object.assign(new Error('Verification link is invalid.'), { status: 400 });
  if (user.email_verified) return true;
  if (new Date() > new Date(user.verification_token_expires_at)) {
    throw Object.assign(new Error('Verification link has expired.'), { status: 400 });
  }
  await usersModel.markEmailVerified(user.id);
  logger.info({ userId: user.id }, 'Email verified');
  return true;
}

async function forgotPassword(email, req) {
  if (!email || !EMAIL_RE.test(email)) return;
  const user = await usersModel.findByEmail(email);
  if (!user) return;
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + config.passwordResetExpiryMs);
  await usersModel.setResetToken(user.id, token, expiresAt);
  const resetUrl = `${getBaseUrl(req)}/reset-password?token=${token}`;
  await sendPasswordResetEmail(email, resetUrl);
  logger.info({ userId: user.id }, 'Password reset email sent');
}

async function resetPassword(token, newPassword) {
  if (!newPassword || newPassword.length < 8) {
    throw Object.assign(new Error('Password must be at least 8 characters.'), { status: 400 });
  }
  const user = await usersModel.findByResetToken(token);
  if (!user || new Date() > new Date(user.reset_token_expires_at)) {
    throw Object.assign(new Error('Reset link is invalid or has expired.'), { status: 400 });
  }
  const passwordHash = await bcrypt.hash(newPassword, config.bcryptRounds);
  await usersModel.updatePassword(user.id, passwordHash);
  logger.info({ userId: user.id }, 'Password reset successfully');
}

module.exports = { register, login, verifyEmail, forgotPassword, resetPassword };
