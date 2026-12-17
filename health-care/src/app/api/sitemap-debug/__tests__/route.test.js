/**
 * @jest-environment node
 */

import { GET } from '../route';

const INTERNAL_BACKEND = 'http://internal-backend.test:5001';

const originalNodeEnv = process.env.NODE_ENV;
const originalBackendUrl = process.env.BACKEND_URL;

beforeEach(() => {
  process.env.NODE_ENV = 'test';
  process.env.BACKEND_URL = INTERNAL_BACKEND;
});

afterEach(() => {
  process.env.NODE_ENV = originalNodeEnv;
  if (originalBackendUrl === undefined) {
    delete process.env.BACKEND_URL;
  } else {
    process.env.BACKEND_URL = originalBackendUrl;
  }
  jest.restoreAllMocks();
  delete global.fetch;
});

describe('/api/sitemap-debug', () => {
  it('returns 404 in production without calling the backend', async () => {
    process.env.NODE_ENV = 'production';
    const fetchSpy = jest.fn();
    global.fetch = fetchSpy;

    const res = await GET();

    expect(res.status).toBe(404);
    expect(await res.text()).toBe('');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('never exposes the backend URL or product identifiers', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        data: [
          { _id: 'mongo-id-1', slug: 'private-id-product' },
          { _id: 'mongo-id-2', slug: 'another-product' },
        ],
      }),
    });

    const res = await GET();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body).toMatchObject({
      fetch_result: 'SUCCESS',
      status_code: 200,
      products_returned: 2,
    });
    expect(body).not.toHaveProperty('env_BACKEND_URL');
    expect(body).not.toHaveProperty('test_url');
    expect(body).not.toHaveProperty('sample_product');

    const serialized = JSON.stringify(body);
    expect(serialized).not.toContain(INTERNAL_BACKEND);
    expect(serialized).not.toContain('mongo-id-1');
    expect(serialized).not.toContain('private-id-product');
  });

  it('does not echo configuration or error details when the backend fails', async () => {
    global.fetch = jest
      .fn()
      .mockRejectedValue(new Error(`connect ECONNREFUSED ${INTERNAL_BACKEND}`));

    const res = await GET();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body).toMatchObject({ fetch_result: 'ERROR' });

    const serialized = JSON.stringify(body);
    expect(serialized).not.toContain(INTERNAL_BACKEND);
    expect(serialized).not.toContain('ECONNREFUSED');
  });

  it('reports a non-OK backend response without leaking its body', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 503,
      json: async () => ({ message: 'upstream secret detail' }),
    });

    const res = await GET();
    const body = await res.json();

    expect(body).toMatchObject({ fetch_result: 'FAILED', status_code: 503 });
    expect(JSON.stringify(body)).not.toContain('upstream secret detail');
  });
});
