'use strict';

require('dotenv').config();

const bcrypt = require('bcryptjs');
const { Pool } = require('pg');
const config = require('../src/config');

const EMAIL    = process.env.SEED_EMAIL    || 'admin@example.com';
const PASSWORD = process.env.SEED_PASSWORD || 'password123';
const USERNAME = EMAIL.split('@')[0];

async function seed() {
  const pool = new Pool({ connectionString: config.databaseUrl });

  try {
    const { rows } = await pool.query('SELECT id FROM users WHERE email = $1', [EMAIL]);
    if (rows.length > 0) {
      console.log(`User ${EMAIL} already exists — skipping.`);
      return;
    }

    const passwordHash = await bcrypt.hash(PASSWORD, config.bcryptRounds);
    await pool.query(
      `INSERT INTO users (username, email, password_hash, email_verified)
       VALUES ($1, $2, $3, TRUE)`,
      [USERNAME, EMAIL, passwordHash]
    );

    console.log(`Seeded user: ${EMAIL} / ${PASSWORD}`);
  } finally {
    await pool.end();
  }
}

seed().catch(err => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
