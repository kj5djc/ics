'use strict';

const db = require('../../db');
const config = require('../../config');

const PAGE_SIZE = config.pageSize;

async function countByUser(userId) {
  const { rows } = await db.query(
    'SELECT COUNT(*) AS count FROM ics205_forms WHERE user_id = $1 AND deleted_at IS NULL',
    [userId]
  );
  return parseInt(rows[0].count, 10);
}

async function findByUser(userId, page = 1) {
  const offset = (page - 1) * PAGE_SIZE;
  const { rows } = await db.query(
    `SELECT id, user_id, incident_name, date_prepared, time_prepared,
            operational_period_date_from, operational_period_date_to,
            operational_period_time_from, operational_period_time_to,
            created_at, updated_at
     FROM ics205_forms
     WHERE user_id = $1 AND deleted_at IS NULL
     ORDER BY updated_at DESC
     LIMIT $2 OFFSET $3`,
    [userId, PAGE_SIZE, offset]
  );
  return rows;
}

async function findById(id) {
  const { rows } = await db.query('SELECT * FROM ics205_forms WHERE id = $1', [id]);
  return rows[0] || null;
}

async function findChannels(formId) {
  const { rows } = await db.query(
    'SELECT * FROM ics205_radio_channels WHERE form_id = $1 ORDER BY sort_order, id',
    [formId]
  );
  return rows;
}

async function create(data) {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `INSERT INTO ics205_forms
         (user_id, incident_name, date_prepared, time_prepared,
          operational_period_date_from, operational_period_date_to,
          operational_period_time_from, operational_period_time_to,
          special_instructions, prepared_by_name, prepared_by_position,
          approved_by_name, approved_by_datetime)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id`,
      [
        data.userId, data.incident_name,
        data.date_prepared || null, data.time_prepared || null,
        data.operational_period_date_from || null, data.operational_period_date_to || null,
        data.operational_period_time_from || null, data.operational_period_time_to || null,
        data.special_instructions || null, data.prepared_by_name || null,
        data.prepared_by_position || null, data.approved_by_name || null,
        data.approved_by_datetime || null,
      ]
    );
    const formId = rows[0].id;
    await insertChannels(client, formId, data.radioChannels || []);
    await client.query('COMMIT');
    return formId;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function update(id, data) {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `UPDATE ics205_forms SET
         incident_name=$1, date_prepared=$2, time_prepared=$3,
         operational_period_date_from=$4, operational_period_date_to=$5,
         operational_period_time_from=$6, operational_period_time_to=$7,
         special_instructions=$8, prepared_by_name=$9, prepared_by_position=$10,
         approved_by_name=$11, approved_by_datetime=$12
       WHERE id=$13`,
      [
        data.incident_name,
        data.date_prepared || null, data.time_prepared || null,
        data.operational_period_date_from || null, data.operational_period_date_to || null,
        data.operational_period_time_from || null, data.operational_period_time_to || null,
        data.special_instructions || null, data.prepared_by_name || null,
        data.prepared_by_position || null, data.approved_by_name || null,
        data.approved_by_datetime || null, id,
      ]
    );
    await client.query('DELETE FROM ics205_radio_channels WHERE form_id = $1', [id]);
    await insertChannels(client, id, data.radioChannels || []);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function insertChannels(client, formId, channels) {
  for (let i = 0; i < channels.length; i++) {
    const ch = channels[i];
    await client.query(
      `INSERT INTO ics205_radio_channels
         (form_id, zone, channel_number, function, channel_name, assignment,
          rx_freq, rx_tone, tx_freq, tx_tone, mode, remarks, sort_order)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [formId, ch.zone||null, ch.channel_number||null, ch.function||null,
       ch.channel_name||null, ch.assignment||null, ch.rx_freq||null,
       ch.rx_tone||null, ch.tx_freq||null, ch.tx_tone||null,
       ch.mode||null, ch.remarks||null, i]
    );
  }
}

async function softDelete(id) {
  await db.query('UPDATE ics205_forms SET deleted_at = NOW() WHERE id = $1', [id]);
}

async function restore(id, userId) {
  await db.query(
    'UPDATE ics205_forms SET deleted_at = NULL WHERE id = $1 AND user_id = $2',
    [id, userId]
  );
}

module.exports = { countByUser, findByUser, findById, findChannels, create, update, softDelete, restore };
