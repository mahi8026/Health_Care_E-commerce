import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import LoginPage from '../LoginPage';
import RegisterPage from '../RegisterPage';
import { useAuth } from '@/context/AuthContext';

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
  useSearchParams: jest.fn(),
}));

jest.mock('@/context/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('@/hooks/useRecaptcha', () => ({
  useRecaptcha: () => ({ executeRecaptcha: jest.fn().mockResolvedValue(null) }),
}));
jest.mock('@/components/auth/GoogleLoginButton', () => () => null);

const { useRouter, useSearchParams } = require('next/navigation');

beforeEach(() => {
  jest.clearAllMocks();
  useRouter.mockReturnValue({ push: jest.fn(), replace: jest.fn() });
  useSearchParams.mockReturnValue({
    get: (key) => {
      if (key === 'redirect') return '/checkout';
      if (key === 'reason') return 'checkout';
      return null;
    },
  });
});

describe('checkout auth redirects', () => {
  it('returns an email login to the validated checkout destination', async () => {
    const login = jest.fn().mockResolvedValue({ success: true, user: { role: 'customer' } });
    useAuth.mockReturnValue({ login, register: jest.fn(), loading: false, user: null });

    render(<LoginPage />);

    fireEvent.change(screen.getByLabelText(/Email Address/), {
      target: { name: 'email', value: 'buyer@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/^Password/), {
      target: { name: 'password', value: 'secret' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Sign In$/ }));

    await waitFor(() => expect(useRouter().push).toHaveBeenCalledWith('/checkout'));
  });

  it('preserves the checkout return path when switching login and register', () => {
    useAuth.mockReturnValue({ login: jest.fn(), register: jest.fn(), loading: false, user: null });

    const loginRender = render(<LoginPage />);
    fireEvent.click(screen.getByRole('button', { name: 'Register here' }));
    expect(useRouter().push).toHaveBeenCalledWith(
      '/register?redirect=%2Fcheckout&reason=checkout'
    );
    loginRender.unmount();

    render(<RegisterPage />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Sign in here' })[0]);
    expect(useRouter().push).toHaveBeenCalledWith(
      '/login?redirect=%2Fcheckout&reason=checkout'
    );
  });

  it('returns a new registration to the validated checkout destination', async () => {
    const register = jest.fn().mockResolvedValue({ success: true });
    useAuth.mockReturnValue({ login: jest.fn(), register, loading: false, user: null });

    render(<RegisterPage />);

    fireEvent.change(screen.getByLabelText(/Full Name/), {
      target: { name: 'name', value: 'Buyer Name' },
    });
    fireEvent.change(screen.getByLabelText(/Email Address/), {
      target: { name: 'email', value: 'buyer@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/^Password/), {
      target: { name: 'password', value: 'Passw0rd!' },
    });
    fireEvent.change(screen.getByLabelText(/^Confirm Password/), {
      target: { name: 'confirmPassword', value: 'Passw0rd!' },
    });
    fireEvent.change(screen.getByLabelText(/Phone Number/), {
      target: { name: 'phone', value: '01712345678' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Create Account$/ }));

    await waitFor(() => expect(useRouter().push).toHaveBeenCalledWith('/checkout'));
  });
});
