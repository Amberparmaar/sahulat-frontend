import React, { useCallback, useEffect, useState } from 'react';
import {
  BadgeCheck,
  CheckCircle2,
  ClipboardList,
  Download,
  FileCheck2,
  Home,
  KeyRound,
  Printer,
  ShieldAlert,
  TrendingUp,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import api from '../api/axios.js';
import { useNotifications } from '../context/NotificationContext.jsx';
import { DashboardLayout } from '../components/DashboardLayout.jsx';
import { BookingDetailModal } from '../components/BookingDetailModal.jsx';
import { ReceiptModal } from '../components/ReceiptModal.jsx';
import { BarTrendChart, DualLineTrendChart } from '../components/Charts.jsx';

export default function AdminDashboard() {
  const { lastBookingUpdateAt } = useNotifications();
  const [activeTab, setActiveTab] = useState('overview');

  const [overview, setOverview] = useState(null);
  const [providers, setProviders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [categories, setCategories] = useState([]);
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Right-rail filters
  const [draftArea, setDraftArea] = useState('All');
  const [draftCategory, setDraftCategory] = useState('All');
  const [draftStatus, setDraftStatus] = useState('All');
  const [appliedArea, setAppliedArea] = useState('All');
  const [appliedCategory, setAppliedCategory] = useState('All');
  const [appliedStatus, setAppliedStatus] = useState('All');

  // Modals & forms
  const [reviewingProvider, setReviewingProvider] = useState(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [selectedBookingId, setSelectedBookingId] = useState(null);
  const [receiptBookingId, setReceiptBookingId] = useState(null);

  const [newCatName, setNewCatName] = useState('');
  const [newCatGroup, setNewCatGroup] = useState('Home Services');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [generatedInvite, setGeneratedInvite] = useState('');

  const loadAdminData = useCallback(async () => {
    try {
      setLoading(true);
      const filterParams = {
        area: appliedArea !== 'All' ? appliedArea : undefined,
        categoryId: appliedCategory !== 'All' ? appliedCategory : undefined,
        status: appliedStatus !== 'All' ? appliedStatus : undefined,
      };

      const [ovRes, provRes, custRes, bookRes, catRes, areaRes] = await Promise.all([
        api.get('/admin/overview', { params: filterParams }),
        api.get('/admin/providers'),
        api.get('/admin/customers'),
        api.get('/admin/bookings', { params: filterParams }),
        api.get('/marketplace/categories'),
        api.get('/marketplace/areas'),
      ]);

      setOverview(ovRes.data?.data || null);
      setProviders(provRes.data?.data?.providers || []);
      setCustomers(custRes.data?.data?.customers || []);
      setBookings(bookRes.data?.data?.bookings || []);
      setCategories(catRes.data?.data?.categories || []);
      setAreas(areaRes.data?.data?.areas || []);
    } catch (err) {
      setErrorMsg(err.friendlyMessage || 'Failed to load admin console.');
    } finally {
      setLoading(false);
    }
  }, [appliedArea, appliedCategory, appliedStatus]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData, lastBookingUpdateAt]);

  const handleVerifyDecision = async (providerId, decision) => {
    try {
      setErrorMsg('');
      await api.patch(`/admin/providers/${providerId}/verify`, {
        verificationStatus: decision,
        verificationNotes: reviewNotes,
      });
      setReviewingProvider(null);
      setReviewNotes('');
      setNotice(`Provider application marked as ${decision}.`);
      await loadAdminData();
    } catch (err) {
      setErrorMsg(err.friendlyMessage || 'Could not update verification status.');
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    try {
      setErrorMsg('');
      await api.post('/admin/categories', {
        name: newCatName,
        group: newCatGroup,
        description: newCatDesc,
      });
      setNewCatName('');
      setNewCatDesc('');
      setNotice('New service category created.');
      await loadAdminData();
    } catch (err) {
      setErrorMsg(err.friendlyMessage || 'Could not create category.');
    }
  };

  const handleGenerateInvite = async () => {
    try {
      setErrorMsg('');
      const res = await api.post('/admin/invites', { label: 'Admin Dashboard Invite' });
      setGeneratedInvite(res.data?.data?.inviteCode || '');
      setNotice('Single-use Admin Invite Code generated (valid for 7 days).');
    } catch (err) {
      setErrorMsg(err.friendlyMessage || 'Could not generate invite code.');
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await api.get('/admin/bookings/export-csv', { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'sahulat-bookings-report.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setErrorMsg(err.friendlyMessage || 'CSV export failed.');
    }
  };

  const stats = overview?.stats || {};

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Home },
    { id: 'verifications', label: 'Verifications', icon: FileCheck2 },
    { id: 'bookings', label: 'All Bookings', icon: ClipboardList },
    { id: 'governance', label: 'Users & Categories', icon: Users },
  ];

  const kpis = [
    {
      label: 'Total Customers',
      value: String(stats.totalCustomers ?? 0),
      subtext: 'Registered households',
      badgeText: 'Active marketplace',
      tone: 'info',
      icon: Users,
    },
    {
      label: 'Verified Providers',
      value: String(stats.verifiedProviders ?? 0),
      subtext: `${stats.rejectedProviders ?? 0} rejected · ${stats.totalProviders ?? 0} total`,
      badgeText: 'Badge active',
      tone: 'positive',
      icon: BadgeCheck,
    },
    {
      label: 'Pending Review',
      value: String(stats.pendingVerifications ?? 0),
      subtext: 'Provider applications',
      badgeText: (stats.pendingVerifications ?? 0) > 0 ? 'Action needed' : 'Queue clear',
      tone: (stats.pendingVerifications ?? 0) > 0 ? 'warning' : 'positive',
      icon: ShieldAlert,
    },
    {
      label: 'Total Bookings',
      value: String(stats.totalBookings ?? 0),
      subtext: `${stats.paidBookingsCount ?? 0} paid orders`,
      badgeText: 'Filtered view',
      tone: 'info',
      icon: ClipboardList,
    },
    {
      label: 'Simulated Revenue',
      value: `PKR ${Number(stats.simulatedRevenue ?? 0).toLocaleString()}`,
      subtext: 'Settled wallet payments',
      badgeText: 'PKR Ledger',
      tone: 'positive',
      icon: TrendingUp,
    },
  ];

  const filterSlot = (
    <div className="space-y-3.5">
      <div>
        <label className="block text-[11px] font-semibold text-slate-500 mb-1">Area</label>
        <select
          value={draftArea}
          onChange={(e) => setDraftArea(e.target.value)}
          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
        >
          <option value="All">All Areas</option>
          {areas.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-[11px] font-semibold text-slate-500 mb-1">Category</label>
        <select
          value={draftCategory}
          onChange={(e) => setDraftCategory(e.target.value)}
          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
        >
          <option value="All">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-[11px] font-semibold text-slate-500 mb-1">Status</label>
        <select
          value={draftStatus}
          onChange={(e) => setDraftStatus(e.target.value)}
          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
        >
          <option value="All">All Statuses</option>
          {['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled'].map(
            (s) => (
              <option key={s} value={s}>
                {s}
              </option>
            )
          )}
        </select>
      </div>
    </div>
  );

  return (
    <DashboardLayout
      title="Marketplace Operations Overview"
      subtitleMeta={{
        left: `Updated: ${new Date().toLocaleDateString()} · Live MongoDB Analytics`,
        right: 'Role: Marketplace Admin',
      }}
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      kpis={kpis}
      filterSlot={filterSlot}
      onApplyFilters={() => {
        setAppliedArea(draftArea);
        setAppliedCategory(draftCategory);
        setAppliedStatus(draftStatus);
      }}
      onResetFilters={() => {
        setDraftArea('All');
        setDraftCategory('All');
        setDraftStatus('All');
        setAppliedArea('All');
        setAppliedCategory('All');
        setAppliedStatus('All');
      }}
    >
      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
          {notice}
        </div>
      )}
      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
          {errorMsg}
        </div>
      )}

      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Main Figma Trend Chart */}
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Bookings by Status & Marketplace Volume
                </h2>
                <p className="text-xs text-slate-500">
                  Real-time MongoDB aggregation across customer bookings and provider fulfillments
                </p>
              </div>
              <div className="flex items-center gap-2 no-print">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export CSV
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B044B] text-white text-xs font-semibold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print PDF
                </button>
              </div>
            </div>
            <DualLineTrendChart
              primaryLabel="Bookings Count"
              secondaryLabel="Paid Volume (x1k PKR)"
              data={(overview?.bookingsByStatus || []).map((s) => ({
                label: s._id,
                a: s.count,
                b: Math.round((s.volume || 0) / 1000),
              }))}
            />
          </div>

          {/* 2-Column Split Charts (Category + Area) matching Figma */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Bookings by Service Category
                </h3>
                <p className="text-xs text-slate-500">Order volume and PKR value per category</p>
              </div>
              <BarTrendChart
                data={(overview?.bookingsByCategory || []).map((c) => ({
                  label: c.categoryName || 'Uncategorized',
                  value: c.count,
                  formatted: `${c.count} · PKR ${Number(c.revenue || 0).toLocaleString()}`,
                }))}
              />
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Demand by Area (Karachi / Lahore / Islamabad)
                </h3>
                <p className="text-xs text-slate-500">Geographic neighborhood distribution</p>
              </div>
              <BarTrendChart
                data={(overview?.bookingsByArea || []).map((a) => ({
                  label: a._id || 'Other',
                  value: a.count,
                  formatted: `${a.count} · PKR ${Number(a.revenue || 0).toLocaleString()}`,
                }))}
              />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'verifications' && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="font-display text-base font-bold text-slate-900">
              Provider Verification Queue ({providers.length})
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {providers.map((p) => (
              <div
                key={p._id}
                className="p-5 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50/70"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-display text-sm font-bold text-slate-900">
                      {p.businessName}
                    </p>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase ${
                        p.verificationStatus === 'verified'
                          ? 'bg-emerald-50 text-emerald-700'
                          : p.verificationStatus === 'rejected'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {p.verificationStatus}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Owner: {p.userId?.name} ({p.userId?.email}) · CNIC:{' '}
                    <span className="font-mono-tabular">{p.cnicNumber || 'Not entered'}</span> ·{' '}
                    {p.documents?.length || 0} document(s)
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Areas: {(p.areas || []).join(', ')}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setReviewingProvider(p);
                    setReviewNotes(p.verificationNotes || '');
                  }}
                  className="px-4 py-2 rounded-xl bg-[#0B044B] hover:bg-[#191075] text-white text-xs font-semibold cursor-pointer"
                >
                  Review Documents
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'bookings' && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-base font-bold text-slate-900">
              All Marketplace Bookings ({bookings.length})
            </h2>
            <div className="flex items-center gap-2 no-print">
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B044B] text-white text-xs font-semibold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Print Report
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 border-b border-slate-100">
                  <th className="py-3 px-4 font-semibold">Tracking</th>
                  <th className="py-3 px-4 font-semibold">Customer</th>
                  <th className="py-3 px-4 font-semibold">Provider</th>
                  <th className="py-3 px-4 font-semibold">Category & Area</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Amount</th>
                  <th className="py-3 px-4 font-semibold text-right no-print">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono-tabular font-bold text-[#0B044B]">
                      {b.trackingNumber}
                    </td>
                    <td className="py-3 px-4">{b.customerId?.name}</td>
                    <td className="py-3 px-4">{b.providerId?.businessName}</td>
                    <td className="py-3 px-4">
                      {b.categoryId?.name} · {b.area}
                    </td>
                    <td className="py-3 px-4 font-semibold">
                      {b.status} ({b.paymentStatus})
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular font-bold">
                      PKR {Number(b.amount).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right no-print">
                      <button
                        type="button"
                        onClick={() => setSelectedBookingId(b._id)}
                        className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold cursor-pointer"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {bookings.length === 0 && !loading && (
              <p className="p-8 text-center text-xs text-slate-500">
                No bookings match the selected filters.
              </p>
            )}
          </div>
        </div>
      )}

      {activeTab === 'governance' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Customers Management */}
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Manage Customers ({customers.length})
            </h2>
            <div className="divide-y divide-slate-100">
              {customers.map((c) => (
                <div key={c._id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900">{c.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {c.email} · {c.area}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.patch(`/admin/users/${c._id}/toggle-status`);
                      loadAdminData();
                    }}
                    className={`px-3 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                      c.isActive
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {c.isActive ? 'Active' : 'Suspended'}
                  </button>
                </div>
              ))}
            </div>

            {/* Single-Use Admin Invite Generator */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-900">Admin Invite Codes</p>
                  <p className="text-[11px] text-slate-500">
                    Generate a secure single-use invite code to register a new Admin.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleGenerateInvite}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0B044B] text-white text-xs font-semibold cursor-pointer shrink-0"
                >
                  <KeyRound className="w-3.5 h-3.5" /> Generate Code
                </button>
              </div>
              {generatedInvite && (
                <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-xs font-mono-tabular font-bold text-[#0B044B]">
                  Invite Code: {generatedInvite}
                </div>
              )}
            </div>
          </div>

          {/* Categories Management */}
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Service Categories ({categories.length})
            </h2>
            <form onSubmit={handleCreateCategory} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Category Name"
                  className="px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
                <select
                  value={newCatGroup}
                  onChange={(e) => setNewCatGroup(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                >
                  <option value="Home Services">Home Services</option>
                  <option value="Health & Care">Health & Care</option>
                  <option value="Tutoring & Bills">Tutoring & Bills</option>
                </select>
              </div>
              <input
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                placeholder="Short category description..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#0B044B] text-white text-xs font-semibold cursor-pointer"
              >
                Create Category
              </button>
            </form>

            <div className="divide-y divide-slate-100 pt-2">
              {categories.map((cat) => (
                <div key={cat._id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-semibold text-slate-900">{cat.name}</p>
                    <p className="text-[11px] text-slate-500">{cat.group}</p>
                  </div>
                  <span className="font-mono-tabular text-[11px] text-slate-500">
                    PKR {cat.basePriceMin}–{cat.basePriceMax}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Provider Document Review Modal */}
      {reviewingProvider && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-slate-400">Provider Verification Review</p>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {reviewingProvider.businessName}
                </h3>
                <p className="text-xs text-slate-500">
                  {reviewingProvider.userId?.name} · CNIC: {reviewingProvider.cnicNumber || 'N/A'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewingProvider(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-bold text-slate-800">Uploaded Verification Documents</p>
              {(reviewingProvider.documents || []).length === 0 ? (
                <p className="text-xs text-amber-700 bg-amber-50 p-3 rounded-xl">
                  No documents uploaded by this provider yet.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {reviewingProvider.documents.map((doc) => (
                    <div
                      key={doc._id}
                      className="p-3 rounded-xl border border-slate-200 space-y-2 text-xs"
                    >
                      <p className="font-semibold text-slate-900 truncate">{doc.docType}</p>
                      {doc.mimeType?.startsWith('image/') && (
                        <img
                          src={doc.url}
                          alt={doc.docType}
                          referrerPolicy="no-referrer"
                          className="w-full h-32 object-cover rounded-lg border border-slate-100"
                        />
                      )}
                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-block text-[11px] font-semibold text-[#5B4CE2] hover:underline"
                      >
                        Open Full Document ({doc.originalName || 'file'})
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Reviewer Notes
              </label>
              <textarea
                rows={2}
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                placeholder="Reason for approval or rejection..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
              />
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => handleVerifyDecision(reviewingProvider._id, 'verified')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" /> Approve & Issue Badge
              </button>
              <button
                type="button"
                onClick={() => handleVerifyDecision(reviewingProvider._id, 'rejected')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
              >
                <XCircle className="w-4 h-4" /> Reject Application
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedBookingId && (
        <BookingDetailModal
          bookingId={selectedBookingId}
          onClose={() => setSelectedBookingId(null)}
          onUpdated={loadAdminData}
          onOpenReceipt={(id) => {
            setSelectedBookingId(null);
            setReceiptBookingId(id);
          }}
        />
      )}

      {receiptBookingId && (
        <ReceiptModal bookingId={receiptBookingId} onClose={() => setReceiptBookingId(null)} />
      )}
    </DashboardLayout>
  );
}
