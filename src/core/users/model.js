'use strict';

const db = require('../../db');

async function findByEmail(email) {
  const { rows } = await db.query('SELECT * FROM users WHERE email = $1', [email]);
  return rows[0] || null;
}

async function findById(id) {
  const { rows } = await db.query('SELECT id, username, email, email_verified, created_at FROM users WHERE id = $1', [id]);
  return rows[0] || null;
}

async function findByVerificationToken(token) {
  const { rows } = await db.query('SELECT * FROM users WHERE verification_token = $1', [token]);
  return rows[0] || null;
}

async function findByResetToken(token) {
  const { rows } = await db.query('SELECT * FROM users WHERE reset_token = $1', [token]);
  return rows[0] || null;
}

async function create({ username, email, passwordHash, verificationToken, verificationTokenExpiresAt }) {
  const { rows } = await db.query(
    `INSERT INTO users (username, email, password_hash, verification_token, verification_token_expires_at)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [username, email, passwordHash, verificationToken, verificationTokenExpiresAt]
  );
  return rows[0].id;
}

async function markEmailVerified(id) {
  await db.query(
    'UPDATE users SET email_verified = TRUE, verification_token = NULL, verification_token_expires_at = NULL WHERE id = $1',
    [id]
  );
}

async function setResetToken(id, token, expiresAt) {
  await db.query(
    'UPDATE users SET reset_token = $1, reset_token_expires_at = $2 WHERE id = $3',
    [token, expiresAt, id]
  );
}

async function updatePassword(id, passwordHash) {
  await db.query(
    'UPDATE users SET password_hash = $1, reset_token = NULL, reset_token_expires_at = NULL WHERE id = $2',
    [passwordHash, id]
  );
}

module.exports = { findByEmail, findById, findByVerificationToken, findByResetToken, create, markEmailVerified, setResetToken, updatePassword };
