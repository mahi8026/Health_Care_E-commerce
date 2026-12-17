import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import PaymentModal from '../PaymentModal';

jest.mock('@/components/ui/Modal', () => ({
  __esModule: true,
  default: ({ isOpen, children }) => (isOpen ? <div role="dialog">{children}</div> : null),
}));

jest.mock('../BankTransferForm', () => {
  function BankTransferFormMock() {
    return <div data-testid="bank-transfer-form" />;
  }
  return BankTransferFormMock;
});
jest.mock('../B2BCreditForm', () => {
  function B2BCreditFormMock() {
    return <div data-testid="b2b-credit-form" />;
  }
  return B2BCreditFormMock;
});
jest.mock('../BkashPaymentForm', () => {
  function BkashPaymentFormMock() {
    return <div data-testid="bkash-form" />;
  }
  return BkashPaymentFormMock;
});
jest.mock('../NagadPaymentForm', () => {
  function NagadPaymentFormMock() {
    return <div data-testid="nagad-form" />;
  }
  return NagadPaymentFormMock;
});

const baseProps = {
  isOpen: true,
  onClose: jest.fn(),
  amount: 1500,
  orderId: 'ORD-1',
};

describe('PaymentModal canonical methods', () => {
  it('renders Bank Transfer immediately for bank_transfer', () => {
    render(<PaymentModal {...baseProps} selectedMethod="bank_transfer" />);

    expect(screen.getByTestId('bank-transfer-form')).toBeTruthy();
    expect(screen.queryByText('Payment method not available')).toBeNull();
    expect(screen.getByText('Bank Transfer')).toBeTruthy();
    expect(screen.getByText('Direct bank transfer (BEFTN/NPSB)')).toBeTruthy();
  });

  it('renders B2B Credit with the correct label and description', () => {
    render(<PaymentModal {...baseProps} selectedMethod="b2b_credit" />);

    expect(screen.getByTestId('b2b-credit-form')).toBeTruthy();
    expect(screen.queryByText('Payment method not available')).toBeNull();
    expect(screen.getByText('B2B Credit')).toBeTruthy();
    expect(screen.getByText('Use your B2B credit limit')).toBeTruthy();
  });

  it('shows only the three enabled methods in the modal selector', () => {
    render(<PaymentModal {...baseProps} selectedMethod="cod" />);

    expect(screen.getByText('Cash').closest('button')).toBeTruthy();
    expect(screen.getByText('Bank').closest('button')).toBeTruthy();
    expect(screen.getByText('B2B').closest('button')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /bKash/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Nagad/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Rocket/ })).toBeNull();
  });

  it('switches from the checkout-selected method to another enabled method', () => {
    render(<PaymentModal {...baseProps} selectedMethod="bank_transfer" />);

    fireEvent.click(screen.getByRole('button', { name: /B2B/ }));
    expect(screen.getByTestId('b2b-credit-form')).toBeTruthy();
  });

  it('resynchronises to the new checkout method when reopened', async () => {
    const { rerender } = render(
      <PaymentModal {...baseProps} isOpen={false} selectedMethod="bank_transfer" />
    );
    rerender(<PaymentModal {...baseProps} isOpen selectedMethod="b2b_credit" />);

    await waitFor(() => expect(screen.getByTestId('b2b-credit-form')).toBeTruthy());
    expect(screen.queryByTestId('bank-transfer-form')).toBeNull();
  });

  it('keeps COD working', () => {
    render(<PaymentModal {...baseProps} selectedMethod="cod" />);
    expect(screen.getByText('Confirm Cash on Delivery')).toBeTruthy();
  });
});
