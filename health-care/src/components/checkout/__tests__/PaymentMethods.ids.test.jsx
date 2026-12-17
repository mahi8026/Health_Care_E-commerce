import { render, screen, fireEvent } from '@testing-library/react';
import PaymentMethods from '../PaymentMethods';

jest.mock('../BankTransferForm', () => () => null);
jest.mock('@/components/payment/CODInfo', () => () => null);

describe('PaymentMethods canonical IDs', () => {
  it('emits backend-aligned IDs for the enabled methods and blocks disabled ones', () => {
    const onSelect = jest.fn();
    render(<PaymentMethods selected="cod" onSelect={onSelect} orderTotal={500} />);

    fireEvent.click(screen.getByText('Bank').closest('button'));
    expect(onSelect).toHaveBeenLastCalledWith('bank_transfer');

    fireEvent.click(screen.getByText('B2B').closest('button'));
    expect(onSelect).toHaveBeenLastCalledWith('b2b_credit');

    const callsBefore = onSelect.mock.calls.length;
    fireEvent.click(screen.getByText('bKash').closest('button'));
    expect(onSelect).toHaveBeenCalledTimes(callsBefore);
    expect(screen.getByText(/bKash payment is temporarily unavailable/)).toBeTruthy();
  });
});
