"use client";

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import BrandLogo from '@/components/ui/BrandLogo';
import { useAuth } from '@/context/AuthContext';
import GoogleLoginButton from '@/components/auth/GoogleLoginButton';
import { ButtonLoader, LoadingOverlay } from '@/components/ui/Spinner';
import { useRecaptcha } from '@/hooks/useRecaptcha';
import { buildAuthPath, safeRedirectPath } from '@/utils/safeRedirect';

export default function RegisterPage({ onSwitchToLogin, onSuccess }) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    company: '',
    accountType: 'Retail',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const { register, loading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = safeRedirectPath(searchParams?.get('redirect'), '/');
  const checkoutReason = searchParams?.get('reason') === 'checkout';

  // Initialize reCAPTCHA
  const recaptchaSiteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;
  const { executeRecaptcha } = useRecaptcha(recaptchaSiteKey);

  // Debug: Log if site key is loaded
  useEffect(() => {
    console.log('reCAPTCHA Site Key loaded:', recaptchaSiteKey ? 'YES' : 'NO');
    if (recaptchaSiteKey) {
      console.log('Site key starts with:', recaptchaSiteKey.substring(0, 10) + '...');
    }
  }, [recaptchaSiteKey]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (errors[e.target.name]) setErrors({ ...errors, [e.target.name]: '' });
  };

  const validateField = (name, value) => {
    let newErrors = { ...errors };
    if (name === 'name') {
      if (!value || !value.trim()) newErrors.name = 'Name is required';
      else delete newErrors.name;
    } else if (name === 'email') {
      if (!value || !value.trim()) newErrors.email = 'Email is required';
      else if (!/^\S+@\S+\.\S+$/.test(value)) newErrors.email = 'Invalid email format';
      else delete newErrors.email;
    } else if (name === 'password') {
      if (!value) newErrors.password = 'Password is required';
      else if (value.length < 8) newErrors.password = 'Minimum 8 characters';
      else if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]/.test(value)) newErrors.password = 'Password must contain uppercase, lowercase, number, and special character';
      else delete newErrors.password;
    } else if (name === 'confirmPassword') {
      if (!value) newErrors.confirmPassword = 'Confirm password is required';
      else if (value !== formData.password) newErrors.confirmPassword = 'Passwords do not match';
      else delete newErrors.confirmPassword;
    } else if (name === 'phone') {
      if (!value || !value.trim()) newErrors.phone = 'Phone number is required';
      else delete newErrors.phone;
    } else if (name === 'company') {
      if (formData.accountType === 'B2B' && (!value || !value.trim())) newErrors.company = 'Company name is required';
      else delete newErrors.company;
    }
    setErrors(newErrors);
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    validateField(name, value);
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    else if (!/^\S+@\S+\.\S+$/.test(formData.email)) newErrors.email = 'Invalid email format';
    if (!formData.password) newErrors.password = 'Password is required';
    else if (formData.password.length < 8) newErrors.password = 'Minimum 8 characters';
    else if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]/.test(formData.password)) newErrors.password = 'Password must contain uppercase, lowercase, number, and special character';
    if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
    if (!formData.phone.trim()) newErrors.phone = 'Phone number is required';
    if (formData.accountType === 'B2B' && !formData.company.trim()) newErrors.company = 'Company name is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    
    // Execute reCAPTCHA but don't block registration if it fails
    let recaptchaToken = null;
    if (recaptchaSiteKey) {
      recaptchaToken = await executeRecaptcha('register');
      // null is acceptable — backend will score without it
    }
    
    // Add reCAPTCHA token to form data
    const dataToSubmit = { ...formData };
    if (recaptchaToken) {
      dataToSubmit.recaptchaToken = recaptchaToken;
    }
    
    const result = await register(dataToSubmit);
    if (!result.success) {
      const fieldErrors = result.errorDetails?.errors;
      if (Array.isArray(fieldErrors) && fieldErrors.length > 0) {
        const next = {};
        for (const fe of fieldErrors) {
          if (fe.field) next[fe.field] = fe.message;
        }
        setErrors({ ...next, submit: 'Please fix the highlighted fields below.' });
      } else {
        setErrors({ submit: result.error || 'Registration failed. Please try again.' });
      }
    } else if (onSuccess) {
      onSuccess();
    } else {
      router.push(redirectTo);
    }
  };

  const handleSwitchToLogin = () => {
    if (onSwitchToLogin) onSwitchToLogin();
    else {
      router.push(
        buildAuthPath('/login', {
          redirect: redirectTo,
          reason: checkoutReason ? 'checkout' : undefined,
        })
      );
    }
  };

  // Password strength
  const getPasswordStrength = (pwd) => {
    if (!pwd) return null;
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    if (score <= 1) return { label: 'Weak', color: 'bg-danger', width: 'w-1/4' };
    if (score === 2) return { label: 'Fair', color: 'bg-warning', width: 'w-2/4' };
    if (score === 3) return { label: 'Good', color: 'bg-blue-400', width: 'w-3/4' };
    return { label: 'Strong', color: 'bg-brand-teal', width: 'w-full' };
  };
  const strength = getPasswordStrength(formData.password);

  return (
    <div className="flex items-center justify-center py-8 px-4 sm:px-6 bg-[var(--color-background-secondary)] overflow-y-auto" style={{ minHeight: 'calc(100vh - var(--site-nav-height))' }}>
      {/* Loading Overlay */}
      {loading && (
        <LoadingOverlay 
          message="Creating your account..." 
          variant="medical"
        />
      )}
      
      {/* Form container with professional card styling — capped at 960px so
          the two-column field grid stays comfortable on desktop. */}
      <div className="w-full max-w-[960px] my-4">
        <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8 border border-[var(--color-border-primary)]">
          {/* Logo */}
          <div className="text-center mb-6">
            <div className="flex justify-center mb-2">
              <BrandLogo />
            </div>
            <p className="text-[var(--color-text-secondary)] text-xs">Bangladesh&apos;s trusted medical equipment platform</p>
          </div>

          {/* Heading */}
          <div className="mb-6">
            <h1 className="text-xl md:text-2xl font-semibold text-[var(--color-text-primary)] text-center mb-2">
              Create your account
            </h1>
            <p className="text-[var(--color-text-secondary)] text-sm text-center">
              Already have an account?{' '}
              <button
                type="button"
                onClick={handleSwitchToLogin}
                className="text-brand-teal font-semibold hover:underline"
              >
                Sign in here
              </button>
            </p>
          </div>

          {/* Error — aria-live ensures screen readers announce submit failures */}
          {checkoutReason && (
            <div
              role="status"
              className="mb-4 px-3 py-2.5 bg-brand-teal-tint border border-brand-teal/30 rounded-xl text-xs text-[var(--color-brand-teal)] font-medium"
            >
              Create an account to complete your order. Your cart is saved on this device.
            </div>
          )}

          <div role="alert" aria-live="polite" aria-atomic="true">
            {errors.submit && (
              <div className="mb-4 flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
                <svg className="w-4 h-4 mt-0.5 shrink-0" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                <span>{errors.submit}</span>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Account type */}
            <div>
              <label className="block text-sm font-medium text-[var(--color-text-primary)] mb-2">
                Account Type
              </label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { value: 'Retail', icon: '👤', title: 'Retail Customer', sub: 'Individual purchases' },
                  { value: 'B2B', icon: '🏢', title: 'B2B Account', sub: 'Bulk orders & credit terms' },
                ].map((type) => (
                  <label key={type.value} className="cursor-pointer">
                    <input
                      type="radio"
                      name="accountType"
                      value={type.value}
                      checked={formData.accountType === type.value}
                      onChange={handleChange}
                      className="sr-only"
                    />
                    <div className={`p-4 rounded-xl border-2 text-center transition-all duration-200 ${
                      formData.accountType === type.value
                        ? type.value === 'B2B'
                          ? 'border-brand-teal bg-brand-teal/5 shadow-sm'
                          : 'border-brand-navy bg-brand-navy/5 shadow-sm'
                        : 'border-[var(--color-border-primary)] bg-white hover:border-[var(--color-border-primary)]'
                    }`}>
                      <div className="text-2xl mb-1.5">{type.icon}</div>
                      <div className={`text-sm font-semibold ${
                        formData.accountType === type.value
                          ? type.value === 'B2B' ? 'text-brand-teal' : 'text-brand-navy'
                          : 'text-[var(--color-text-primary)]'
                      }`}>{type.title}</div>
                      <div className="text-xs text-[var(--color-text-secondary)] mt-0.5">{type.sub}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Name + Email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="register-name" className="block text-sm font-medium text-[var(--color-text-primary)] mb-1.5">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <input
                    id="register-name"
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="Your Full Name"
                    required
                    autoComplete="name"
                    className={`w-full pl-11 pr-4 py-3 bg-gray-50 border rounded-xl text-base text-[var(--color-text-primary)] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-teal/30 focus:border-brand-teal focus:bg-white transition-all ${errors.name ? 'border-red-300' : 'border-gray-200'}`}
                  />
                </div>
                {errors.name && <p className="mt-1.5 text-xs text-red-500" role="alert" aria-live="polite">{errors.name}</p>}
              </div>

              <div>
                <label htmlFor="register-email" className="block text-sm font-medium text-[var(--color-text-primary)] mb-1.5">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <input
                    id="register-email"
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="your@email.com"
                    required
                    autoComplete="email"
                    className={`w-full pl-11 pr-4 py-3 bg-gray-50 border rounded-xl text-base text-[var(--color-text-primary)] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-teal/30 focus:border-brand-teal focus:bg-white transition-all ${errors.email ? 'border-red-300' : 'border-gray-200'}`}
                  />
                </div>
                {errors.email && <p className="mt-1.5 text-xs text-red-500" role="alert" aria-live="polite">{errors.email}</p>}
              </div>
            </div>

            {/* Password + Confirm */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="register-password" className="block text-sm font-medium text-[var(--color-text-primary)] mb-1.5">
                  Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </div>
                  <input
                    id="register-password"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="Min. 8 characters"
                    required
                    autoComplete="new-password"
                    className={`w-full pl-11 pr-11 py-3 bg-gray-50 border rounded-xl text-base text-[var(--color-text-primary)] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-teal/30 focus:border-brand-teal focus:bg-white transition-all ${errors.password ? 'border-red-300' : 'border-gray-200'}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 transition-colors">
                    {showPassword ? (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                    )}
                  </button>
                </div>
                {/* Strength bar */}
                {formData.password && strength && (
                  <div className="mt-2">
                    <div className="h-1 bg-gray-100 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full transition-all duration-300 ${strength.color} ${strength.width}`} />
                    </div>
                    <p className={`text-xs mt-1 font-medium ${strength.color.replace('bg-', 'text-').replace('-400', '-600').replace('-500', '-600')}`}>
                      {strength.label}
                    </p>
                  </div>
                )}
                {errors.password && <p className="mt-1.5 text-xs text-red-500" role="alert" aria-live="polite">{errors.password}</p>}
              </div>

              <div>
                <label htmlFor="register-confirm-password" className="block text-sm font-medium text-[var(--color-text-primary)] mb-1.5">
                  Confirm Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                  </div>
                  <input
                    id="register-confirm-password"
                    type={showConfirm ? 'text' : 'password'}
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="Re-enter password"
                    required
                    autoComplete="new-password"
                    className={`w-full pl-11 pr-11 py-3 bg-gray-50 border rounded-xl text-base text-[var(--color-text-primary)] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-teal/30 focus:border-brand-teal focus:bg-white transition-all ${errors.confirmPassword ? 'border-red-300' : 'border-gray-200'}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                    aria-pressed={showConfirm}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 transition-colors">
                    {showConfirm ? (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                    )}
                  </button>
                </div>
                {errors.confirmPassword && <p className="mt-1.5 text-xs text-red-500" role="alert" aria-live="polite">{errors.confirmPassword}</p>}
              </div>
            </div>

            {/* Phone + Company */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="register-phone" className="block text-sm font-medium text-[var(--color-text-primary)] mb-1.5">
                  Phone Number <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                  </div>
                  <input
                    id="register-phone"
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="+880 1712-345678"
                    required
                    autoComplete="tel"
                    className={`w-full pl-11 pr-4 py-3 bg-gray-50 border rounded-xl text-base text-[var(--color-text-primary)] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-teal/30 focus:border-brand-teal focus:bg-white transition-all ${errors.phone ? 'border-red-300' : 'border-gray-200'}`}
                  />
                </div>
                {errors.phone && <p className="mt-1.5 text-xs text-red-500" role="alert" aria-live="polite">{errors.phone}</p>}
              </div>

              {formData.accountType === 'B2B' && (
                <div>
                  <label htmlFor="register-company" className="block text-sm font-medium text-[var(--color-text-primary)] mb-1.5">
                    Company Name <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                      </svg>
                    </div>
                    <input
                      id="register-company"
                      type="text"
                      name="company"
                      value={formData.company}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      placeholder="Your Hospital/Clinic"
                      required
                      autoComplete="organization"
                      className={`w-full pl-11 pr-4 py-3 bg-gray-50 border rounded-xl text-base text-[var(--color-text-primary)] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-teal/30 focus:border-brand-teal focus:bg-white transition-all ${errors.company ? 'border-red-300' : 'border-gray-200'}`}
                    />
                  </div>
                  {errors.company && <p className="mt-1.5 text-xs text-red-500" role="alert" aria-live="polite">{errors.company}</p>}
                </div>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-brand-teal hover:bg-[var(--color-brand-teal-hover)] text-white font-semibold rounded-xl text-base transition-all duration-200 hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <ButtonLoader />
                  Creating account...
                </>
              ) : (
                'Create Account'
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[var(--color-border-primary)]" />
            </div>
            <div className="relative flex justify-center">
              <span className="px-4 bg-white text-xs text-[var(--color-text-secondary)] font-medium uppercase tracking-wider">
                Or sign up with
              </span>
            </div>
          </div>

          <GoogleLoginButton fullWidth redirectTo={redirectTo} />

          {/* reCAPTCHA Notice */}
          {recaptchaSiteKey && (
            <p className="mt-4 text-center text-xs text-[var(--color-text-secondary)]">
              This site is protected by reCAPTCHA and the Google{' '}
              <a 
                href="https://policies.google.com/privacy" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-brand-teal hover:underline"
              >
                Privacy Policy
              </a>
              {' '}and{' '}
              <a 
                href="https://policies.google.com/terms" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-brand-teal hover:underline"
              >
                Terms of Service
              </a>
              {' '}apply.
            </p>
          )}

          {/* Terms */}
          <p className="mt-4 text-center text-xs text-[var(--color-text-secondary)]">
            By creating an account, you agree to our{' '}
            <Link href="/terms" className="text-brand-teal hover:underline">Terms of Service</Link>
            {' '}and{' '}
            <Link href="/privacy" className="text-brand-teal hover:underline">Privacy Policy</Link>
          </p>

          {/* Bottom login link */}
          <p className="mt-4 text-center text-sm text-[var(--color-text-secondary)]">
            Already have an account?{' '}
            <button
              type="button"
              onClick={handleSwitchToLogin}
              className="text-brand-teal font-semibold hover:underline"
            >
              Sign in here
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
