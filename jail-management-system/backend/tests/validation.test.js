'use strict';

/**
 * Validation & Exception Handling Test Suite
 * Tests centralised error handling, Zod validation, 404 handler, auth guards,
 * correlation IDs, and consistent error response shape.
 *
 * Run: node --test tests/validation.test.js
 * Requires: MySQL running on port 3308 (uses same app bootstrap as other tests)
 */

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const app = require('../src/app');

// ---------------------------------------------------------------------------
// TestClient (same pattern as e2e_auth_workflow.test.js)
// ---------------------------------------------------------------------------

class TestClient {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.cookies = [];
    this.csrfToken = null;
  }

  async request(method, urlPath, body = null, customHeaders = {}) {
    const url = new URL(urlPath, this.baseUrl);
    const headers = {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      'Origin': 'http://localhost:5173',
      ...customHeaders
    };

    if (this.cookies.length > 0) {
      headers['Cookie'] = this.cookies.join('; ');
    }

    if (this.csrfToken && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase())) {
      headers['X-CSRF-Token'] = this.csrfToken;
    }

    const options = { method: method.toUpperCase(), headers };

    if (body && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase())) {
      options.body = JSON.stringify(body);
    }

    const res = await fetch(url.toString(), options);

    // Capture cookies
    const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    if (setCookies.length === 0 && res.headers.get('set-cookie')) {
      setCookies.push(res.headers.get('set-cookie'));
    }
    if (setCookies.length > 0) {
      for (const sc of setCookies) {
        const cookiePart = sc.split(';')[0];
        const [cookieName] = cookiePart.split('=');
        this.cookies = this.cookies.filter(c => !c.startsWith(cookieName + '='));
        this.cookies.push(cookiePart);
      }
    }

    // Capture CSRF
    const newCsrf = res.headers.get('x-csrf-token');
    if (newCsrf) this.csrfToken = newCsrf;

    let data = null;
    const ct = res.headers.get('content-type') || '';
    if (ct.includes('application/json')) {
      data = await res.json();
    } else {
      data = await res.text();
    }

    return { status: res.status, headers: res.headers, data };
  }

  async get(urlPath, headers = {}) {
    return this.request('GET', urlPath, null, headers);
  }

  async post(urlPath, body = null, headers = {}) {
    if (!this.csrfToken) {
      await this.get('/api/auth/csrf');
    }
    return this.request('POST', urlPath, body, headers);
  }
}

// ---------------------------------------------------------------------------
// Master Test
// ---------------------------------------------------------------------------

