'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  MessageSquare,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Star,
} from 'lucide-react';
import AuroraSearchInput from '@/components/AuroraSearchInput';
import ConfirmModal from '@/components/ConfirmModal';
import PageSkeleton from '@/components/PageSkeleton';
import { useAuth } from '@/context/AuthContext';
import { adminApi } from '@/lib/api';
import { formatMoney } from '@/lib/format';

const ROLE_CYCLE = ['', 'user', 'admin'];
const ROLE_LABELS = {
  '': 'All roles',
  user: 'Traders only',
  admin: 'Admins only',
};

const FEEDBACK_FILTERS = [
  { value: '', label: 'All' },
  { value: 'NEW', label: 'New' },
  { value: 'REVIEWED', label: 'Reviewed' },
  { value: 'RESOLVED', label: 'Resolved' },
];

const FEEDBACK_STATUS_STYLES = {
  NEW: 'border-[#5ef316]/40 bg-[#5ef316]/10 text-[#5ef316]',
  REVIEWED: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  RESOLVED: 'border-slate-500/40 bg-slate-700/40 text-slate-300',
};

const FEEDBACK_CATEGORY_LABELS = {
  UI_UX: 'UI / UX',
  BUG: 'Bug Report',
  FEATURE: 'Feature Idea',
  ALGO_ENGINE: 'Algo Engine',
  OTHER: 'Other',
};

function PaginationBar({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;
  return (
    <div className="mt-3 flex items-center justify-end gap-2 text-xs">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(Math.max(1, page - 1))}
        className="rounded border border-[#2a2c30] px-2.5 py-1 text-slate-300 disabled:opacity-40"
      >
        Prev
      </button>
      <span className="text-slate-400">
        Page {page} / {totalPages}
      </span>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="rounded border border-[#2a2c30] px-2.5 py-1 text-slate-300 disabled:opacity-40"
      >
        Next
      </button>
    </div>
  );
}

