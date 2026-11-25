export interface AccessRole {
  id: number;
  name: string;
  systemKey: 'super_admin' | 'admin' | 'cashier' | null;
  permissions: string[];
  active: boolean;
}

export interface AccessUser {
  id: number;
  tenantId: number;
  email: string;
  mobile: string | null;
  roleId: number;
  active: boolean;
  mustSetPassword: boolean;
}

export interface AccessMe {
  user: AccessUser;
  tenant: { id: number; name: string; accountType: 'demo' | 'live' | 'internal' };
  role: AccessRole;
  permissions: string[];
  enabledModules: string[];
  entitlementVersion: number;
  discountLimits: { maximumPercentage: number; maximumAmount: number };
  canOverrideDiscounts: boolean;
}

export type AccessPage<T> = {
  items: T[];
  total: number;
  page: number;
  limit: number;
  pageCount: number;
  hasNext: boolean;
};

export type AccessAudit = {
  id: string;
  actorId: number | null;
  action: string;
  target: Record<string, unknown>;
  outcome: 'attempt' | 'success' | 'denied' | 'failure';
  occurredAt: string;
};

export function hasAnyPermission(access: AccessMe | null, ...keys: string[]) {
  return !!access && keys.some(key => access.permissions.includes(key));
}

export function discountWithinLimits(access: AccessMe, gross: number, discount: number) {
  if (access.canOverrideDiscounts) return true;
  return discount <= access.discountLimits.maximumAmount + 0.00001 &&
    discount <= gross * access.discountLimits.maximumPercentage / 100 + 0.00001;
}

// Client-side route checks are for UX only. The backend remains authoritative.
export function routePermissions(pathname: string): string[] {
  if (pathname.startsWith('/dashboard/access')) return ['access.manage', 'users.manage', 'settings.manage', 'audit.read'];
  if (pathname.startsWith('/dashboard/finance')) return ['finance.read', 'finance.manage'];
  if (pathname.startsWith('/dashboard/suppliers')) return ['purchasing.read', 'purchasing.manage'];
  if (pathname.startsWith('/dashboard/purchases')) {
    if (pathname.includes('/receive')) return ['purchasing.receive'];
    if (pathname.includes('/new') || pathname.includes('/edit')) return ['purchasing.manage'];
    return ['purchasing.read', 'purchasing.manage'];
  }
  if (pathname.startsWith('/dashboard/production')) {
    if (pathname.includes('/complete')) return ['production.complete'];
    if (pathname.includes('/new')) return ['production.manage'];
    return ['production.read', 'production.manage'];
  }
  if (pathname.startsWith('/dashboard/categories') || pathname.startsWith('/dashboard/products')) return ['catalog.read', 'catalog.manage'];
  if (pathname.startsWith('/dashboard/inventory/sell')) return ['sales.checkout'];
  if (pathname.startsWith('/dashboard/inventory/receive')) return ['stock.receive'];
  if (pathname.startsWith('/dashboard/inventory/adjust')) return ['stock.adjust'];
  if (pathname.startsWith('/dashboard/inventory/barcode')) return ['stock.scan', 'stock.read'];
  if (pathname.startsWith('/dashboard/inventory')) return ['stock.read', 'stock.scan'];
  if (pathname.startsWith('/dashboard/sales/orders')) {
    if (pathname.includes('/fulfill')) return ['orders.fulfill'];
    if (pathname.includes('/new')) return ['orders.create'];
    if (pathname.includes('/edit')) return ['orders.update.own', 'orders.update.all'];
    return ['orders.read.own', 'orders.read.all'];
  }
  if (pathname.startsWith('/dashboard/sales/payments')) return ['payments.read', 'payments.receive'];
  if (pathname.startsWith('/dashboard/sales/history') || pathname.startsWith('/dashboard/sales/records')) {
    if (pathname.includes('/return')) return ['sales.return'];
    return ['sales.read.own', 'sales.read.all'];
  }
  return [];
}