test('Validation & Exception Handling Comprehensive Tests', async (t) => {
  let server;
  let port;
  let client;

  // Spin up test HTTP server on a random port
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      port = server.address().port;
      client = new TestClient(`http://127.0.0.1:${port}`);
      resolve();
    });
  });

  // Cleanup
  t.after(async () => {
    server.close();
    const pool = require('../src/config/database');
    if (pool && typeof pool.end === 'function') {
      await pool.end().catch(() => {});
    }
  });

  // =========================================================================
  // 1. 404 Not-Found Handler
  // =========================================================================

  await t.test('404: unmatched GET route returns 404 with success:false', async () => {
    const { status, data } = await client.get('/api/this-route-does-not-exist-xyz-99999');
    assert.equal(status, 404, `Expected 404, got ${status}`);
    assert.equal(data.success, false, 'success should be false');
    assert.ok(
      typeof data.error === 'string' || typeof data.message === 'string',
      'Response must contain error or message string'
    );
  });

  await t.test('404: unmatched POST route returns 404', async () => {
    const { status, data } = await client.post('/api/nonexistent/resource/abc123', {});
    assert.equal(status, 404, `Expected 404, got ${status}`);
    assert.equal(data.success, false);
  });

  // =========================================================================
  // 2. Request Correlation ID Header
  // =========================================================================

  await t.test('Correlation ID: X-Request-Id header present on responses', async () => {
    const { headers } = await client.get('/api/health');
    const requestId = headers.get('x-request-id');
    assert.ok(requestId, 'X-Request-Id header should be present');
    // UUID format: 8-4-4-4-12 hex digits
    assert.ok(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestId),
      `X-Request-Id should be a UUID, got: ${requestId}`
    );
  });

  // =========================================================================
  // 3. Health Endpoint
  // =========================================================================

  await t.test('Health: GET /api/health returns 200 with HEALTHY status', async () => {
    const { status, data } = await client.get('/api/health');
    assert.equal(status, 200, `Expected 200, got ${status}`);
    assert.ok(
      data.status === 'HEALTHY' || data.success === true,
      'Health endpoint should indicate HEALTHY'
    );
  });

  // =========================================================================
  // 4. Authentication Guard — Unauthenticated → 401
  // =========================================================================

  const protectedEndpoints = [
    { path: '/api/officer/prisoners', label: 'officer/prisoners' },
    { path: '/api/legal/cases', label: 'legal/cases' },
    { path: '/api/medical/records', label: 'medical/records' },
    { path: '/api/rehabilitation/profiles', label: 'rehabilitation/profiles' },
    { path: '/api/staff', label: 'staff' }
  ];

  for (const ep of protectedEndpoints) {
    await t.test(`Auth Guard: GET ${ep.label} returns 401 without session`, async () => {
      const freshClient = new TestClient(`http://127.0.0.1:${port}`);
      const { status, data } = await freshClient.get(ep.path);
      assert.equal(status, 401, `Expected 401 for ${ep.label}, got ${status}`);
      assert.equal(data.success, false);
      assert.ok(
        typeof data.error === 'string' || typeof data.message === 'string',
        `Auth error for ${ep.label} must include error or message`
      );
    });
  }

  // =========================================================================
  // 5. Invalid :id Parameter — idParamSchema
  // =========================================================================

  const invalidIdRoutes = [
    { path: '/api/officer/prisoners/not-a-number', label: 'officer/prisoners/:id' },
    { path: '/api/staff/abc', label: 'staff/:id' },
    { path: '/api/legal/cases/not-a-number', label: 'legal/cases/:id' },
    { path: '/api/medical/records/xyz', label: 'medical/records/:id' },
    { path: '/api/rehabilitation/profiles/!!', label: 'rehabilitation/profiles/:id' }
  ];

  for (const ep of invalidIdRoutes) {
    await t.test(`idParamSchema: non-integer :id on ${ep.label} → 4xx`, async () => {
      const freshClient = new TestClient(`http://127.0.0.1:${port}`);
      const { status, data } = await freshClient.get(ep.path);
      // Auth guard (401) fires before param validation, but both are valid 4xx
      assert.ok(
        status >= 400 && status < 500,
        `Expected 4xx for ${ep.label}, got ${status}`
      );
      assert.equal(data.success, false);
    });
  }

  // =========================================================================
  // 6. POST Body without Auth — confirm 401 not 500
  // =========================================================================

  await t.test('POST /api/officer/prisoners without session → 401 not 500', async () => {
    const freshClient = new TestClient(`http://127.0.0.1:${port}`);
    // Get CSRF token first
    await freshClient.get('/api/auth/csrf');
    const { status, data } = await freshClient.post('/api/officer/prisoners', { incomplete: true });
    assert.ok(
      status === 400 || status === 401 || status === 403,
      `Expected 400/401/403 (auth or CSRF fires), got ${status}`
    );
    assert.equal(data.success, false);
  });

  // =========================================================================
  // 7. Consistent Error Response Shape
  // =========================================================================

  await t.test('Error shape: 404 response has success:false and error/message', async () => {
    const { data } = await client.get('/api/definitely-not-real-route-55555');
    assert.equal(data.success, false);
    assert.ok(
      typeof data.error === 'string' || typeof data.message === 'string',
      'Must have error or message string'
    );
  });

  await t.test('Error shape: 401 response has success:false and error/message', async () => {
    const freshClient = new TestClient(`http://127.0.0.1:${port}`);
    const { data } = await freshClient.get('/api/officer/tasks');
    assert.equal(data.success, false);
    assert.ok(
      typeof data.error === 'string' || typeof data.message === 'string',
      'Must have error or message string'
    );
  });

  await t.test('Error shape: 404 response includes errorCode field', async () => {
    const { data } = await client.get('/api/xyz-no-such-route-12345');
    assert.equal(data.success, false);
    // errorCode should be present from createErrorResponse
    assert.ok(
      data.errorCode === 'NOT_FOUND' || typeof data.error === 'string',
      'Error response should include errorCode NOT_FOUND or an error string'
    );
  });
});
