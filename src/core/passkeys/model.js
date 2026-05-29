'use strict';

const db = require('../../db');

async function findByUserId(userId) {
  const { rows } = await db.query(
    'SELECT id, name, created_at, device_type, backed_up FROM passkeys WHERE user_id = $1 ORDER BY created_at DESC',
    [userId]
  );
  return rows;
}

async function findById(id) {
  const { rows } = await db.query(
    `SELECT p.*, u.id AS uid, u.username, u.email, u.email_verified
     FROM passkeys p JOIN users u ON p.user_id = u.id
     WHERE p.id = $1`,
    [id]
  );
  return rows[0] || null;
}

async function findExistingByUserId(userId) {
  const { rows } = await db.query('SELECT id, transports FROM passkeys WHERE user_id = $1', [userId]);
  return rows;
}

async function create({ id, userId, publicKey, counter, deviceType, backedUp, transports, name }) {
  await db.query(
    `INSERT INTO passkeys (id, user_id, public_key, counter, device_type, backed_up, transports, name)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [id, userId, publicKey, counter, deviceType, backedUp, transports || [], name || 'My Passkey']
  );
}

async function updateCounter(id, counter) {
  await db.query('UPDATE passkeys SET counter = $1, last_used_at = NOW() WHERE id = $2', [counter, id]);
}

async function remove(id, userId) {
  const result = await db.query('DELETE FROM passkeys WHERE id = $1 AND user_id = $2', [id, userId]);
  return result.rowCount > 0;
}

module.exports = { findByUserId, findById, findExistingByUserId, create, updateCounter, remove };
