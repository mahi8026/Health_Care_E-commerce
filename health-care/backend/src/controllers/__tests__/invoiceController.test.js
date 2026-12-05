/**
 * Invoice controller regression tests.
 *
 * The public route is GET /api/orders/:id/invoice, so the controller must read
 * req.params.id. A previous version read req.params.orderId (undefined), which
 * made every invoice request fall through to "Order not found" and - because
 * errorResponse was called with the wrong argument order - return HTTP 500.
 */

jest.mock('../../models/Order');
jest.mock('../../models/Invoice');
jest.mock('../../utils/logger', () => ({ error: jest.fn(), info: jest.fn(), warn: jest.fn() }));
jest.mock('../../utils/activityLogger', () => ({
  logActivityAsync: jest.fn(),
  ACTIONS: { INVOICE: { UPDATED: 'invoice.updated', RESET: 'invoice.reset' } },
}));

const Order = require('../../models/Order');
const Invoice = require('../../models/Invoice');
const { getInvoiceData } = require('../invoiceController');

const ORDER_ID = '665f00000000000000000001';

const order = {
  _id: ORDER_ID,
  orderNumber: 'MC-261205-8PCDW5',
  invoiceNumber: 'MPBD-INV-2627-00024',
  createdAt: new Date(2026, 11, 5, 12),
  paymentMethod: 'cod',
  paymentStatus: 'pending',
  subtotal: 100,
  deliveryFee: 70,
  totalAmount: 170,
  b2bDiscount: 0,
  transactionId: '',
  deliveryAddress: {
    name: 'Tareque',
    phone: '01713248867',
    street: '12 Lab Road',
    thana: 'Bogura',
    district: 'Bogura',
    postcode: '5800',
  },
  items: [],
  user: { _id: '665f00000000000000000002', name: 'Mahi', email: 'm@example.com', phone: '1' },
};

function orderChain(result) {
  const chain = {
    populate: jest.fn(),
    lean: jest.fn().mockResolvedValue(result),
  };
  chain.populate.mockReturnValue(chain);
  return chain;
}

function invoiceChain(result) {
  return { lean: jest.fn().mockResolvedValue(result) };
}

function mockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.locals = {};
  return res;
}

beforeEach(() => {
  jest.clearAllMocks();
});

it('loads the invoice from the :id route parameter', async () => {
  Order.findById.mockReturnValue(orderChain(order));
  Invoice.findOne.mockReturnValue(invoiceChain(null));

  const req = { params: { id: ORDER_ID }, user: { role: 'admin', _id: 'admin1' } };
  const res = mockRes();

  await getInvoiceData(req, res);

  expect(Order.findById).toHaveBeenCalledWith(ORDER_ID);
  const payload = res.json.mock.calls[0][0];
  expect(payload.success).toBe(true);
  expect(payload.order.orderNumber).toBe('MC-261205-8PCDW5');
});

it('returns 404 (not 500) when the order does not exist', async () => {
  Order.findById.mockReturnValue(orderChain(null));

  const req = { params: { id: ORDER_ID }, user: { role: 'admin', _id: 'admin1' } };
  const res = mockRes();

  await getInvoiceData(req, res);

  expect(res.status).toHaveBeenCalledWith(404);
  expect(res.json).toHaveBeenCalledWith(
    expect.objectContaining({ success: false, message: 'Order not found' })
  );
});

it('returns 403 (not 500) for a different customer', async () => {
  Order.findById.mockReturnValue(orderChain({ ...order, user: { _id: 'owner1' } }));
  Invoice.findOne.mockReturnValue(invoiceChain(null));

  const req = { params: { id: ORDER_ID }, user: { role: 'customer', _id: 'other1' } };
  const res = mockRes();

  await getInvoiceData(req, res);

  expect(res.status).toHaveBeenCalledWith(403);
  expect(res.json).toHaveBeenCalledWith(
    expect.objectContaining({ success: false, message: 'Unauthorized to access this invoice' })
  );
});
