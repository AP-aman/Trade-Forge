'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { RefreshCw, RotateCcw, Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { adminApi } from '@/lib/api';
import { formatMoney } from '@/lib/format';

export default function AdminPage() {
  const router = useRouter();
  const { isAuthenticated, isAdmin, loading: authLoading } = useAuth();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [resettingId, setResettingId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadAdminData = useCallback(async () => {
    if (!isAuthenticated || !isAdmin) return;
    setLoading(true);
    try {
      const [statsData, usersData] = await Promise.all([
        adminApi.getStats(),
        adminApi.getUsers({ limit: 30, ...(search.trim() ? { search: search.trim() } : {}) }),
      ]);
      setStats(statsData);
      setUsers(usersData.users || []);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, isAdmin, search]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace('/login');
      return;
    }
    if (!authLoading && isAuthenticated && isAdmin) {
      loadAdminData();
    }
  }, [authLoading, isAuthenticated, isAdmin, loadAdminData, router]);

  if (authLoading || !isAuthenticated) {
    return null;
  }

  const handleResetWallet = async (targetUser) => {
    setResettingId(targetUser._id);
    setFeedback(null);
    try {
      const res = await adminApi.resetWallet(targetUser._id);
      setFeedback({
        type: 'success',
        message: `Fairly reset ${targetUser.email} to ₹1,00,000 (${res.resetSummary.cancelledOpenOrders} open orders cancelled).`,
      });
      await loadAdminData();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setResettingId(null);
    }
  };

  if (!authLoading && (!isAuthenticated || !isAdmin)) {
    return (
      <div className="mx-auto my-12 max-w-md rounded-xl border border-rose-500/40 bg-[#111622] p-8 text-center">
        <ShieldAlert className="mx-auto mb-3 h-8 w-8 text-rose-400" />
        <h1 className="text-lg font-bold text-white">403 — Forbidden</h1>
        <p className="mt-1 text-xs text-slate-400">
          This governance console requires an Admin role verified by RBAC middleware.
        </p>
      </div>
    );
  }

  const infra = stats?.infrastructure;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-6 w-6 text-amber-400" />
          <div>
            <h1 className="text-xl font-bold text-white">Admin Governance Panel</h1>
            <p className="text-xs text-slate-400">
              Platform infrastructure monitor, active algo bots & fair ACID wallet resets
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={loadAdminData}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#253047] bg-[#151b28] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {feedback && (
        <div
          className={`rounded-lg border px-4 py-2.5 text-xs ${
            feedback.type === 'success'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {stats && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#1f293d] bg-[#111622] p-4">
            <div className="text-xs text-slate-400">Registered Accounts</div>
            <p className="tabular-nums mt-2 text-2xl font-bold text-white">
              {stats.users.total}
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              Traders: {stats.users.traders} · Admins: {stats.users.admins}
            </p>
          </div>

          <div className="rounded-xl border border-[#1f293d] bg-[#111622] p-4">
            <div className="text-xs text-slate-400">Orders & Active Bots</div>
            <p className="tabular-nums mt-2 text-2xl font-bold text-white">
              {stats.orders.total} Orders
            </p>
            <p className="mt-1 text-[11px] text-emerald-300">
              Active Algo Bots: {stats.strategies.active} · Open Orders: {stats.orders.open}
            </p>
          </div>

          <div className="rounded-xl border border-[#1f293d] bg-[#111622] p-4">
            <div className="text-xs text-slate-400">Datastores Health</div>
            <p className="mt-2 text-sm font-semibold text-emerald-300">
              MongoDB: {infra.mongodb}
            </p>
            <p className="mt-1 text-sm font-semibold text-emerald-300">
              Redis: {infra.redis}
            </p>
          </div>

          <div className="rounded-xl border border-[#1f293d] bg-[#111622] p-4">
            <div className="text-xs text-slate-400">BullMQ & Circuit Breakers</div>
            <p className="mt-2 text-xs text-slate-200">
              Queue Completed: {infra.postTradeQueue?.counts?.completed ?? 0} · Failed:{' '}
              {infra.postTradeQueue?.counts?.failed ?? 0}
            </p>
            <p className="mt-1 text-xs text-slate-300">
              Breakers:{' '}
              {infra.circuitBreakers?.tickBreaker?.opened ||
              infra.circuitBreakers?.candleBreaker?.opened
                ? 'OPEN (Mock Fallback)'
                : 'CLOSED (Healthy)'}
            </p>
          </div>
        </div>
      )}

      {/* Traders Table */}
      <section className="rounded-xl border border-[#1f293d] bg-[#111622] p-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-white">Traders & Wallets</h2>
          <div className="relative">
            <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or email..."
              className="rounded-lg border border-[#253047] bg-[#0b0e14] py-1.5 pl-8 pr-3 text-xs text-white outline-none focus:border-amber-400"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#1f293d] text-[11px] uppercase text-slate-400">
                <th className="pb-2">User</th>
                <th className="pb-2">Email</th>
                <th className="pb-2">Role</th>
                <th className="pb-2 text-right">Available Cash</th>
                <th className="pb-2 text-right">Locked</th>
                <th className="pb-2 text-right">Governance Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1a2234]">
              {users.map((u) => (
                <tr key={u._id} className="hover:bg-[#151b28]/60">
                  <td className="py-2.5 font-semibold text-white">{u.name}</td>
                  <td className="py-2.5 text-slate-300">{u.email}</td>
                  <td className="py-2.5">
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                        u.role === 'admin'
                          ? 'bg-amber-500/15 text-amber-300'
                          : 'bg-slate-700/60 text-slate-300'
                      }`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="tabular-nums py-2.5 text-right text-white">
                    {formatMoney(u.wallet?.balance || '0', u.wallet?.currency || 'INR')}
                  </td>
                  <td className="tabular-nums py-2.5 text-right text-amber-300">
                    {formatMoney(u.wallet?.lockedBalance || '0', u.wallet?.currency || 'INR')}
                  </td>
                  <td className="py-2.5 text-right">
                    {u.role === 'admin' ? (
                      <span className="text-[11px] text-slate-500">Protected</span>
                    ) : (
                      <button
                        type="button"
                        disabled={resettingId === u._id}
                        onClick={() => handleResetWallet(u)}
                        className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/20 disabled:opacity-50"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Reset ₹1,00,000
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
