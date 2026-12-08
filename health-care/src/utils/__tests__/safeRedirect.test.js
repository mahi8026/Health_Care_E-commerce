import {
  buildAuthPath,
  buildLoginRedirect,
  consumeAuthReturnPath,
  safeRedirectPath,
  saveAuthReturnPath,
} from '../safeRedirect';

describe('safeRedirectPath', () => {
  it('accepts same-origin relative paths', () => {
    expect(safeRedirectPath('/checkout')).toBe('/checkout');
    expect(safeRedirectPath('/checkout?step=2#pay')).toBe('/checkout?step=2#pay');
    expect(safeRedirectPath('/product/abc')).toBe('/product/abc');
  });

  it('rejects open-redirect and script vectors', () => {
    const unsafe = [
      'https://evil.example',
      'http://evil.example/checkout',
      '//evil.example',
      '/\\evil.example',
      'javascript:alert(1)',
      'data:text/html,hi',
      '\n/checkout',
      '/checkout\u0000',
    ];
    for (const value of unsafe) {
      expect(safeRedirectPath(value)).toBe('/');
    }
  });

  it('rejects auth-page targets to prevent redirect loops', () => {
    for (const value of ['/login', '/login?redirect=/checkout', '/register', '/oauth/google/callback', '/forgot-password']) {
      expect(safeRedirectPath(value)).toBe('/');
    }
  });

  it('uses the supplied fallback for invalid values', () => {
    expect(safeRedirectPath('https://evil.example', null)).toBe(null);
    expect(safeRedirectPath(undefined, '/account')).toBe('/account');
  });
});

describe('redirect builders', () => {
  it('builds a checkout login redirect with an encoded safe return path', () => {
    expect(buildLoginRedirect('/checkout', 'checkout')).toBe(
      '/login?redirect=%2Fcheckout&reason=checkout'
    );
  });

  it('never carries an external target into auth switch URLs', () => {
    expect(buildAuthPath('/register', { redirect: 'https://evil.example', reason: 'checkout' })).toBe(
      '/register?reason=checkout'
    );
    expect(buildAuthPath('/login', { redirect: '/checkout', reason: 'checkout' })).toBe(
      '/login?redirect=%2Fcheckout&reason=checkout'
    );
  });
});

describe('OAuth return path storage', () => {
  beforeEach(() => sessionStorage.clear());

  it('stores and consumes a safe return path exactly once', () => {
    saveAuthReturnPath('/checkout');
    expect(consumeAuthReturnPath()).toBe('/checkout');
    expect(consumeAuthReturnPath()).toBe('/');
  });

  it('ignores unsafe values and falls back to the home page', () => {
    saveAuthReturnPath('//evil.example');
    expect(consumeAuthReturnPath()).toBe('/');
  });
});
