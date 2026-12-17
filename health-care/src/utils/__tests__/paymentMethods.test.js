import { PAYMENT_METHODS, TEMPORARILY_ENABLED_PAYMENT_METHODS } from '../payment';

describe('canonical payment method IDs', () => {
  it('uses backend-aligned keys and ids across all methods', () => {
    for (const [key, method] of Object.entries(PAYMENT_METHODS)) {
      expect(method.id).toBe(key);
    }
    expect(PAYMENT_METHODS.bank_transfer.id).toBe('bank_transfer');
    expect(PAYMENT_METHODS.b2b_credit.id).toBe('b2b_credit');
    expect(PAYMENT_METHODS.npsb.id).toBe('npsb');
    expect(PAYMENT_METHODS.npsb.label).toBe('Rocket');
  });

  it('has no legacy bank/credit/rocket keys', () => {
    expect(PAYMENT_METHODS).not.toHaveProperty('bank');
    expect(PAYMENT_METHODS).not.toHaveProperty('credit');
    expect(PAYMENT_METHODS).not.toHaveProperty('rocket');
  });

  it('keeps only the existing customer-facing methods enabled', () => {
    expect(TEMPORARILY_ENABLED_PAYMENT_METHODS).toEqual(['cod', 'bank_transfer', 'b2b_credit']);
    for (const id of TEMPORARILY_ENABLED_PAYMENT_METHODS) {
      expect(PAYMENT_METHODS[id]).toBeDefined();
    }
    expect(TEMPORARILY_ENABLED_PAYMENT_METHODS).not.toContain('bkash');
    expect(TEMPORARILY_ENABLED_PAYMENT_METHODS).not.toContain('nagad');
    expect(TEMPORARILY_ENABLED_PAYMENT_METHODS).not.toContain('npsb');
    expect(TEMPORARILY_ENABLED_PAYMENT_METHODS).not.toContain('cheque');
  });
});
