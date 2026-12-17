/**
 * Public guest RFQ intake tests (no database required).
 *
 * Only Lead/Product database calls are mocked; the real Lead model helpers
 * (sanitisation, source derivation, enums) are exercised.
 */
const mongoose = require('mongoose');

jest.mock('../../utils/logger', () => ({
  error: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  debug: jest.fn(),
}));
jest.mock('../../utils/emailService', () => ({
  sendNewRfqAdminEmail: jest.fn(),
}));
jest.mock('../../services/n8nWebhookService', () => ({
  emitEvent: jest.fn(),
}));

const Lead = require('../../models/Lead');
const Product = require('../../models/Product');
const logger = require('../../utils/logger');
const { sendNewRfqAdminEmail } = require('../../utils/emailService');
const n8nWebhookService = require('../../services/n8nWebhookService');
const { createPublicRfq } = require('../rfqController');

const PRODUCT_ID = '507f1f77bcf86cd799439011';
const PRODUCT_ID_2 = '507f1f77bcf86cd799439012';

const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.locals = {};
  return res;
};
const bodyOf = (res) => res.json.mock.calls[res.json.mock.calls.length - 1][0];

const validPayload = (over = {}) => ({
  name: 'Synthetic Requester',
  organization: 'Sunrise Diagnostic Centre (synthetic)',
  organization_type: 'diagnostic_centre',
  district: 'Dhaka',
  division: 'Dhaka',
  phone: '01712345678',
  email: 'requester@sunrise.example.com',
  items: [{ product: PRODUCT_ID, qty: 2 }],
  notes: 'Need this for a new lab <script>alert(1)</script>',
  paymentTerms: 60,
  attribution: {
    utm_source: 'google',
    utm_medium: 'cpc',
    utm_campaign: 'rfq-test',
    utm_content: 'cta-a',
    utm_term: 'must-not-persist',
    gclid: 'XYZ123',
    landing_page: '/quotes/request',
  },
  ...over,
});

function mockProducts(products = [
  { _id: PRODUCT_ID, name: 'ECG Machine', sku: 'ECG-001' },
  { _id: PRODUCT_ID_2, name: 'Infusion Pump', sku: 'INF-002' },
]) {
  const lean = jest.fn().mockResolvedValue(products);
  const select = jest.fn().mockReturnValue({ lean });
  return jest.spyOn(Product, 'find').mockReturnValue({ select });
}

let createSpy;

