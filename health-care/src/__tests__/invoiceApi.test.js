/**
 * Invoice fetch hardening: the printable invoice must retry transient backend
 * failures and must never silently fall back to the raw order endpoint.
 */

import { fetchInvoiceWithRetry } from '@/utils/invoiceApi';

const API = 'https://api.mediportbd.com/api';
const ORDER_ID = '665f00000000000000000001';
const HEADERS = { Authorization: 'Bearer test-token' };
const sleepFn = jest.fn().mockResolvedValue(undefined);

const okResponse = () => ({ ok: true, status: 200, json: async () => ({ success: true }) });

beforeEach(() => {
  jest.clearAllMocks();
});

test('returns the composed invoice on the first successful request', async () => {
  global.fetch = jest.fn().mockResolvedValue(okResponse());

  const response = await fetchInvoiceWithRetry(API, ORDER_ID, HEADERS, { sleepFn });

  expect(response.ok).toBe(true);
  expect(global.fetch).toHaveBeenCalledTimes(1);
  const url = global.fetch.mock.calls[0][0];
  expect(url).toContain(`/orders/${ORDER_ID}/invoice?v=`);
  expect(url).not.toMatch(/\/orders\/[^/]+\?v=/);
});

test('retries a transient 503 and succeeds on the second attempt', async () => {
  global.fetch = jest
    .fn()
    .mockResolvedValueOnce({ ok: false, status: 503 })
    .mockResolvedValueOnce(okResponse());

  const response = await fetchInvoiceWithRetry(API, ORDER_ID, HEADERS, { sleepFn });

  expect(response.ok).toBe(true);
  expect(global.fetch).toHaveBeenCalledTimes(2);
  expect(sleepFn).toHaveBeenCalledTimes(1);
});

test('retries a transient 500 startup error before succeeding', async () => {
  global.fetch = jest
    .fn()
    .mockResolvedValueOnce({ ok: false, status: 500 })
    .mockResolvedValueOnce(okResponse());

  const response = await fetchInvoiceWithRetry(API, ORDER_ID, HEADERS, { sleepFn });

  expect(response.ok).toBe(true);
  expect(global.fetch).toHaveBeenCalledTimes(2);
  expect(sleepFn).toHaveBeenCalledTimes(1);
});

test('does not retry a non-transient 401 response', async () => {
  global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 401 });

  await expect(
    fetchInvoiceWithRetry(API, ORDER_ID, HEADERS, { sleepFn })
  ).rejects.toThrow('Invoice request failed (401)');

  expect(global.fetch).toHaveBeenCalledTimes(1);
  expect(sleepFn).not.toHaveBeenCalled();
});

test('throws after retries are exhausted and never falls back to raw orders', async () => {
  global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 503 });

  await expect(
    fetchInvoiceWithRetry(API, ORDER_ID, HEADERS, { sleepFn })
  ).rejects.toThrow('Invoice service is temporarily unavailable (503)');

  expect(global.fetch).toHaveBeenCalledTimes(3);
  for (const [url] of global.fetch.mock.calls) {
    expect(url).toContain(`/orders/${ORDER_ID}/invoice?v=`);
    expect(url).not.toBe(`${API}/orders/${ORDER_ID}`);
  }
});

test('retries a network error before succeeding', async () => {
  global.fetch = jest
    .fn()
    .mockRejectedValueOnce(new TypeError('Failed to fetch'))
    .mockResolvedValueOnce(okResponse());

  const response = await fetchInvoiceWithRetry(API, ORDER_ID, HEADERS, { sleepFn });

  expect(response.ok).toBe(true);
  expect(global.fetch).toHaveBeenCalledTimes(2);
});
