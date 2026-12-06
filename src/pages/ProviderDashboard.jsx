import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  Briefcase,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileCheck2,
  Home,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Upload,
  Wallet,
} from 'lucide-react';
import api from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useNotifications } from '../context/NotificationContext.jsx';
import { DashboardLayout } from '../components/DashboardLayout.jsx';
import { BookingDetailModal } from '../components/BookingDetailModal.jsx';
import { ReceiptModal } from '../components/ReceiptModal.jsx';
import { BarTrendChart, DualLineTrendChart } from '../components/Charts.jsx';

export default function ProviderDashboard() {
  const { user, setProvider: setAuthProvider } = useAuth();
  const { lastBookingUpdateAt } = useNotifications();

  const [activeTab, setActiveTab] = useState('overview');
  const [provider, setProvider] = useState(null);
  const [services, setServices] = useState([]);
  const [availability, setAvailability] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [categories, setCategories] = useState([]);
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Filters
  const [statusFilter, setStatusFilter] = useState('All');
  const [draftStatus, setDraftStatus] = useState('All');

  // Modals
  const [selectedBookingId, setSelectedBookingId] = useState(null);
  const [receiptBookingId, setReceiptBookingId] = useState(null);

  // Forms
  const [businessName, setBusinessName] = useState('');
  const [bio, setBio] = useState('');
  const [cnicNumber, setCnicNumber] = useState('');
  const [selectedAreas, setSelectedAreas] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [docType, setDocType] = useState('cnic_front');
  const [uploadingDocs, setUploadingDocs] = useState(false);

  // New Service form
  const [svcCatId, setSvcCatId] = useState('');
  const [svcTitle, setSvcTitle] = useState('');
  const [svcDesc, setSvcDesc] = useState('');
  const [svcPrice, setSvcPrice] = useState('2000');
  const [svcDuration, setSvcDuration] = useState('60');

  // Availability slot form
  const [availDate, setAvailDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [slotStart, setSlotStart] = useState('10:00');
  const [slotEnd, setSlotEnd] = useState('11:30');

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [provRes, bookRes, catRes, areaRes] = await Promise.all([
        api.get('/provider/me'),
        api.get('/bookings', {
          params: { status: statusFilter !== 'All' ? statusFilter : undefined },
        }),
        api.get('/marketplace/categories'),
        api.get('/marketplace/areas'),
      ]);

      const pData = provRes.data?.data;
      if (pData?.provider) {
        setProvider(pData.provider);
        setAuthProvider(pData.provider);
        setBusinessName(pData.provider.businessName || '');
        setBio(pData.provider.bio || '');
        setCnicNumber(pData.provider.cnicNumber || '');
        setSelectedAreas(pData.provider.areas || []);
        setSelectedCategories(
          (pData.provider.categories || []).map((c) => (typeof c === 'string' ? c : c._id))
        );
      }
      setServices(pData?.services || []);
      setAvailability(pData?.availability || []);
      setBookings(bookRes.data?.data?.bookings || []);
      const cats = catRes.data?.data?.categories || [];
      setCategories(cats);
      if (cats.length) {
        setSvcCatId((prev) => prev || cats[0]._id);
      }
      setAreas(areaRes.data?.data?.areas || []);
    } catch (err) {
      setErrorMsg(err.friendlyMessage || 'Failed to load provider workspace.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, setAuthProvider]);

  useEffect(() => {
    loadData();
  }, [loadData, lastBookingUpdateAt]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    try {
      setErrorMsg('');
      setFeedback('');
      const res = await api.patch('/provider/me', {
        businessName,
        bio,
        cnicNumber,
        areas: selectedAreas,
        categories: selectedCategories,
      });
      setProvider(res.data?.data?.provider);
      setFeedback('Provider profile and categories saved.');
    } catch (err) {
      setErrorMsg(err.friendlyMessage || 'Could not update provider profile.');
    }
  };

  const toggleAvailabilityFlag = async () => {
    if (!provider) return;
    try {
      const res = await api.patch('/provider/me', { isAvailable: !provider.isAvailable });
      setProvider(res.data?.data?.provider);
      setFeedback(
        res.data?.data?.provider?.isAvailable
          ? 'You are now accepting new bookings.'
          : 'Booking intake paused.'
      );
    } catch (err) {
      setErrorMsg(err.friendlyMessage || 'Could not toggle availability.');
    }
  };

  const handleDocUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const form = new FormData();
    form.append('docType', docType);
    files.forEach((f) => form.append('documents', f));
    try {
      setUploadingDocs(true);
      setErrorMsg('');
      await api.post('/provider/documents', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setFeedback('Verification document(s) uploaded via Multer + Cloudinary.');
      await loadData();
    } catch (err) {
      setErrorMsg(err.friendlyMessage || 'Document upload failed.');
    } finally {
      setUploadingDocs(false);
    }
  };

  const handleCreateService = async (e) => {
    e.preventDefault();
    try {
      setErrorMsg('');
      await api.post('/provider/services', {
        categoryId: svcCatId,
        title: svcTitle,
        description: svcDesc,
        price: Number(svcPrice),
        durationMinutes: Number(svcDuration),
        areaTags: selectedAreas,
      });
      setSvcTitle('');
      setSvcDesc('');
      setFeedback('Service offering published.');
      await loadData();
    } catch (err) {
      setErrorMsg(err.friendlyMessage || 'Could not create service.');
    }
  };

  const handleAddSlot = async (e) => {
    e.preventDefault();
    try {
      setErrorMsg('');
      const existing = availability.find((a) => a.date === availDate);
      const currentSlots = existing?.timeSlots || [];
      const updatedSlots = [
        ...currentSlots.filter((s) => s.startTime !== slotStart),
        { startTime: slotStart, endTime: slotEnd, isBlocked: false },
      ];
      await api.put('/provider/availability', { date: availDate, timeSlots: updatedSlots });
      setFeedback(`Added available slot ${slotStart}-${slotEnd} on ${availDate}.`);
      await loadData();
    } catch (err) {
      setErrorMsg(err.friendlyMessage || 'Could not update availability.');
    }
  };

  const quickTransition = async (bookingId, status) => {
    try {
      setErrorMsg('');
      await api.patch(`/bookings/${bookingId}/status`, { status });
      setFeedback(`Booking updated to ${status}.`);
      await loadData();
    } catch (err) {
      setErrorMsg(err.friendlyMessage || 'Status update failed.');
    }
  };

  const pendingJobs = useMemo(
    () => bookings.filter((b) => b.status === 'Requested').length,
    [bookings]
  );
  const completedJobs = useMemo(
    () => bookings.filter((b) => b.status === 'Completed').length,
    [bookings]
  );

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Home },
    { id: 'jobs', label: 'Jobs Queue', icon: ClipboardList },
    { id: 'services', label: 'Services & Slots', icon: Briefcase },
    { id: 'verification', label: 'Verification & Docs', icon: FileCheck2 },
  ];

  const kpis = [
    {
      label: 'Verification Status',
      value: (provider?.verificationStatus || 'pending').toUpperCase(),
      subtext: provider?.verificationStatus === 'verified' ? 'Verified Badge Active' : 'Admin review required',
      badgeText: provider?.verificationStatus === 'verified' ? 'Eligible for jobs' : 'Restricted',
      tone:
        provider?.verificationStatus === 'verified'
          ? 'positive'
          : provider?.verificationStatus === 'rejected'
          ? 'negative'
          : 'warning',
      icon: BadgeCheck,
    },
    {
      label: 'Incoming Requests',
      value: String(pendingJobs),
      subtext: 'Awaiting provider action',
      badgeText: pendingJobs > 0 ? 'Respond promptly' : 'Queue clear',
      tone: pendingJobs > 0 ? 'warning' : 'positive',
      icon: Clock,
    },
    {
      label: 'Completed Jobs',
      value: String(provider?.totalCompletedJobs ?? completedJobs),
      subtext: 'Lifetime verified completions',
      badgeText: `${bookings.length} listed orders`,
      tone: 'positive',
      icon: CheckCircle2,
    },
    {
      label: 'Earnings (PKR)',
      value: `PKR ${Number(provider?.earningsTotal || 0).toLocaleString()}`,
      subtext: 'Simulated completed payouts',
      badgeText: 'Paid & settled',
      tone: 'info',
      icon: Wallet,
    },
    {
      label: 'Rating Score',
      value: provider?.ratingAverage ? `${provider.ratingAverage} / 5` : 'New',
      subtext: `${provider?.ratingCount || 0} customer reviews`,
      badgeText: provider?.isAvailable ? 'Available Online' : 'Paused',
      tone: provider?.isAvailable ? 'positive' : 'warning',
      icon: Calendar,
    },
  ];

  const filterSlot = (
    <div className="space-y-4">
      <div>
        <label className="block text-[11px] font-semibold text-slate-500 mb-1">Job Status</label>
        <select
          value={draftStatus}
          onChange={(e) => setDraftStatus(e.target.value)}
          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
        >
          <option value="All">All Jobs</option>
          {['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled'].map(
            (s) => (
              <option key={s} value={s}>
                {s}
              </option>
            )
          )}
        </select>
      </div>
      <div className="pt-2">
        <button
          type="button"
          onClick={toggleAvailabilityFlag}
          className={`w-full py-2 px-3 rounded-lg text-xs font-semibold border cursor-pointer ${
            provider?.isAvailable
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-amber-200 bg-amber-50 text-amber-700'
          }`}
        >
          {provider?.isAvailable ? 'Status: Accepting Bookings' : 'Status: Paused'}
        </button>
      </div>
    </div>
  );

  return (
    <DashboardLayout
      title={provider?.businessName || 'Provider Workspace'}
      subtitleMeta={{
        left: `City: ${provider?.city || user?.city || 'Karachi'} · ${provider?.areas?.length || 0} areas`,
        right: `Verification: ${provider?.verificationStatus || 'pending'}`,
      }}
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      kpis={kpis}
      filterSlot={filterSlot}
      onApplyFilters={() => setStatusFilter(draftStatus)}
      onResetFilters={() => {
        setDraftStatus('All');
        setStatusFilter('All');
      }}
    >
      {/* Verification Warning Banner */}
      {provider && provider.verificationStatus !== 'verified' && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-amber-900">
                Verification Status: {provider.verificationStatus.toUpperCase()}
              </p>
              <p className="text-xs text-amber-800 mt-0.5">
                {provider.verificationNotes ||
                  'Upload your CNIC and trade license/certificate so Sahulat Admin can verify your badge. Only verified providers can accept customer bookings.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('verification')}
            className="px-3.5 py-2 rounded-lg bg-amber-600 text-white text-xs font-semibold cursor-pointer"
          >
            Upload Documents
          </button>
        </div>
      )}

      {feedback && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
          {feedback}
        </div>
      )}
      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
          {errorMsg}
        </div>
      )}

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Job Activity & Fulfillment
            </h2>
            <DualLineTrendChart
              primaryLabel="Assigned"
              secondaryLabel="Completed"
              data={[
                { label: 'Requested', a: pendingJobs, b: 0 },
                {
                  label: 'Active',
                  a: bookings.filter((b) => ['Accepted', 'On the way', 'In Progress'].includes(b.status))
                    .length,
                  b: completedJobs,
                },
                { label: 'Completed', a: completedJobs, b: completedJobs },
                { label: 'Services', a: services.length, b: completedJobs },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Incoming & Active Jobs
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('jobs')}
                  className="text-xs font-semibold text-[#5B4CE2] hover:underline cursor-pointer"
                >
                  Open queue
                </button>
              </div>
              {loading ? (
                <div className="h-24 bg-slate-100 rounded-xl animate-pulse" />
              ) : bookings.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">No jobs assigned yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {bookings.slice(0, 4).map((b) => (
                    <div key={b._id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {b.trackingNumber} · {b.serviceId?.title}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {b.customerId?.name} · {b.area} · {b.scheduledDate} {b.scheduledTime}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedBookingId(b._id)}
                        className="px-3 py-1.5 rounded-lg bg-[#0B044B] text-white text-[11px] font-semibold cursor-pointer shrink-0"
                      >
                        {b.status}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
              <h3 className="font-display text-sm font-bold text-slate-900">Jobs by Area</h3>
              <BarTrendChart
                data={Object.entries(
                  bookings.reduce((acc, b) => {
                    acc[b.area] = (acc[b.area] || 0) + 1;
                    return acc;
                  }, {})
                ).map(([label, value]) => ({ label, value }))}
              />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'jobs' && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-slate-900">
              Booking Requests & Job History ({bookings.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 border-b border-slate-100">
                  <th className="py-3 px-4 font-semibold">Tracking</th>
                  <th className="py-3 px-4 font-semibold">Customer & Address</th>
                  <th className="py-3 px-4 font-semibold">Slot</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Fee</th>
                  <th className="py-3 px-4 font-semibold text-right">Quick Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono-tabular font-bold text-[#0B044B]">
                      {b.trackingNumber}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{b.serviceId?.title}</p>
                      <p className="text-[11px] text-slate-500">
                        {b.customerId?.name} · {b.area}
                      </p>
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-slate-600">
                      {b.scheduledDate} · {b.scheduledTime}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{b.status}</td>
                    <td className="py-3 px-4 text-right font-mono-tabular font-bold">
                      PKR {Number(b.amount).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right space-x-1.5">
                      {b.status === 'Requested' && (
                        <>
                          <button
                            type="button"
                            onClick={() => quickTransition(b._id, 'Accepted')}
                            className="px-2.5 py-1 rounded bg-emerald-600 text-white text-[11px] font-semibold cursor-pointer"
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => quickTransition(b._id, 'Cancelled')}
                            className="px-2.5 py-1 rounded border border-rose-200 text-rose-700 text-[11px] font-semibold cursor-pointer"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {b.status === 'Accepted' && (
                        <button
                          type="button"
                          onClick={() => quickTransition(b._id, 'On the way')}
                          className="px-2.5 py-1 rounded bg-[#5B4CE2] text-white text-[11px] font-semibold cursor-pointer"
                        >
                          On the way
                        </button>
                      )}
                      {b.status === 'On the way' && (
                        <button
                          type="button"
                          onClick={() => quickTransition(b._id, 'In Progress')}
                          className="px-2.5 py-1 rounded bg-[#5B4CE2] text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Start Work
                        </button>
                      )}
                      {b.status === 'In Progress' && (
                        <button
                          type="button"
                          onClick={() => quickTransition(b._id, 'Completed')}
                          className="px-2.5 py-1 rounded bg-emerald-600 text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Complete
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedBookingId(b._id)}
                        className="px-2.5 py-1 rounded bg-slate-100 text-slate-700 text-[11px] font-semibold cursor-pointer"
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'services' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Publish Service */}
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Publish Service Offering
            </h2>
            <form onSubmit={handleCreateService} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                {categories.length === 0 ? (
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
                    No service categories exist yet. Create categories from the Admin Dashboard (Users & Categories) first.
                  </div>
                ) : (
                  <select
                    value={svcCatId}
                    onChange={(e) => setSvcCatId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Service Title
                </label>
                <input
                  required
                  value={svcTitle}
                  onChange={(e) => setSvcTitle(e.target.value)}
                  placeholder="e.g. Inverter AC Gas Refill"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={svcDesc}
                  onChange={(e) => setSvcDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Price (PKR)
                  </label>
                  <input
                    type="number"
                    min="100"
                    value={svcPrice}
                    onChange={(e) => setSvcPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Duration (min)
                  </label>
                  <input
                    type="number"
                    min="15"
                    value={svcDuration}
                    onChange={(e) => setSvcDuration(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono-tabular"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B044B] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add Service
              </button>
            </form>

            <div className="pt-4 border-t border-slate-100 space-y-2">
              <p className="text-xs font-bold text-slate-800">Your Services ({services.length})</p>
              {services.map((s) => (
                <div
                  key={s._id}
                  className="p-3 rounded-xl bg-slate-50 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{s.title}</p>
                    <p className="text-[11px] text-slate-500 font-mono-tabular">
                      PKR {Number(s.price).toLocaleString()} · {s.categoryId?.name}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.patch(`/provider/services/${s._id}/toggle`);
                      loadData();
                    }}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                      s.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {s.isActive ? 'Active' : 'Hidden'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Availability Calendar */}
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Availability Calendar (Slot Conflict Prevention)
            </h2>
            <form onSubmit={handleAddSlot} className="grid grid-cols-3 gap-2.5 items-end">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Date</label>
                <input
                  type="date"
                  value={availDate}
                  onChange={(e) => setAvailDate(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-200 text-xs font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Start</label>
                <input
                  type="time"
                  value={slotStart}
                  onChange={(e) => setSlotStart(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-200 text-xs font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">End</label>
                <input
                  type="time"
                  value={slotEnd}
                  onChange={(e) => setSlotEnd(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-200 text-xs font-mono-tabular"
                />
              </div>
              <button
                type="submit"
                className="col-span-3 py-2 rounded-xl bg-[#0B044B] text-white text-xs font-semibold cursor-pointer"
              >
                Add Open Time Slot
              </button>
            </form>

            <div className="space-y-3 pt-2">
              {availability.map((day) => (
                <div key={day._id} className="p-3.5 rounded-xl bg-[#F4F6FB] space-y-2">
                  <p className="text-xs font-bold text-slate-900 font-mono-tabular">{day.date}</p>
                  <div className="flex flex-wrap gap-2">
                    {day.timeSlots.map((slot, i) => (
                      <span
                        key={i}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-mono-tabular font-semibold ${
                          slot.isBlocked || slot.bookingId
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-white text-slate-800 border border-slate-200'
                        }`}
                      >
                        {slot.startTime}–{slot.endTime}{' '}
                        {slot.bookingId ? '(Booked)' : slot.isBlocked ? '(Blocked)' : '(Open)'}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'verification' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900">
                Verification Documents (Multer + Cloudinary)
              </h2>
              {provider?.verificationStatus === 'verified' && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                  <ShieldCheck className="w-4 h-4" /> Verified
                </span>
              )}
            </div>

            <div className="space-y-3 p-4 rounded-xl bg-[#F4F6FB] border border-slate-200/70">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Document Type
                </label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                >
                  <option value="cnic_front">CNIC Front</option>
                  <option value="cnic_back">CNIC Back</option>
                  <option value="license">Professional License (e.g. PMDC)</option>
                  <option value="certificate">Trade Certificate</option>
                </select>
              </div>

              <label className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl border-2 border-dashed border-[#5B4CE2]/40 bg-white hover:bg-indigo-50/40 text-xs font-semibold text-[#0B044B] cursor-pointer">
                <Upload className="w-4 h-4 text-[#5B4CE2]" />
                <span>{uploadingDocs ? 'Uploading...' : 'Select JPG, PNG, WebP, or PDF (Max 5MB)'}</span>
                <input
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png,.webp,.pdf"
                  onChange={handleDocUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-800">
                Submitted Documents ({provider?.documents?.length || 0})
              </p>
              {(provider?.documents || []).map((doc) => (
                <div
                  key={doc._id}
                  className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">
                      {doc.originalName || doc.docType}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {doc.docType} · {doc.storageMode}
                    </p>
                  </div>
                  <a
                    href={doc.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-[#5B4CE2] hover:underline shrink-0"
                  >
                    Preview
                  </a>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Business & Area Profile
            </h2>
            <form onSubmit={handleProfileSave} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Business Name
                </label>
                <input
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  CNIC Number
                </label>
                <input
                  value={cnicNumber}
                  onChange={(e) => setCnicNumber(e.target.value)}
                  placeholder="42301-XXXXXXX-X"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Bio</label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Service Categories
                </label>
                {categories.length === 0 ? (
                  <p className="text-[11px] text-amber-700">
                    No categories found yet. Ask Admin to add categories first.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {categories.map((cat) => {
                      const active = selectedCategories.includes(cat._id);
                      return (
                        <button
                          key={cat._id}
                          type="button"
                          onClick={() =>
                            setSelectedCategories((prev) =>
                              prev.includes(cat._id)
                                ? prev.filter((id) => id !== cat._id)
                                : [...prev, cat._id]
                            )
                          }
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                            active
                              ? 'bg-[#0B044B] text-white border-[#0B044B]'
                              : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          {cat.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Service Areas
                </label>
                <div className="flex flex-wrap gap-2">
                  {areas.map((area) => {
                    const active = selectedAreas.includes(area);
                    return (
                      <button
                        key={area}
                        type="button"
                        onClick={() =>
                          setSelectedAreas((prev) =>
                            prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area]
                          )
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                          active
                            ? 'bg-[#0B044B] text-white border-[#0B044B]'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        {area}
                      </button>
                    );
                  })}
                </div>
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#0B044B] text-white text-xs font-semibold cursor-pointer"
              >
                Save Provider Profile
              </button>
            </form>
          </div>
        </div>
      )}

      {selectedBookingId && (
        <BookingDetailModal
          bookingId={selectedBookingId}
          onClose={() => setSelectedBookingId(null)}
          onUpdated={loadData}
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
