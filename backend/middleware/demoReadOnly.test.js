import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { demoReadOnly } from './demoReadOnly.js';

function runMiddleware(request) {
  let nextCalled = false;
  let statusCode;
  let responseBody;
  const response = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(body) {
      responseBody = body;
      return this;
    }
  };

  demoReadOnly(request, response, () => { nextCalled = true; });
  return { nextCalled, statusCode, responseBody };
}

describe('demoReadOnly', () => {
  it('blocks write methods for the demo visitor', () => {
    const result = runMiddleware({
      user: { demo: true },
      method: 'POST',
      baseUrl: '/api/clientes',
      path: '/'
    });

    assert.equal(result.statusCode, 403);
    assert.equal(result.nextCalled, false);
  });

  it('allows normal read requests for the demo visitor', () => {
    const result = runMiddleware({
      user: { demo: true },
      method: 'GET',
      baseUrl: '/api/clientes',
      path: '/'
    });

    assert.equal(result.nextCalled, true);
  });

  it('blocks the GET endpoint that generates reminders', () => {
    const result = runMiddleware({
      user: { demo: true },
      method: 'GET',
      baseUrl: '/api/lembretes',
      path: '/gerar'
    });

    assert.equal(result.statusCode, 403);
    assert.equal(result.nextCalled, false);
  });

  it('does not change access for regular authenticated users', () => {
    const result = runMiddleware({
      user: { demo: false },
      method: 'POST',
      baseUrl: '/api/clientes',
      path: '/'
    });

    assert.equal(result.nextCalled, true);
  });
});
