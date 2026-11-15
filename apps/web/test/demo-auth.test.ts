import { describe, expect, it } from 'vitest';
import { canRoleAccess, DEMO_ACCOUNTS, validateDemoLogin } from '@/lib/demo-auth';

describe('demo authentication system', () => {
  it('contains exactly 4 predefined demo accounts', () => {
    expect(DEMO_ACCOUNTS).toHaveLength(4);
    const roles = DEMO_ACCOUNTS.map((a) => a.role);
    expect(roles).toEqual(['ADMIN', 'SELLER', 'CUSTOMER', 'DESIGNER']);
  });

  it('validates admin credentials correctly', () => {
    const account = validateDemoLogin('admin', 'admin123');
    expect(account).not.toBeNull();
    expect(account?.role).toBe('ADMIN');
    expect(account?.dashboard).toBe('/admin');
  });

  it('validates seller credentials correctly', () => {
    const account = validateDemoLogin('seller', 'seller123');
    expect(account).not.toBeNull();
    expect(account?.role).toBe('SELLER');
    expect(account?.dashboard).toBe('/seller');
  });

  it('validates customer credentials correctly', () => {
    const account = validateDemoLogin('customer', 'customer123');
    expect(account).not.toBeNull();
    expect(account?.role).toBe('CUSTOMER');
    expect(account?.dashboard).toBe('/account');
  });

  it('validates designer credentials correctly', () => {
    const account = validateDemoLogin('designer', 'designer123');
    expect(account).not.toBeNull();
    expect(account?.role).toBe('DESIGNER');
    expect(account?.dashboard).toBe('/pro');
  });

  it('handles case-insensitive usernames', () => {
    expect(validateDemoLogin('ADMIN', 'admin123')).not.toBeNull();
    expect(validateDemoLogin('Seller', 'seller123')).not.toBeNull();
    expect(validateDemoLogin('Customer', 'customer123')).not.toBeNull();
    expect(validateDemoLogin('DESIGNER', 'designer123')).not.toBeNull();
  });

  it('rejects incorrect passwords or invalid users with null', () => {
    expect(validateDemoLogin('admin', 'wrongpass')).toBeNull();
    expect(validateDemoLogin('seller', '123456')).toBeNull();
    expect(validateDemoLogin('unknown_user', 'admin123')).toBeNull();
    expect(validateDemoLogin('', '')).toBeNull();
  });

  describe('role-based access control (canRoleAccess)', () => {
    it('grants ADMIN access to all dashboard routes', () => {
      expect(canRoleAccess('ADMIN', '/admin')).toBe(true);
      expect(canRoleAccess('ADMIN', '/seller')).toBe(true);
      expect(canRoleAccess('ADMIN', '/pro')).toBe(true);
      expect(canRoleAccess('ADMIN', '/account')).toBe(true);
    });

    it('limits SELLER to seller dashboard and account', () => {
      expect(canRoleAccess('SELLER', '/seller')).toBe(true);
      expect(canRoleAccess('SELLER', '/seller/products')).toBe(true);
      expect(canRoleAccess('SELLER', '/account')).toBe(true);
      expect(canRoleAccess('SELLER', '/admin')).toBe(false);
      expect(canRoleAccess('SELLER', '/pro')).toBe(false);
    });

    it('limits DESIGNER to pro dashboard and account', () => {
      expect(canRoleAccess('DESIGNER', '/pro')).toBe(true);
      expect(canRoleAccess('DESIGNER', '/account')).toBe(true);
      expect(canRoleAccess('DESIGNER', '/admin')).toBe(false);
      expect(canRoleAccess('DESIGNER', '/seller')).toBe(false);
    });

    it('limits CUSTOMER to account dashboard only', () => {
      expect(canRoleAccess('CUSTOMER', '/account')).toBe(true);
      expect(canRoleAccess('CUSTOMER', '/admin')).toBe(false);
      expect(canRoleAccess('CUSTOMER', '/seller')).toBe(false);
      expect(canRoleAccess('CUSTOMER', '/pro')).toBe(false);
    });
  });
});
