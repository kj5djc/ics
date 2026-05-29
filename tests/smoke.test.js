'use strict';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

// Minimal HTTP helper that avoids external test runner dependencies
function req(server, method, path, body, cookie) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const payload = body ? JSON.stringify(body) : undefined;
    const headers = {
      'Content-Type': 'application/json',
      ...(cookie ? { Cookie: cookie } : {}),
      ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
    };
    const r = http.request({ host: '127.0.0.1', port: addr.port, method, path, headers }, res => {
      let raw = '';
      res.on('data', d => { raw += d; });
      res.on('end', () => {
        try { resolve({ status: res.statusCode, headers: res.headers, body: JSON.parse(raw) }); }
        catch { resolve({ status: res.statusCode, headers: res.headers, body: raw }); }
      });
    });
    r.on('error', reject);
    if (payload) r.write(payload);
    r.end();
  });
}

describe('ICS Forms smoke tests', () => {
  let server;
  let app;

  before(async () => {
    // Skip if no DB available — CI without DB should skip gracefully
    if (!process.env.DATABASE_URL) {
      console.log('Skipping smoke tests — DATABASE_URL not set');
      return;
    }
    process.env.NODE_ENV = 'test';
    process.env.SESSION_SECRET = 'test-secret';
    app = require('../src/app.js')();
    await new Promise((resolve, reject) => {
      server = http.createServer(app);
      server.listen(0, '127.0.0.1', err => err ? reject(err) : resolve());
    });
  });

  after(() => {
    if (server) server.close();
  });

  it('GET /api/auth/me returns 200 with null user when unauthenticated', async () => {
    if (!server) return;
    const { status, body } = await req(server, 'GET', '/api/auth/me');
    assert.equal(status, 200);
    assert.equal(body.data.user, null);
  });

  it('GET /api/forms returns 200 with form registry', async () => {
    if (!server) return;
    const { status, body } = await req(server, 'GET', '/api/forms');
    assert.equal(status, 200);
    assert.ok(Array.isArray(body.data));
    const ids = body.data.map(f => f.id);
    assert.ok(ids.includes('ics205'));
    assert.ok(ids.includes('ics214'));
  });

  it('POST /api/auth/login rejects invalid credentials with 401', async () => {
    if (!server) return;
    const { status } = await req(server, 'POST', '/api/auth/login', { email: 'nobody@example.com', password: 'wrong' });
    assert.equal(status, 401);
  });

  it('GET /api/forms/ics214 returns 401 when unauthenticated', async () => {
    if (!server) return;
    const { status } = await req(server, 'GET', '/api/forms/ics214');
    assert.equal(status, 401);
  });

  it('GET /api/forms/ics205 returns 401 when unauthenticated', async () => {
    if (!server) return;
    const { status } = await req(server, 'GET', '/api/forms/ics205');
    assert.equal(status, 401);
  });
});
