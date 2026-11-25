'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { accessApi, type DiscountLimits, type PermissionCatalog } from '@/lib/access-api';
import type { AccessAudit, AccessPage, AccessRole, AccessUser } from '@/lib/access';

type Tab = 'users' | 'roles' | 'discounts' | 'audit';
const card = 'rounded-[28px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_55px_-36px_rgba(15,23,42,0.35)] dark:border-slate-700 dark:bg-slate-800/90';
const input = 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-sky-400 dark:border-slate-600 dark:bg-slate-700';
const button = 'rounded-xl bg-slate-950 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 dark:bg-sky-700';

export default function AccessManagementPage() {
  const { access, refreshAccess } = useAuth();
  const [tab, setTab] = useState<Tab>('users');
  const [roles, setRoles] = useState<AccessRole[]>([]);
  const [users, setUsers] = useState<AccessPage<AccessUser> | null>(null);
  const [audit, setAudit] = useState<AccessPage<AccessAudit> | null>(null);
  const [catalog, setCatalog] = useState<PermissionCatalog | null>(null);
  const [limits, setLimits] = useState<DiscountLimits | null>(null);
  const [userPage, setUserPage] = useState(1);
  const [auditPage, setAuditPage] = useState(1);
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [roleId, setRoleId] = useState('');
  const [roleName, setRoleName] = useState('');
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const canManageAccess = !!access?.permissions.includes('access.manage');
  const canManageUsers = !!access?.permissions.includes('users.manage');
  const canManageSettings = !!access?.permissions.includes('settings.manage');
  const canReadAudit = !!access?.permissions.includes('audit.read');
  const tabs: { key: Tab; label: string; allowed: boolean }[] = [
    { key: 'users', label: 'Users', allowed: canManageUsers },
    { key: 'roles', label: 'Roles & permissions', allowed: canManageAccess },
    { key: 'discounts', label: 'Discount limits', allowed: canManageSettings },
    { key: 'audit', label: 'Audit log', allowed: canReadAudit },
  ];

  const load = useCallback(async () => {
    if (!access) return;
    setLoading(true);
    setError('');
    try {
      const [nextRoles, nextUsers, nextCatalog, nextLimits, nextAudit] = await Promise.all([
        canManageAccess || canManageUsers ? accessApi.roles() : Promise.resolve(null),
        canManageUsers ? accessApi.users(userPage) : Promise.resolve(null),
        canManageAccess ? accessApi.permissions() : Promise.resolve(null),
        canManageSettings ? accessApi.discountLimits() : Promise.resolve(null),
        canReadAudit ? accessApi.auditLogs(auditPage) : Promise.resolve(null),
      ]);
      if (nextRoles) setRoles(nextRoles.items);
      if (nextUsers) setUsers(nextUsers);
      if (nextCatalog) setCatalog(nextCatalog);
      if (nextLimits) setLimits(nextLimits);
      if (nextAudit) setAudit(nextAudit);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load access settings.');
    } finally {
      setLoading(false);
    }
  }, [access, auditPage, canManageAccess, canManageSettings, canManageUsers, canReadAudit, userPage]);

  useEffect(() => { void load(); }, [load]);

  const submit = async (action: () => Promise<unknown>, success: string) => {
    setBusy(true); setError(''); setMessage('');
    try {
      await action();
      setMessage(success);
      await Promise.all([load(), refreshAccess()]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The change could not be saved.');
    } finally { setBusy(false); }
  };

  const selectRole = (role: AccessRole | null) => {
    setSelectedRoleId(role?.id ?? null);
    setRoleName(role?.name ?? '');
    setSelectedPermissions(role?.permissions ?? []);
    setError(''); setMessage('');
  };

  if (!access) return null;
  return <div className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
    <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-sky-700">Access Management</p><h1 className="mt-1 text-2xl font-semibold">Team roles and access</h1><p className="mt-1 text-sm text-slate-500">Changes take effect on the next backend request. The backend enforces all permissions.</p></div>
    <div className="flex flex-wrap gap-2">{tabs.filter(item => item.allowed).map(item => <button key={item.key} type="button" onClick={() => { setTab(item.key); setError(''); setMessage(''); }} className={`rounded-xl px-4 py-2 text-sm font-semibold ${tab === item.key ? 'bg-slate-950 text-white dark:bg-sky-700' : 'bg-white text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{item.label}</button>)}</div>
    {error && <div role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{error} <button type="button" onClick={() => void load()} className="underline">Try again</button></div>}
    {message && <div role="status" className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">{message}</div>}
    {loading && <p role="status" className="text-sm text-slate-500">Loading access settings…</p>}

    {tab === 'users' && canManageUsers && <div className="space-y-5">
      <form className={card} onSubmit={event => { event.preventDefault(); const id = Number(roleId); if (!email.trim() || !Number.isSafeInteger(id) || id <= 0) { setError('Enter an email and choose a role.'); return; } void submit(() => accessApi.createUser({ email: email.trim(), mobile: mobile.trim() || undefined, roleId: id }), 'User created. They can set their password using the setup email.'); setEmail(''); setMobile(''); setRoleId(''); }}><h2 className="mb-4 text-lg font-semibold">Add a user</h2><div className="grid gap-3 sm:grid-cols-3"><label className="text-sm">Email<input className={input} type="email" value={email} onChange={event => setEmail(event.target.value)} required /></label><label className="text-sm">Mobile (optional)<input className={input} value={mobile} onChange={event => setMobile(event.target.value)} /></label><label className="text-sm">Role<select className={input} value={roleId} onChange={event => setRoleId(event.target.value)} required><option value="">Choose role</option>{roles.filter(role => role.active).map(role => <option key={role.id} value={role.id}>{role.name}</option>)}</select></label></div><button className={`${button} mt-4`} disabled={busy}>Create user</button></form>
      <section className={`${card} overflow-x-auto`}><h2 className="mb-4 text-lg font-semibold">Users</h2><table className="w-full text-left text-sm"><thead className="text-xs uppercase text-slate-500"><tr>{['Email', 'Role', 'Status', 'Password', 'Actions'].map(label => <th className="px-3 py-2" key={label}>{label}</th>)}</tr></thead><tbody>{users?.items.map(user => <tr key={user.id} className="border-t border-slate-100 dark:border-slate-700"><td className="px-3 py-3">{user.email}</td><td className="px-3 py-3"><select aria-label={`Role for ${user.email}`} className={input} value={user.roleId} disabled={busy || user.id === access.user.id} onChange={event => void submit(() => accessApi.updateUser(user.id, { roleId: Number(event.target.value) }), `Role updated for ${user.email}.`)}>{roles.filter(role => role.active || role.id === user.roleId).map(role => <option key={role.id} value={role.id}>{role.name}</option>)}</select></td><td className="px-3 py-3">{user.active ? 'Active' : 'Inactive'}</td><td className="px-3 py-3">{user.mustSetPassword ? 'Setup needed' : 'Set'}</td><td className="px-3 py-3"><button className="font-semibold text-sky-700 disabled:opacity-50" type="button" disabled={busy || user.id === access.user.id} onClick={() => void submit(() => accessApi.updateUser(user.id, { active: !user.active }), `${user.email} ${user.active ? 'deactivated' : 'activated'}.`)}>{user.active ? 'Deactivate' : 'Activate'}</button></td></tr>)}</tbody></table>{!users?.items.length && <p className="py-5 text-sm text-slate-500">No users found.</p>}<Pager page={userPage} pageCount={users?.pageCount ?? 1} onChange={setUserPage} /></section>
    </div>}

    {tab === 'roles' && canManageAccess && <div className="grid gap-5 lg:grid-cols-[15rem_1fr]"><section className={card}><h2 className="mb-3 font-semibold">Roles</h2><div className="space-y-1">{roles.map(role => <button key={role.id} type="button" onClick={() => selectRole(role)} className={`block w-full rounded-lg px-3 py-2 text-left text-sm ${selectedRoleId === role.id ? 'bg-sky-100 text-sky-900 dark:bg-sky-900/40' : 'hover:bg-slate-100 dark:hover:bg-slate-700'}`}>{role.name}{!role.active && ' (inactive)'}</button>)}</div><button type="button" onClick={() => selectRole(null)} className="mt-4 text-sm font-semibold text-sky-700">+ New role</button></section><form className={card} onSubmit={event => { event.preventDefault(); if (!roleName.trim()) { setError('Enter a role name.'); return; } void submit(() => selectedRoleId ? accessApi.updateRole(selectedRoleId, { name: roleName.trim(), permissions: selectedPermissions }) : accessApi.createRole({ name: roleName.trim(), permissions: selectedPermissions }), 'Role saved.'); }}><h2 className="mb-4 text-lg font-semibold">{selectedRoleId ? 'Edit role' : 'Create role'}</h2><label className="block text-sm">Role name<input className={input} value={roleName} onChange={event => setRoleName(event.target.value)} required disabled={roles.find(role => role.id === selectedRoleId)?.systemKey === 'super_admin'} /></label><p className="mt-4 text-xs text-slate-500">Reserved permissions are available only to the fixed Super Admin role.</p><div className="mt-3 grid max-h-96 gap-2 overflow-y-auto sm:grid-cols-2">{catalog?.permissions.filter(key => !catalog.superAdminOnly.includes(key)).map(key => <label key={key} className="flex items-center gap-2 rounded-lg border border-slate-100 p-2 text-sm dark:border-slate-700"><input type="checkbox" checked={selectedPermissions.includes(key)} disabled={roles.find(role => role.id === selectedRoleId)?.systemKey === 'super_admin'} onChange={event => setSelectedPermissions(current => event.target.checked ? [...current, key] : current.filter(value => value !== key))} />{key}</label>)}</div>{roles.find(role => role.id === selectedRoleId)?.systemKey !== 'super_admin' && <button className={`${button} mt-5`} disabled={busy}>Save role</button>}</form></div>}

    {tab === 'discounts' && canManageSettings && <form className={card} onSubmit={event => { event.preventDefault(); if (limits && limits.maximumPercentage >= 0 && limits.maximumPercentage <= 100 && limits.maximumAmount >= 0) void submit(() => accessApi.updateDiscountLimits(limits), 'Discount limits updated.'); else setError('Enter a percentage from 0 to 100 and a non-negative amount.'); }}><h2 className="text-lg font-semibold">Cashier discount limits</h2><p className="mt-1 text-sm text-slate-500">Both limits must be satisfied. Zero disallows discounts unless the role has override permission.</p><div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-sm">Maximum percentage<input className={input} type="text" inputMode="decimal" value={limits?.maximumPercentage ?? ''} onChange={event => setLimits(current => current ? { ...current, maximumPercentage: Number(event.target.value) } : null)} /></label><label className="text-sm">Maximum amount<input className={input} type="text" inputMode="decimal" value={limits?.maximumAmount ?? ''} onChange={event => setLimits(current => current ? { ...current, maximumAmount: Number(event.target.value) } : null)} /></label></div><button className={`${button} mt-4`} disabled={busy || !limits}>Save limits</button></form>}

    {tab === 'audit' && canReadAudit && <section className={card}><h2 className="mb-4 text-lg font-semibold">Audit log</h2><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-xs uppercase text-slate-500"><tr>{['When', 'Actor', 'Action', 'Outcome', 'Target'].map(label => <th key={label} className="px-3 py-2">{label}</th>)}</tr></thead><tbody>{audit?.items.map(entry => <tr key={entry.id} className="border-t border-slate-100 dark:border-slate-700"><td className="whitespace-nowrap px-3 py-3">{new Date(entry.occurredAt).toLocaleString()}</td><td className="px-3 py-3">{entry.actorId ?? 'System'}</td><td className="px-3 py-3">{entry.action}</td><td className="px-3 py-3">{entry.outcome}</td><td className="px-3 py-3 font-mono text-xs">{Object.entries(entry.target).map(([key, value]) => `${key}: ${String(value)}`).join(', ') || '—'}</td></tr>)}</tbody></table></div>{!audit?.items.length && <p className="py-5 text-sm text-slate-500">No audit entries found.</p>}<Pager page={auditPage} pageCount={audit?.pageCount ?? 1} onChange={setAuditPage} /></section>}
  </div>;
}

function Pager({ page, pageCount, onChange }: { page: number; pageCount: number; onChange: (page: number) => void }) {
  return <div className="mt-4 flex items-center justify-end gap-3 border-t border-slate-100 pt-4 text-sm dark:border-slate-700"><button type="button" className="text-sky-700 disabled:text-slate-400" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button><span>Page {page} of {Math.max(1, pageCount)}</span><button type="button" className="text-sky-700 disabled:text-slate-400" disabled={page >= pageCount} onClick={() => onChange(page + 1)}>Next</button></div>;
}
