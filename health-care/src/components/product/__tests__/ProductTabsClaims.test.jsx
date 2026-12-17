import { render, screen, fireEvent } from '@testing-library/react';
import ProductTabsEnhanced from '../ProductTabsEnhanced';

const product = {
  name: 'Test Product',
  brand: { name: 'Example Brand' },
  specifications: {},
};

describe('ProductTabsEnhanced claims-safe copy', () => {
  it('uses a conservative fallback when no description exists', () => {
    render(<ProductTabsEnhanced product={product} />);

    fireEvent.click(screen.getByRole('button', { name: /Description/i }));

    expect(screen.getByText(/product description is not available/i)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/premium medical equipment/i);
    expect(document.body.textContent).not.toMatch(/certified for use in Bangladesh/i);
    expect(document.body.textContent).not.toMatch(/DGDA-registered/i);
    expect(document.body.textContent).not.toMatch(/manufacturer warranty/i);
  });

  it('shows claims-safe delivery, installation and return wording', () => {
    render(<ProductTabsEnhanced product={product} />);

    fireEvent.click(screen.getByRole('button', { name: /Shipping & Returns/i }));
    const text = document.body.textContent;

    expect(text).toMatch(/Delivery availability, charges and estimated timing depend on the product, order and destination/i);
    expect(text).toMatch(/Installation & Training/i);
    expect(text).toMatch(/Return eligibility/i);
    expect(text).toMatch(/Warranty coverage varies by product/i);

    expect(text).not.toMatch(/Free delivery within Dhaka/i);
    expect(text).not.toMatch(/Nationwide shipping/i);
    expect(text).not.toMatch(/2-3 business days/i);
    expect(text).not.toMatch(/3-5 business days/i);
    expect(text).not.toMatch(/৳50,000/);
    expect(text).not.toMatch(/All products come with manufacturer warranty/i);
    expect(text).not.toMatch(/7-10 business days/i);
  });
});