export default function AdminPage() {
  const router = useRouter();
  const { isAuthenticated, isAdmin, loading: authLoading } = useAuth();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [usersPage, setUsersPage] = useState(1);
  const [usersPagination, setUsersPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [resettingId, setResettingId] = useState(null);
  const [pendingResetUser, setPendingResetUser] = useState(null);
  const [userFeedbackList, setUserFeedbackList] = useState([]);
  const [feedbackSummary, setFeedbackSummary] = useState(null);
  const [feedbackStatusFilter, setFeedbackStatusFilter] = useState('');
  const [fbPage, setFbPage] = useState(1);
  const [fbPagination, setFbPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [updatingFeedbackId, setUpdatingFeedbackId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setUsersPage(1);
      setDebouncedSearch(search.trim());
    }, 300);
    return () => window.clearTimeout(t);
  }, [search]);

  const loadAdminData = useCallback(async () => {
    if (!isAuthenticated || !isAdmin) return;
    setLoading(true);
    try {
      const [statsData, usersData, fbData] = await Promise.all([
        adminApi.getStats(),
        adminApi.getUsers({
          page: usersPage,
          limit: 20,
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
          ...(roleFilter ? { role: roleFilter } : {}),
        }),
        adminApi.getFeedback({
          page: fbPage,
          limit: 20,
          ...(feedbackStatusFilter ? { status: feedbackStatusFilter } : {}),
        }),
      ]);
      setStats(statsData);
      setUsers(usersData.users || []);
      setUsersPagination(usersData.pagination || { page: 1, totalPages: 1, total: 0 });
      setUserFeedbackList(fbData.feedback || []);
      setFeedbackSummary(fbData.summary || null);
      setFbPagination(fbData.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, isAdmin, usersPage, debouncedSearch, roleFilter, fbPage, feedbackStatusFilter]);

  const cycleRoleFilter = () => {
    setUsersPage(1);
    setRoleFilter((prev) => {
      const idx = ROLE_CYCLE.indexOf(prev);
      return ROLE_CYCLE[(idx + 1) % ROLE_CYCLE.length];
    });
  };

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace('/login');
      return;
    }
    if (!authLoading && isAuthenticated && isAdmin) {
      loadAdminData();
    }
  }, [authLoading, isAuthenticated, isAdmin, loadAdminData, router]);

  if (authLoading) {
    return <PageSkeleton variant="admin" />;
  }

  if (!isAuthenticated) {
    return null;
  }

  const handleResetWallet = async () => {
    if (!pendingResetUser) return;
    const targetUser = pendingResetUser;
    setResettingId(targetUser._id);
    setFeedback(null);
    try {
      const res = await adminApi.resetWallet(targetUser._id);
      setFeedback({
        type: 'success',
        message: `Fairly reset ${targetUser.email} to ₹1,00,000 (${res.resetSummary.cancelledOpenOrders} open orders cancelled).`,
      });
      setPendingResetUser(null);
      await loadAdminData();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setResettingId(null);
    }
  };

  const handleUpdateFeedbackStatus = async (itemId, nextStatus) => {
    setUpdatingFeedbackId(itemId);
    setFeedback(null);
    try {
      await adminApi.updateFeedbackStatus(itemId, nextStatus);
      await loadAdminData();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setUpdatingFeedbackId(null);
    }
  };

  if (!authLoading && (!isAuthenticated || !isAdmin)) {
    return (
      <div className="tf-card mx-auto my-12 max-w-md border-rose-500/40 p-8 text-center">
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
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#2a2c30] bg-[#181a1d] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-emerald-500/40"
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
          <div className="tf-card p-4">
            <div className="text-xs text-slate-400">Registered Accounts</div>
            <p className="tabular-nums mt-2 text-2xl font-bold text-white">
              {stats.users.total}
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              Traders: {stats.users.traders} · Admins: {stats.users.admins}
            </p>
          </div>

          <div className="tf-card p-4">
            <div className="text-xs text-slate-400">Orders &amp; Active Bots</div>
            <p className="tabular-nums mt-2 text-2xl font-bold text-white">
              {stats.orders.total} Orders
            </p>
            <p className="mt-1 text-[11px] text-emerald-300">
              Active Algo Bots: {stats.strategies.active} · Open Orders: {stats.orders.open}
            </p>
          </div>

          <div className="tf-card p-4">
            <div className="text-xs text-slate-400">System Status</div>
            <p className="mt-2 text-sm font-semibold text-emerald-300">
              MongoDB: {infra.mongodb}
            </p>
            <p className="mt-1 text-sm font-semibold text-emerald-300">
              Redis: {infra.redis}
            </p>
          </div>

          <div className="tf-card p-4">
            <div className="text-xs text-slate-400">BullMQ &amp; Circuit Breakers</div>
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
      <section className="tf-card p-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <h2 className="text-sm font-semibold text-white">Traders &amp; Wallets</h2>
            {roleFilter && (
              <span className="rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                {ROLE_LABELS[roleFilter]}
              </span>
            )}
          </div>
          <AuroraSearchInput
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email..."
            onFilterClick={cycleRoleFilter}
            filterActive={Boolean(roleFilter)}
            filterTitle={`Role filter: ${ROLE_LABELS[roleFilter]} (click to cycle)`}
            ariaLabel="Search traders by name or email"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#242629] text-[11px] uppercase text-slate-400">
                <th className="pb-2">User</th>
                <th className="pb-2">Email</th>
                <th className="pb-2">Role</th>
                <th className="pb-2 text-right">Available Cash</th>
                <th className="pb-2 text-right">Locked</th>
                <th className="pb-2 text-right">Governance Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#202226]">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400">
                    No accounts match your search or role filter.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                <tr key={u._id} className="hover:bg-[#181a1d]/70">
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
                        onClick={() => setPendingResetUser(u)}
                        className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/20 disabled:opacity-50"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Reset ₹1,00,000
                      </button>
                    )}
                  </td>
                </tr>
              ))
              )}
            </tbody>
          </table>
        </div>

        <PaginationBar
          page={usersPagination.page}
          totalPages={usersPagination.totalPages}
          onPageChange={setUsersPage}
        />
      </section>

      {/* Website Feedback Inbox */}
      <section className="tf-card p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4 border-b border-[#242629] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#5ef316]/30 bg-[#5ef316]/10 text-[#5ef316]">
              <MessageSquare className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">
                Website Feedback Inbox
              </h2>
              <p className="text-[11px] text-slate-400">
                Total: {feedbackSummary?.totalAll ?? 0} · New: {feedbackSummary?.newCount ?? 0} · Avg Rating:{' '}
                <span className="font-semibold text-[#5ef316]">
                  {feedbackSummary?.averageRating || '0.0'}/5
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {FEEDBACK_FILTERS.map((filterOption) => {
              const active = feedbackStatusFilter === filterOption.value;
              return (
                <button
                  key={filterOption.value || 'ALL'}
                  type="button"
                  onClick={() => {
                    setFbPage(1);
                    setFeedbackStatusFilter(filterOption.value);
                  }}
                  className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                    active
                      ? 'border-[#5ef316] bg-[#5ef316] text-[#08090a]'
                      : 'border-[#26282b] bg-[#08090a] text-slate-300 hover:border-[#5ef316]/45 hover:text-white'
                  }`}
                >
                  {filterOption.label}
                </button>
              );
            })}
          </div>
        </div>

        {userFeedbackList.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#26282b] bg-[#08090a]/60 px-4 py-8 text-center text-xs text-slate-400">
            No feedback entries match this filter yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {userFeedbackList.map((item) => (
              <article
                key={item._id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-[#242629] bg-[#0b0d0e] p-4"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          FEEDBACK_STATUS_STYLES[item.status] || FEEDBACK_STATUS_STYLES.NEW
                        }`}
                      >
                        {item.status}
                      </span>
                      <span className="rounded-full border border-[#2a2c30] bg-[#141619] px-2 py-0.5 font-mono text-[10px] text-slate-300">
                        {FEEDBACK_CATEGORY_LABELS[item.category] || item.category}
                      </span>
                      <span className="rounded-full border border-[#2a2c30] bg-[#141619] px-2 py-0.5 font-mono text-[10px] text-slate-400">
                        {item.pagePath || '/'}
                      </span>
                    </div>

                    <div className="flex items-center gap-0.5 text-[#5ef316]">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-3.5 w-3.5 ${
                            star <= item.rating ? 'fill-[#5ef316]' : 'text-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-200">
                    {item.message}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1d1f23] pt-3">
                  <div className="text-[11px] text-slate-400">
                    <span className="font-semibold text-white">
                      {item.name || 'Guest Trader'}
                    </span>
                    {item.email ? ` · ${item.email}` : ''}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {item.status !== 'REVIEWED' && (
                      <button
                        type="button"
                        disabled={updatingFeedbackId === item._id}
                        onClick={() => handleUpdateFeedbackStatus(item._id, 'REVIEWED')}
                        className="rounded-md border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[10px] font-semibold text-amber-300 transition hover:bg-amber-500/20 disabled:opacity-50"
                      >
                        Mark Reviewed
                      </button>
                    )}
                    {item.status !== 'RESOLVED' ? (
                      <button
                        type="button"
                        disabled={updatingFeedbackId === item._id}
                        onClick={() => handleUpdateFeedbackStatus(item._id, 'RESOLVED')}
                        className="rounded-md border border-[#5ef316]/40 bg-[#5ef316]/10 px-2 py-1 text-[10px] font-semibold text-[#5ef316] transition hover:bg-[#5ef316]/20 disabled:opacity-50"
                      >
                        Resolve
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={updatingFeedbackId === item._id}
                        onClick={() => handleUpdateFeedbackStatus(item._id, 'NEW')}
                        className="rounded-md border border-slate-600 bg-slate-800/80 px-2 py-1 text-[10px] font-semibold text-slate-300 transition hover:text-white disabled:opacity-50"
                      >
                        Reopen
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        <PaginationBar
          page={fbPagination.page}
          totalPages={fbPagination.totalPages}
          onPageChange={setFbPage}
        />
      </section>

      <ConfirmModal
        open={Boolean(pendingResetUser)}
        title="Reset Trader Paper Wallet?"
        description={
          pendingResetUser
            ? `This will cancel all open orders and restore ${pendingResetUser.email}'s paper cash to ₹1,00,000 inside an ACID transaction.`
            : ''
        }
        confirmLabel="Reset to ₹1,00,000"
        variant="warning"
        busy={Boolean(pendingResetUser && resettingId === pendingResetUser._id)}
        onCancel={() => setPendingResetUser(null)}
        onConfirm={handleResetWallet}
      />
    </div>
  );
}
