'use strict';

/**
 * Unit tests for the admin email alert fired when a guest submits an RFQ.
 */

jest.mock('axios');

let axios;

const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';

const rfq = (over = {}) => ({
  reference: 'LD-2026-0042',
  organization: 'Sunrise Diagnostic Centre',
  organizationType: 'diagnostic_centre',
  contactName: 'Rahim Uddin',
  phone: '01712345678',
  email: 'rahim@example.com',
  district: 'Dhaka',
  division: 'Dhaka',
  source: 'organic',
  landingPage: '/quotes/request',
  paymentTerms: 60,
  items: [{ name: 'ECG Machine', sku: 'ECG-001', qty: 2 }],
  notes: 'Need delivery to Dhaka.',
  submittedAt: new Date('2026-12-17T09:30:00Z'),
  ...over,
});

describe('emailService.sendNewRfqAdminEmail', () => {
  let emailService;

  beforeEach(() => {
    jest.resetModules();
    process.env.BREVO_API_KEY = 'test-brevo-key';
    process.env.BREVO_FROM_EMAIL = 'noreply@mediportbd.com';
    process.env.ADMIN_EMAIL = 'admin@mediportbd.com';
    process.env.FRONTEND_URL = 'https://www.mediportbd.com';
    axios = require('axios');
    axios.post = jest.fn().mockResolvedValue({ data: { messageId: 'brevo-rfq-1' } });
    emailService = require('../emailService');
  });

  afterEach(() => {
    delete process.env.BREVO_API_KEY;
    delete process.env.BREVO_FROM_EMAIL;
    delete process.env.ADMIN_EMAIL;
    delete process.env.FRONTEND_URL;
  });

  it('sends the guest RFQ alert to the admin address through Brevo', async () => {
    const result = await emailService.sendNewRfqAdminEmail(rfq());

    expect(axios.post).toHaveBeenCalledTimes(1);
    const [url, payload] = axios.post.mock.calls[0];

    expect(url).toBe(BREVO_URL);
    expect(payload.to[0].email).toBe('admin@mediportbd.com');
    expect(payload.subject).toContain('Sunrise Diagnostic Centre');
    expect(payload.subject).toContain('LD-2026-0042');
    expect(payload.htmlContent).toContain('LD-2026-0042');
    expect(payload.htmlContent).toContain('Rahim Uddin');
    expect(payload.htmlContent).toContain('01712345678');
    expect(payload.htmlContent).toContain('rahim@example.com');
    expect(payload.htmlContent).toContain('ECG Machine');
    expect(payload.htmlContent).toContain('ECG-001');
    expect(payload.htmlContent).toContain('Need delivery to Dhaka.');
    expect(payload.htmlContent).toContain('https://www.mediportbd.com/admin/leads');
    expect(result).toMatchObject({ success: true, messageId: 'brevo-rfq-1' });
  });

  it('escapes untrusted RFQ fields before embedding them in the email HTML', async () => {
    await emailService.sendNewRfqAdminEmail(rfq({
      organization: '<img src=x onerror=alert(1)> Clinic',
      contactName: '<b>Bad</b>',
      notes: '<script>alert(1)</script>\nSecond line',
      items: [{ name: '<svg onload=alert(1)>', sku: '<x>', qty: 1 }],
    }));

    const [, payload] = axios.post.mock.calls[0];
    const html = payload.htmlContent;
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<img src=x');
    expect(html).not.toContain('<b>Bad</b>');
    expect(html).not.toContain('<svg');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('Second line');
    expect(html).toContain('<br/>');
  });

  it('builds a valid alert for free-text RFQs without items or contact name', async () => {
    await emailService.sendNewRfqAdminEmail(rfq({
      contactName: '',
      items: [],
      notes: 'Need 2 nebulizers and masks',
      paymentTerms: null,
    }));

    const [, payload] = axios.post.mock.calls[0];
    expect(payload.htmlContent).toContain('No product lines');
    expect(payload.htmlContent).toContain('Need 2 nebulizers and masks');
  });

  it('skips cleanly when Brevo is not configured', async () => {
    delete process.env.BREVO_API_KEY;
    axios.post.mockClear();

    const result = await emailService.sendNewRfqAdminEmail(rfq());

    expect(result).toMatchObject({ skipped: true });
    expect(axios.post).not.toHaveBeenCalled();
  });

  it('is reachable through the utils/emailService compatibility shim', () => {
    const shim = require('../../utils/emailService');
    expect(typeof shim.sendNewRfqAdminEmail).toBe('function');
    expect(shim.sendNewRfqAdminEmail).toBe(emailService.sendNewRfqAdminEmail);
  });
});
