import api from './api';

// Stripe has been removed — not supported in Bangladesh

// bKash Payment
export async function initiateBkashPayment(amount, orderId) {
  try {
    const response = await api.post('/payments/bkash/initiate', {
      amount,
      orderId
    });
    return response;
  } catch (error) {
    process.env.NODE_ENV !== "production" && process.env.NODE_ENV !== "production" && console.error('Failed to initiate bKash payment:', error);
    throw error;
  }
}

export async function verifyBkashPayment(paymentId, orderId) {
  try {
    const response = await api.post('/payments/bkash/verify', {
      paymentId,
      orderId
    });
    return response;
  } catch (error) {
    process.env.NODE_ENV !== "production" && process.env.NODE_ENV !== "production" && console.error('Failed to verify bKash payment:', error);
    throw error;
  }
}

// SSL Commerz Payment
export async function initiateSSLCommerzPayment(amount, orderId) {
  try {
    const response = await api.post('/payments/sslcommerz/initiate', {
      amount,
      orderId
    });
    return response;
  } catch (error) {
    process.env.NODE_ENV !== "production" && process.env.NODE_ENV !== "production" && console.error('Failed to initiate SSL Commerz payment:', error);
    throw error;
  }
}

// Bank Transfer
export async function submitBankTransfer(orderId, transactionReference) {
  try {
    const response = await api.post('/payments/bank/submit', {
      orderId,
      transactionReference
    });
    return response;
  } catch (error) {
    process.env.NODE_ENV !== "production" && process.env.NODE_ENV !== "production" && console.error('Failed to submit bank transfer:', error);
    throw error;
  }
}

// B2B Credit Payment
export async function processB2BCreditPayment(orderId) {
  try {
    const response = await api.post('/payments/credit/process', {
      orderId
    });
    return response;
  } catch (error) {
    process.env.NODE_ENV !== "production" && process.env.NODE_ENV !== "production" && console.error('Failed to process B2B credit payment:', error);
    throw error;
  }
}

// Format currency
export function formatCurrency(amount, currency = 'BDT') {
  if (currency === 'BDT') {
    return `৳${amount.toLocaleString()}`;
  } else if (currency === 'USD') {
    return `$${amount.toLocaleString()}`;
  }
  return `${currency} ${amount.toLocaleString()}`;
}

// Cash on Delivery (COD)
export async function processCODPayment(orderId) {
  try {
    const response = await api.post('/payments/cod/process', {
      orderId
    });
    return response;
  } catch (error) {
    process.env.NODE_ENV !== "production" && console.error('Failed to process COD payment:', error);
    throw error;
  }
}

// Customer-facing methods currently enabled in PaymentMethods.jsx. The
// backend's PAYMENT_METHODS_ENABLED default also includes npsb; Rocket stays
// disabled in the UI pending an owner decision. Keep these IDs canonical and
// aligned with the backend (cod, bank_transfer, npsb, b2b_credit).
export const TEMPORARILY_ENABLED_PAYMENT_METHODS = ['cod', 'bank_transfer', 'b2b_credit'];

// Payment method labels (canonical backend IDs).
export const PAYMENT_METHODS = {
  cod: {
    id: 'cod',
    label: 'Cash on Delivery',
    description: 'Pay with cash when you receive your order',
    icon: '💵',
    color: 'var(--color-status-success)'
  },
  bkash: {
    id: 'bkash',
    label: 'bKash',
    description: 'Pay with bKash mobile wallet',
    icon: '📱',
    color: '#E2136E'
  },
  nagad: {
    id: 'nagad',
    label: 'Nagad',
    description: 'Pay with Nagad mobile wallet',
    icon: '📱',
    color: '#F15D22'
  },
  npsb: {
    id: 'npsb',
    label: 'Rocket',
    description: 'Pay with Rocket mobile wallet',
    icon: '🚀',
    color: '#8B3FE5'
  },
  bank_transfer: {
    id: 'bank_transfer',
    label: 'Bank Transfer',
    description: 'Direct bank transfer (BEFTN/NPSB)',
    icon: '🏦',
    color: 'var(--color-status-info)'
  },
  b2b_credit: {
    id: 'b2b_credit',
    label: 'B2B Credit',
    description: 'Use your B2B credit limit',
    icon: '💼',
    color: 'var(--color-brand-teal)'
  },
  cheque: {
    id: 'cheque',
    label: 'Cheque',
    description: 'Pay by company cheque',
    icon: '📝',
    color: '#534AB7'
  }
};