beforeEach(() => {
  jest.clearAllMocks();
  createSpy = jest.spyOn(Lead, 'create').mockImplementation(async (doc) => ({
    ...doc,
    lead_id: 'LD-2026-0001',
  }));
  sendNewRfqAdminEmail.mockResolvedValue({ success: true });
  n8nWebhookService.emitEvent.mockImplementation(() => {});
  mockProducts();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('public RFQ creation', () => {
  it('creates a new lead with sanitised attribution, server-resolved item notes and no response PII', async () => {
    const req = { body: validPayload() };
    const res = mockRes();

    await createPublicRfq(req, res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(Lead.create).toHaveBeenCalledTimes(1);
    const saved = createSpy.mock.calls[0][0];
    expect(saved.organization).toBe('Sunrise Diagnostic Centre (synthetic)');
    expect(saved.organization_type).toBe('diagnostic_centre');
    expect(saved.contact_name).toBe('Synthetic Requester');
    expect(saved.source).toBe('google_ads');
    expect(saved.medium).toBe('cpc');
    expect(saved.campaign).toBe('rfq-test');
    expect(saved.content).toBe('cta-a');
    expect(saved.landing_page).toBe('/quotes/request');
    expect(saved.status).toBe('new');
    expect(saved.rfq_status).toBe('requested');
    expect(saved.customer_status).toBe('prospect');
    expect(saved.related_quotes).toEqual([]);
    expect(saved.notes).toHaveLength(1);
    expect(saved.notes[0].text).toContain('ECG Machine (ECG-001) × 2');
    expect(saved.notes[0].text).toContain('Preferred payment terms: 60 days');
    expect(saved.notes[0].text).not.toContain('<');
    expect(saved.notes[0].by).toBe('public_rfq');
    expect(Object.keys(saved)).not.toContain('utm_term');
    expect(Object.keys(saved)).not.toContain('gclid');

    const payload = bodyOf(res);
    expect(payload.success).toBe(true);
    expect(payload.data).toEqual({ reference: 'LD-2026-0001' });
    expect(JSON.stringify(payload)).not.toContain('01712345678');
    expect(JSON.stringify(payload)).not.toContain('requester@sunrise.example.com');
    expect(JSON.stringify(payload)).not.toContain('Synthetic Requester');
  });

  it('notifies admin email and n8n after creating a guest RFQ, with sanitized copy and no response PII', async () => {
    const res = mockRes();
    await createPublicRfq({ body: validPayload() }, res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(n8nWebhookService.emitEvent).toHaveBeenCalledTimes(1);
    expect(n8nWebhookService.emitEvent).toHaveBeenCalledWith(
      'rfq-created',
      expect.objectContaining({
        reference: 'LD-2026-0001',
        organization: 'Sunrise Diagnostic Centre (synthetic)',
        organizationType: 'diagnostic_centre',
        contactName: 'Synthetic Requester',
        phone: '01712345678',
        email: 'requester@sunrise.example.com',
        district: 'Dhaka',
        division: 'Dhaka',
        source: 'google_ads',
        landingPage: '/quotes/request',
        paymentTerms: 60,
        itemCount: 1,
        items: [{ name: 'ECG Machine', sku: 'ECG-001', qty: 2 }],
      })
    );
    const n8nPayload = n8nWebhookService.emitEvent.mock.calls[0][1];
    expect(n8nPayload.notes).not.toContain('<script>');

    expect(sendNewRfqAdminEmail).toHaveBeenCalledTimes(1);
    expect(sendNewRfqAdminEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        reference: 'LD-2026-0001',
        organization: 'Sunrise Diagnostic Centre (synthetic)',
        contactName: 'Synthetic Requester',
        phone: '01712345678',
        email: 'requester@sunrise.example.com',
        paymentTerms: 60,
        items: [{ name: 'ECG Machine', sku: 'ECG-001', qty: 2 }],
      })
    );
    expect(sendNewRfqAdminEmail.mock.calls[0][0].notes).not.toContain('<script>');
    // Notification payload is internal only — the public response stays PII-free.
    const responseBody = JSON.stringify(bodyOf(res));
    expect(responseBody).not.toContain('01712345678');
    expect(responseBody).not.toContain('requester@sunrise.example.com');
  });

  it('still returns 201 when notification providers throw or reject', async () => {
    n8nWebhookService.emitEvent.mockImplementation(() => {
      throw new Error('n8n down');
    });
    sendNewRfqAdminEmail.mockRejectedValueOnce(new Error('brevo down'));

    const res = mockRes();
    await createPublicRfq({ body: validPayload() }, res);
    await new Promise((resolve) => setImmediate(resolve));

    expect(res.status).toHaveBeenCalledWith(201);
    expect(bodyOf(res).data).toEqual({ reference: 'LD-2026-0001' });
    expect(logger.error).toHaveBeenCalledWith(expect.stringContaining('n8n notification error'));
    expect(logger.error).toHaveBeenCalledWith(expect.stringContaining('admin email error'));
  });

  it('accepts free-text requirements without product lines and defaults source to organic', async () => {
    const res = mockRes();
    await createPublicRfq({
      body: {
        name: 'Synthetic Requester',
        organization: 'Test Clinic (synthetic)',
        organization_type: 'clinic',
        district: 'Chattogram',
        division: 'Chattogram',
        phone: '+8801712345678',
        notes: 'Need a quotation for 2 nebulizers and masks',
      },
    }, res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(Product.find).not.toHaveBeenCalled();
    const saved = createSpy.mock.calls[0][0];
    expect(saved.source).toBe('organic');
    expect(saved.email).toBeUndefined();
    expect(saved.notes[0].text).toContain('Need a quotation for 2 nebulizers and masks');
  });

  it('rejects missing required contact fields and empty requirements without writing', async () => {
    const res = mockRes();
    await createPublicRfq({
      body: {
        organization: '',
        contact_name: '',
        organization_type: 'spaceship',
        district: '',
        division: '',
        phone: 'abc',
        email: 'not-an-email',
        items: [],
        notes: '   ',
      },
    }, res);

    expect(res.status).toHaveBeenCalledWith(400);
    const errors = bodyOf(res).errors;
    const fields = errors.map((e) => e.field);
    expect(fields).toEqual(expect.arrayContaining([
      'organization', 'contact_name', 'organization_type', 'district', 'division', 'phone', 'email', 'requirements',
    ]));
    expect(Lead.create).not.toHaveBeenCalled();
  });

  it('rejects invalid item ids, quantities and payment terms', async () => {
    const res = mockRes();
    await createPublicRfq({
      body: validPayload({
        items: [
          { product: 'not-an-id', qty: 1 },
          { product: PRODUCT_ID, qty: 0 },
          { product: PRODUCT_ID_2, qty: 1.5 },
        ],
        paymentTerms: 45,
      }),
    }, res);

    expect(res.status).toHaveBeenCalledWith(400);
    const fields = bodyOf(res).errors.map((e) => e.field);
    expect(fields).toEqual(expect.arrayContaining(['items', 'paymentTerms']));
    expect(Lead.create).not.toHaveBeenCalled();
  });

  it('rejects items whose product is inactive or missing', async () => {
    jest.restoreAllMocks();
    mockProducts([{ _id: PRODUCT_ID, name: 'ECG Machine', sku: 'ECG-001' }]);
    createSpy = jest.spyOn(Lead, 'create').mockImplementation(async (doc) => ({ ...doc, lead_id: 'LD-2026-0002' }));
    const res = mockRes();

    await createPublicRfq({
      body: validPayload({ items: [{ product: PRODUCT_ID_2, qty: 1 }] }),
    }, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(bodyOf(res).message).toMatch(/no longer available/i);
    expect(Lead.create).not.toHaveBeenCalled();
  });

  it('handles database validation errors without leaking internals', async () => {
    Lead.create.mockRejectedValue({ name: 'ValidationError', errors: { phone: { message: 'Invalid phone' } } });
    const res = mockRes();
    await createPublicRfq({ body: validPayload() }, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(bodyOf(res).success).toBe(false);
  });

  it('returns a generic 500 on unexpected errors and logs only the message', async () => {
    Lead.create.mockRejectedValue(new Error('db down'));
    const res = mockRes();
    await createPublicRfq({ body: validPayload() }, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(bodyOf(res).message).toBe('Unable to submit request');
    expect(logger.error).toHaveBeenCalled();
  });

  it('does not persist unexpected extra fields such as gclid or arbitrary properties', async () => {
    const res = mockRes();
    await createPublicRfq({
      body: validPayload({ status: 'won', assigned_to: 'attacker', gclid: 'SHOULD_NOT_SAVE', _id: 'x' }),
    }, res);

    expect(res.status).toHaveBeenCalledWith(201);
    const saved = createSpy.mock.calls[0][0];
    expect(saved.status).toBe('new');
    expect(saved.assigned_to).toBeNull();
    expect(saved.gclid).toBeUndefined();
    expect(saved._id).toBeUndefined();
  });

  it('normalizes email and trims text fields', async () => {
    const res = mockRes();
    await createPublicRfq({
      body: validPayload({
        organization: '  Sunrise Diagnostic Centre (synthetic)  ',
        name: '  Synthetic Requester  ',
        email: '  REQUESTER@SUNRISE.EXAMPLE.COM ',
        district: '  Dhaka ',
        division: ' Dhaka ',
      }),
    }, res);

    expect(res.status).toHaveBeenCalledWith(201);
    const saved = createSpy.mock.calls[0][0];
    expect(saved.organization).toBe('Sunrise Diagnostic Centre (synthetic)');
    expect(saved.contact_name).toBe('Synthetic Requester');
    expect(saved.email).toBe('requester@sunrise.example.com');
    expect(saved.district).toBe('Dhaka');
    expect(saved.division).toBe('Dhaka');
    expect(mongoose.isValidObjectId(PRODUCT_ID)).toBe(true);
  });
});
