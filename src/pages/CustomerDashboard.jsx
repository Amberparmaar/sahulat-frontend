import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  Home,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Upload,
  User,
  Wallet,
  X,
} from 'lucide-react';
import api from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useNotifications } from '../context/NotificationContext.jsx';
import { DashboardLayout } from '../components/DashboardLayout.jsx';
import { BookingDetailModal } from '../components/BookingDetailModal.jsx';
import { ReceiptModal } from '../components/ReceiptModal.jsx';
import { BarTrendChart, DualLineTrendChart } from '../components/Charts.jsx';

export default function CustomerDashboard() {
  const { user, setUser, walletBalance, setWalletBalance } = useAuth();
  const { unreadCount, lastBookingUpdateAt } = useNotifications();

  const [activeTab, setActiveTab] = useState('overview');
  const [categories, setCategories] = useState([]);
  const [areas, setAreas] = useState([]);
  const [services, setServices] = useState([]);
  const [providers, setProviders] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters (connected to Figma right sidebar)
  const [draftCategory, setDraftCategory] = useState('All');
  const [draftArea, setDraftArea] = useState('All');
  const [draftStatus, setDraftStatus] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [appliedCategory, setAppliedCategory] = useState('All');
  const [appliedArea, setAppliedArea] = useState('All');
  const [appliedStatus, setAppliedStatus] = useState('All');

  // Modals
  const [selectedBookingId, setSelectedBookingId] = useState(null);
  const [receiptBookingId, setReceiptBookingId] = useState(null);
  const [bookingServiceModal, setBookingServiceModal] = useState(null);
  const [providerProfileModal, setProviderProfileModal] = useState(null);

  // Booking Form state
  const [bookDate, setBookDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [bookTime, setBookTime] = useState('11:00');
  const [bookArea, setBookArea] = useState(user?.area || 'DHA Phase 5');
  const [bookAddress, setBookAddress] = useState(user?.address || '');
  const [bookNotes, setBookNotes] = useState('');
  const [bookError, setBookError] = useState('');
  const [bookSubmitting, setBookSubmitting] = useState(false);

  // Wallet top-up state
  const [topUpAmount, setTopUpAmount] = useState('2500');
  const [walletMsg, setWalletMsg] = useState('');
  const [walletErr, setWalletErr] = useState('');

  // Profile state
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const [profileArea, setProfileArea] = useState(user?.area || 'DHA Phase 5');
  const [profileAddress, setProfileAddress] = useState(user?.address || '');
  const [profileLang, setProfileLang] = useState(user?.preferredLanguage || 'en');
  const [profileMsg, setProfileMsg] = useState('');

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      const [catRes, areaRes, svcRes, provRes, bookRes, walRes, faqRes] = await Promise.all([
        api.get('/marketplace/categories'),
        api.get('/marketplace/areas'),
        api.get('/marketplace/services', {
          params: {
            categoryId: appliedCategory !== 'All' ? appliedCategory : undefined,
            area: appliedArea !== 'All' ? appliedArea : undefined,
            search: searchQuery || undefined,
          },
        }),
        api.get('/marketplace/providers', {
          params: {
            categoryId: appliedCategory !== 'All' ? appliedCategory : undefined,
            area: appliedArea !== 'All' ? appliedArea : undefined,
          },
        }),
        api.get('/bookings', {
          params: {
            status: appliedStatus !== 'All' ? appliedStatus : undefined,
          },
        }),
        api.get('/wallet'),
        api.get('/marketplace/policies-faq'),
      ]);

      setCategories(catRes.data?.data?.categories || []);
      setAreas(areaRes.data?.data?.areas || []);
      setServices(svcRes.data?.data?.services || []);
      setProviders(provRes.data?.data?.providers || []);
      setBookings(bookRes.data?.data?.bookings || []);
      const walData = walRes.data?.data;
      if (walData?.wallet) {
        setWalletBalance(walData.wallet.balance);
      }
      setTransactions(walData?.transactions || []);
      setFaqs(faqRes.data?.data?.faqs || []);
    } catch {
      // Errors handled individually in actions
    } finally {
      setLoading(false);
    }
  }, [appliedCategory, appliedArea, appliedStatus, searchQuery, setWalletBalance]);

  useEffect(() => {
    loadAll();
  }, [loadAll, lastBookingUpdateAt]);

  const openProviderModal = async (providerId) => {
    try {
      const res = await api.get(`/marketplace/providers/${providerId}`);
      setProviderProfileModal(res.data?.data || null);
    } catch {
      // Ignore
    }
  };

  const handleCreateBooking = async (e) => {
    e.preventDefault();
    if (!bookingServiceModal) return;
    try {
      setBookSubmitting(true);
      setBookError('');
      const res = await api.post('/bookings', {
        serviceId: bookingServiceModal._id,
        scheduledDate: bookDate,
        scheduledTime: bookTime,
        area: bookArea,
        address: bookAddress,
        notes: bookNotes,
      });
      const created = res.data?.data?.booking;
      setBookingServiceModal(null);
      setBookNotes('');
      await loadAll();
      if (created?._id) {
        setSelectedBookingId(created._id);
      }
    } catch (err) {
      setBookError(err.friendlyMessage || 'Could not create booking.');
    } finally {
      setBookSubmitting(false);
    }
  };

  const handleWalletTopUp = async (e) => {
    e.preventDefault();
    try {
      setWalletErr('');
      setWalletMsg('');
      const key = `topup-${user._id}-${Date.now()}`;
      const res = await api.post(
        '/wallet/topup',
        { amount: Number(topUpAmount), idempotencyKey: key },
        { headers: { 'Idempotency-Key': key } }
      );
      const data = res.data?.data;
      if (data?.wallet) setWalletBalance(data.wallet.balance);
      setWalletMsg(`Added PKR ${Number(topUpAmount).toLocaleString()} to Sahulat Wallet.`);
      await loadAll();
    } catch (err) {
      setWalletErr(err.friendlyMessage || 'Top-up failed.');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await api.patch('/auth/profile', {
        name: profileName,
        phone: profilePhone,
        area: profileArea,
        address: profileAddress,
        preferredLanguage: profileLang,
      });
      if (res.data?.data?.user) {
        setUser(res.data.data.user);
      }
      setProfileMsg('Profile saved to database.');
    } catch (err) {
      setProfileMsg(err.friendlyMessage || 'Could not save profile.');
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append('avatar', file);
    try {
      const res = await api.post('/auth/avatar', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data?.data?.user) {
        setUser(res.data.data.user);
        setProfileMsg('Profile avatar updated via Cloudinary.');
      }
    } catch (err) {
      setProfileMsg(err.friendlyMessage || 'Avatar upload failed.');
    }
  };

  const activeBookingsCount = useMemo(
    () => bookings.filter((b) => !['Completed', 'Cancelled'].includes(b.status)).length,
    [bookings]
  );
  const completedCount = useMemo(
    () => bookings.filter((b) => b.status === 'Completed').length,
    [bookings]
  );

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Home },
    { id: 'services', label: 'Book Service', icon: Sparkles },
    { id: 'bookings', label: 'My Bookings', icon: ClipboardList },
    { id: 'wallet', label: 'Sahulat Wallet', icon: Wallet },
    { id: 'profile', label: 'Profile & FAQ', icon: User },
  ];

  const kpis = [
    {
      label: 'Wallet Balance',
      value: `PKR ${Number(walletBalance).toLocaleString()}`,
      subtext: 'Simulated Sahulat Wallet',
      badgeText: 'Instant Idempotent Pay',
      tone: 'positive',
      icon: Wallet,
    },
    {
      label: 'Active Bookings',
      value: String(activeBookingsCount),
      subtext: 'Requested to In Progress',
      badgeText: activeBookingsCount > 0 ? 'Live tracking active' : 'No pending visits',
      tone: 'info',
      icon: Clock,
    },
    {
      label: 'Completed Visits',
      value: String(completedCount),
      subtext: 'Verified job completions',
      badgeText: `${bookings.length} total orders`,
      tone: 'positive',
      icon: CheckCircle2,
    },
    {
      label: 'Verified Providers',
      value: String(providers.length),
      subtext: 'Ready in selected area',
      badgeText: 'CNIC & License Checked',
      tone: 'info',
      icon: ShieldCheck,
    },
    {
      label: 'Notifications',
      value: String(unreadCount),
      subtext: 'Real-time Socket + Polling',
      badgeText: unreadCount > 0 ? `${unreadCount} unread` : 'All caught up',
      tone: unreadCount > 0 ? 'warning' : 'positive',
      icon: Calendar,
    },
  ];

  const statusCountsData = useMemo(() => {
    const map = {};
    bookings.forEach((b) => {
      map[b.status] = (map[b.status] || 0) + 1;
    });
    return Object.entries(map).map(([label, value]) => ({ label, value }));
  }, [bookings]);

  const filterSlot = (
    <div className="space-y-3.5">
      <div>
        <label className="block text-[11px] font-semibold text-slate-500 mb-1">Search</label>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="AC, doctor, plumbing..."
          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#5B4CE2]"
        />
      </div>
      <div>
        <label className="block text-[11px] font-semibold text-slate-500 mb-1">Category</label>
        <select
          value={draftCategory}
          onChange={(e) => setDraftCategory(e.target.value)}
          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#5B4CE2]"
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
        <label className="block text-[11px] font-semibold text-slate-500 mb-1">Area</label>
        <select
          value={draftArea}
          onChange={(e) => setDraftArea(e.target.value)}
          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#5B4CE2]"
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
        <label className="block text-[11px] font-semibold text-slate-500 mb-1">Booking Status</label>
        <select
          value={draftStatus}
          onChange={(e) => setDraftStatus(e.target.value)}
          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#5B4CE2]"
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
      title={
        activeTab === 'overview'
          ? 'Customer Overview'
          : activeTab === 'services'
          ? 'Browse & Book Services'
          : activeTab === 'bookings'
          ? 'Booking Lifecycle & History'
          : activeTab === 'wallet'
          ? 'Sahulat Wallet & Receipts'
          : 'Profile, Language & FAQ'
      }
      subtitleMeta={{
        left: `Area: ${user?.area || 'DHA Phase 5'}, ${user?.city || 'Karachi'}`,
        right: `Role: Customer · ${user?.preferredLanguage === 'ur' ? 'Urdu' : 'English'}`,
      }}
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      kpis={kpis}
      filterSlot={filterSlot}
      onApplyFilters={() => {
        setAppliedCategory(draftCategory);
        setAppliedArea(draftArea);
        setAppliedStatus(draftStatus);
      }}
      onResetFilters={() => {
        setDraftCategory('All');
        setDraftArea('All');
        setDraftStatus('All');
        setSearchQuery('');
        setAppliedCategory('All');
        setAppliedArea('All');
        setAppliedStatus('All');
      }}
    >
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Primary Chart + Quick Booking CTA */}
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Household Service Activity
                </h2>
                <p className="text-xs text-slate-500">
                  Recent bookings & completion cadence across your Sahulat account
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('services')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0B044B] hover:bg-[#191075] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Book New Service
              </button>
            </div>
            <DualLineTrendChart
              primaryLabel="Requested"
              secondaryLabel="Completed"
              data={[
                { label: 'Total', a: bookings.length, b: completedCount },
                { label: 'Active', a: activeBookingsCount, b: completedCount },
                { label: 'Paid', a: bookings.filter((b) => b.paymentStatus === 'Paid').length, b: completedCount },
                { label: 'Services', a: services.length, b: providers.length },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Recent Bookings
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('bookings')}
                  className="text-xs font-semibold text-[#5B4CE2] hover:underline cursor-pointer"
                >
                  View all
                </button>
              </div>
              {loading ? (
                <div className="space-y-2.5">
                  <div className="h-12 bg-slate-100 rounded-xl animate-pulse" />
                  <div className="h-12 bg-slate-100 rounded-xl animate-pulse" />
                </div>
              ) : bookings.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">
                  No bookings yet. Browse verified services to create your first booking.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {bookings.slice(0, 4).map((b) => (
                    <div
                      key={b._id}
                      onClick={() => setSelectedBookingId(b._id)}
                      className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 px-2 rounded-xl cursor-pointer transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {b.serviceId?.title}
                        </p>
                        <p className="text-[11px] text-slate-500 font-mono-tabular">
                          {b.trackingNumber} · {b.scheduledDate} {b.scheduledTime}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-xs font-bold text-[#0B044B]">{b.status}</span>
                        <p className="text-[11px] text-slate-500 font-mono-tabular">
                          PKR {Number(b.amount).toLocaleString()} · {b.paymentStatus}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Bookings by Status
              </h3>
              <BarTrendChart data={statusCountsData} />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'services' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search AC service, doctor home visit, plumbing..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#5B4CE2]"
              />
            </div>
            <select
              value={appliedCategory}
              onChange={(e) => {
                setAppliedCategory(e.target.value);
                setDraftCategory(e.target.value);
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
            >
              <option value="All">All Categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={appliedArea}
              onChange={(e) => {
                setAppliedArea(e.target.value);
                setDraftArea(e.target.value);
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
            >
              <option value="All">All Areas</option>
              {areas.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          {/* Services Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {services.map((svc) => (
              <div
                key={svc._id}
                className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      {svc.categoryId?.name} · {svc.durationMinutes} min
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Verified
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-900">{svc.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{svc.description}</p>
                  <p className="text-[11px] text-slate-400">
                    Areas: {(svc.areaTags || []).join(', ')}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div>
                    <button
                      type="button"
                      onClick={() => openProviderModal(svc.providerId._id)}
                      className="text-xs font-semibold text-[#5B4CE2] hover:underline cursor-pointer text-left"
                    >
                      {svc.providerId?.businessName}
                    </button>
                    <p className="text-[11px] text-slate-500 inline-flex items-center gap-1 ml-2">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      {svc.providerId?.ratingAverage || 'New'} ({svc.providerId?.ratingCount || 0})
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono-tabular font-bold text-sm text-[#0B044B]">
                      PKR {Number(svc.price).toLocaleString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setBookingServiceModal(svc);
                        setBookError('');
                      }}
                      className="px-3.5 py-2 rounded-lg bg-[#0B044B] hover:bg-[#191075] text-white text-xs font-semibold cursor-pointer"
                    >
                      Book Now
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {services.length === 0 && !loading && (
              <div className="col-span-full bg-white rounded-2xl p-10 text-center text-sm text-slate-500 border border-slate-100">
                No verified services match your current filters. Try resetting filters.
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'bookings' && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-base font-bold text-slate-900">
              Your Bookings ({bookings.length})
            </h2>
            <select
              value={appliedStatus}
              onChange={(e) => setAppliedStatus(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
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
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 text-slate-500 border-b border-slate-100">
                  <th className="py-3 px-4 font-semibold">Tracking ID</th>
                  <th className="py-3 px-4 font-semibold">Service & Provider</th>
                  <th className="py-3 px-4 font-semibold">Schedule</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold">Payment</th>
                  <th className="py-3 px-4 font-semibold text-right">Amount</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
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
                        {b.providerId?.businessName} · {b.area}
                      </p>
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-slate-600">
                      {b.scheduledDate} · {b.scheduledTime}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{b.status}</td>
                    <td className="py-3 px-4 font-semibold">
                      <span
                        className={
                          b.paymentStatus === 'Paid'
                            ? 'text-emerald-700'
                            : b.paymentStatus === 'Refunded'
                            ? 'text-indigo-700'
                            : 'text-amber-700'
                        }
                      >
                        {b.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular font-bold text-slate-900">
                      PKR {Number(b.amount).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedBookingId(b._id)}
                        className="px-3 py-1.5 rounded-lg bg-[#0B044B] text-white text-[11px] font-semibold cursor-pointer"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {bookings.length === 0 && (
              <div className="p-8 text-center text-xs text-slate-500">
                No bookings match the selected status.
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'wallet' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
            <h2 className="font-display text-base font-bold text-slate-900">Sahulat Wallet</h2>
            <div className="p-4 rounded-xl bg-gradient-to-br from-[#060235] to-[#23178C] text-white">
              <p className="text-xs text-indigo-200">Available Simulated Balance</p>
              <p className="font-mono-tabular text-3xl font-bold mt-1">
                PKR {Number(walletBalance).toLocaleString()}
              </p>
            </div>
            {walletMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs">{walletMsg}</div>
            )}
            {walletErr && (
              <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs">{walletErr}</div>
            )}
            <form onSubmit={handleWalletTopUp} className="space-y-3">
              <label className="block text-xs font-semibold text-slate-700">
                Simulate Wallet Top-Up (PKR)
              </label>
              <input
                type="number"
                min="100"
                max="100000"
                value={topUpAmount}
                onChange={(e) => setTopUpAmount(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm font-mono-tabular"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#0B044B] hover:bg-[#191075] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <CreditCard className="w-4 h-4" />
                Add Simulated Funds
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
            <h3 className="font-display text-base font-bold text-slate-900">
              Payment & Wallet Ledger
            </h3>
            <div className="divide-y divide-slate-100">
              {transactions.map((tx) => (
                <div key={tx._id} className="py-3 flex items-center justify-between gap-4 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900">{tx.description}</p>
                    <p className="text-[11px] text-slate-500 font-mono-tabular">
                      {tx.receiptNumber} · {new Date(tx.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`font-mono-tabular font-bold ${
                        tx.type === 'credit' || tx.type === 'refund'
                          ? 'text-emerald-700'
                          : 'text-slate-900'
                      }`}
                    >
                      {tx.type === 'credit' || tx.type === 'refund' ? '+' : '-'} PKR{' '}
                      {Number(tx.amount).toLocaleString()}
                    </p>
                    <p className="text-[11px] text-slate-400 font-mono-tabular">
                      Bal: PKR {Number(tx.balanceAfter).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
              {transactions.length === 0 && (
                <p className="text-xs text-slate-500 py-6 text-center">No transactions yet.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
            <h2 className="font-display text-base font-bold text-slate-900">Customer Profile</h2>
            {profileMsg && (
              <div className="p-3 rounded-xl bg-indigo-50 text-[#0B044B] text-xs">{profileMsg}</div>
            )}
            <div className="flex items-center gap-4">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold cursor-pointer">
                <Upload className="w-4 h-4 text-[#5B4CE2]" />
                <span>Upload Avatar</span>
                <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
              </label>
              <span className="text-[11px] text-slate-400">Stored via Multer + Cloudinary</span>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                  <input
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Area</label>
                  <select
                    value={profileArea}
                    onChange={(e) => setProfileArea(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                  >
                    {areas.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
                <input
                  value={profileAddress}
                  onChange={(e) => setProfileAddress(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Preferred Language
                </label>
                <select
                  value={profileLang}
                  onChange={(e) => setProfileLang(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                >
                  <option value="en">English</option>
                  <option value="ur">Urdu</option>
                </select>
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#0B044B] text-white text-xs font-semibold cursor-pointer"
              >
                Save Changes
              </button>
            </form>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#5B4CE2]" />
              <h3 className="font-display text-base font-bold text-slate-900">
                Sahulat Policies & FAQ
              </h3>
            </div>
            <div className="space-y-3">
              {faqs.map((f) => (
                <div key={f._id} className="p-4 rounded-xl bg-[#F4F6FB] space-y-1">
                  <p className="text-[11px] font-semibold text-[#5B4CE2]">{f.category}</p>
                  <p className="text-xs font-bold text-slate-900">{f.question}</p>
                  <p className="text-xs text-slate-600 leading-relaxed">{f.answer}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Book Service Modal */}
      {bookingServiceModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-slate-500">Schedule Service</p>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {bookingServiceModal.title}
                </h3>
                <p className="text-xs text-[#5B4CE2] font-semibold">
                  {bookingServiceModal.providerId?.businessName} · PKR{' '}
                  {Number(bookingServiceModal.price).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBookingServiceModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {bookError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                {bookError}
              </div>
            )}

            <form onSubmit={handleCreateBooking} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={bookDate}
                    onChange={(e) => setBookDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Time</label>
                  <input
                    type="time"
                    required
                    value={bookTime}
                    onChange={(e) => setBookTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono-tabular"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Area</label>
                <select
                  value={bookArea}
                  onChange={(e) => setBookArea(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                >
                  {areas.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  House / Street Address
                </label>
                <input
                  required
                  value={bookAddress}
                  onChange={(e) => setBookAddress(e.target.value)}
                  placeholder="House 42-B, Street 9..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Instructions (Optional)
                </label>
                <textarea
                  rows={2}
                  value={bookNotes}
                  onChange={(e) => setBookNotes(e.target.value)}
                  placeholder="Gate instructions or issue details..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={bookSubmitting}
                className="w-full py-2.5 rounded-xl bg-[#0B044B] hover:bg-[#191075] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {bookSubmitting ? 'Submitting...' : 'Confirm Booking Request'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Provider Profile & Reviews Modal */}
      {providerProfileModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <ShieldCheck className="w-4 h-4" /> Verified Sahulat Provider
                </span>
                <h3 className="font-display text-lg font-bold text-slate-900 mt-0.5">
                  {providerProfileModal.provider?.businessName}
                </h3>
                <p className="text-xs text-slate-500">
                  {providerProfileModal.provider?.experienceYears} yrs experience ·{' '}
                  {providerProfileModal.provider?.totalCompletedJobs} jobs completed
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProviderProfileModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600">{providerProfileModal.provider?.bio}</p>
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-900">
                Customer Reviews ({providerProfileModal.reviews?.length || 0})
              </p>
              {(providerProfileModal.reviews || []).map((r) => (
                <div key={r._id} className="p-3 rounded-xl bg-slate-50 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900">{r.customerId?.name}</span>
                    <span className="font-mono-tabular text-amber-600 font-bold">
                      {r.rating} / 5
                    </span>
                  </div>
                  <p className="text-slate-600">{r.comment}</p>
                </div>
              ))}
              {(!providerProfileModal.reviews || providerProfileModal.reviews.length === 0) && (
                <p className="text-xs text-slate-400">No reviews yet.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {selectedBookingId && (
        <BookingDetailModal
          bookingId={selectedBookingId}
          onClose={() => setSelectedBookingId(null)}
          onUpdated={loadAll}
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
