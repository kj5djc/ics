'use strict';

const db = require('../../db');
const config = require('../../config');

const PAGE_SIZE = config.pageSize;

async function countByUser(userId) {
  const { rows } = await db.query(
    'SELECT COUNT(*) AS count FROM ics214_forms WHERE user_id = $1 AND deleted_at IS NULL',
    [userId]
  );
  return parseInt(rows[0].count, 10);
}

async function findByUser(userId, page = 1) {
  const offset = (page - 1) * PAGE_SIZE;
  const { rows } = await db.query(
    `SELECT f.*, COUNT(e.id)::int AS entry_count
     FROM ics214_forms f
     LEFT JOIN ics214_entries e ON e.form_id = f.id AND e.deleted_at IS NULL
     WHERE f.user_id = $1 AND f.deleted_at IS NULL
     GROUP BY f.id
     ORDER BY f.created_at DESC
     LIMIT $2 OFFSET $3`,
    [userId, PAGE_SIZE, offset]
  );
  return rows;
}

async function findById(id) {
  const { rows } = await db.query('SELECT * FROM ics214_forms WHERE id = $1', [id]);
  return rows[0] || null;
}

async function create({ userId, name, description }) {
  const { rows } = await db.query(
    'INSERT INTO ics214_forms (user_id, name, description) VALUES ($1, $2, $3) RETURNING id',
    [userId, name, description || null]
  );
  return rows[0].id;
}

async function update(id, { name, description }) {
  await db.query(
    'UPDATE ics214_forms SET name = $1, description = $2 WHERE id = $3',
    [name, description || null, id]
  );
}

async function softDelete(id) {
  await db.query('UPDATE ics214_forms SET deleted_at = NOW() WHERE id = $1', [id]);
  await db.query(`DELETE FROM ics214_entries WHERE deleted_at < NOW() - INTERVAL '${config.softDeletePurgeInterval}'`);
  await db.query(`DELETE FROM ics214_forms WHERE deleted_at < NOW() - INTERVAL '${config.softDeletePurgeInterval}'`);
}

async function restore(id, userId) {
  await db.query(
    'UPDATE ics214_forms SET deleted_at = NULL WHERE id = $1 AND user_id = $2',
    [id, userId]
  );
}

async function countEntries(formId) {
  const { rows } = await db.query(
    'SELECT COUNT(*) AS count FROM ics214_entries WHERE form_id = $1 AND deleted_at IS NULL',
    [formId]
  );
  return parseInt(rows[0].count, 10);
}

async function findEntries(formId, page = 1) {
  const offset = (page - 1) * PAGE_SIZE;
  const { rows } = await db.query(
    'SELECT * FROM ics214_entries WHERE form_id = $1 AND deleted_at IS NULL ORDER BY created_at ASC LIMIT $2 OFFSET $3',
    [formId, PAGE_SIZE, offset]
  );
  return rows;
}

async function findAllEntries(formId) {
  const { rows } = await db.query(
    'SELECT * FROM ics214_entries WHERE form_id = $1 AND deleted_at IS NULL ORDER BY created_at ASC',
    [formId]
  );
  return rows;
}

async function findEntryById(id) {
  const { rows } = await db.query('SELECT * FROM ics214_entries WHERE id = $1', [id]);
  return rows[0] || null;
}

async function createEntry({ formId, content }) {
  const { rows } = await db.query(
    'INSERT INTO ics214_entries (form_id, content) VALUES ($1, $2) RETURNING id',
    [formId, content]
  );
  return rows[0].id;
}

async function updateEntry(id, content) {
  await db.query('UPDATE ics214_entries SET content = $1 WHERE id = $2', [content, id]);
}

async function softDeleteEntry(id, formId) {
  await db.query(
    'UPDATE ics214_entries SET deleted_at = NOW() WHERE id = $1 AND form_id = $2',
    [id, formId]
  );
  await db.query(`DELETE FROM ics214_entries WHERE deleted_at < NOW() - INTERVAL '${config.softDeletePurgeInterval}'`);
}

async function restoreEntry(id, formId) {
  await db.query(
    'UPDATE ics214_entries SET deleted_at = NULL WHERE id = $1 AND form_id = $2',
    [id, formId]
  );
}

module.exports = {
  countByUser, findByUser, findById, create, update, softDelete, restore,
  countEntries, findEntries, findAllEntries, findEntryById, createEntry, updateEntry, softDeleteEntry, restoreEntry,
};
