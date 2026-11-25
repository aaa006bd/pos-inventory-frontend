import { discountWithinLimits, hasAnyPermission, routePermissions, type AccessMe } from '../access';

const access = { permissions: ['orders.read.own', 'payments.receive', 'stock.read'], canOverrideDiscounts: false, discountLimits: { maximumPercentage: 5, maximumAmount: 100 } } as AccessMe;

it('maps nested routes to specific action permissions', () => {
  expect(routePermissions('/dashboard/sales/orders/4/fulfill')).toEqual(['orders.fulfill']);
  expect(routePermissions('/dashboard/sales/history/4/return')).toEqual(['sales.return']);
  expect(routePermissions('/dashboard/inventory/adjust')).toEqual(['stock.adjust']);
  expect(hasAnyPermission(access, ...routePermissions('/dashboard/sales/orders/4'))).toBe(true);
  expect(hasAnyPermission(access, ...routePermissions('/dashboard/sales/orders/4/fulfill'))).toBe(false);
});

it('requires both configured discount caps unless override is granted', () => {
  expect(discountWithinLimits(access, 1000, 50)).toBe(true);
  expect(discountWithinLimits(access, 1000, 51)).toBe(false);
  expect(discountWithinLimits(access, 5000, 101)).toBe(false);
  expect(discountWithinLimits({ ...access, canOverrideDiscounts: true }, 1000, 500)).toBe(true);
});
