import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import {
  Bell,
  BookOpen,
  Calendar,
  CheckCheck,
  Filter,
  HelpCircle,
  LogOut,
  Menu,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useNotifications } from '../context/NotificationContext.jsx';
import { SahulatLogo } from './SahulatLogo.jsx';

export function DashboardLayout({
  title,
  subtitleMeta,
  tabs = [],
  activeTab,
  onTabChange,
  kpis = [],
  filterSlot,
  onApplyFilters,
  onResetFilters,
  children,
}) {
  const { user, logout } = useAuth();
  const {
    notifications,
    unreadCount,
    transportMode,
    latestToast,
    dismissToast,
    markAsRead,
    markAllAsRead,
  } = useNotifications();

  const [notifDrawerOpen, setNotifDrawerOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const kpiRowRef = useRef(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !kpiRowRef.current) return;

    const cards = kpiRowRef.current.querySelectorAll('[data-kpi-card]');
    if (!cards.length) return;

    gsap.fromTo(
      cards,
      { opacity: 0, y: 12 },
      { opacity: 1, y: 0, duration: 0.35, stagger: 0.05, ease: 'power2.out', clearProps: 'transform' }
    );
  }, [activeTab]);

  const initials = (user?.name || 'SU')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[#F4F6FB] text-slate-900 flex flex-col lg:flex-row">
      {/* Left Navigation Rail (Figma Icon Rail) */}
      <aside className="hidden lg:flex flex-col items-center justify-between w-[76px] shrink-0 bg-white border-r border-slate-200/80 py-6 sticky top-0 h-screen z-30 no-print">
        <div className="flex flex-col items-center gap-8 w-full">
          <button
            type="button"
            onClick={() => onTabChange?.(tabs[0]?.id)}
            title="Sahulat Home"
            className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B4CE2] rounded-xl p-1"
          >
            <SahulatLogo size={36} showWordmark={false} />
          </button>

          <nav className="flex flex-col items-center gap-3 w-full px-3" aria-label="Primary dashboard navigation">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTabChange?.(tab.id)}
                  title={tab.label}
                  aria-label={tab.label}
                  className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#0B044B] text-white shadow-sm'
                      : 'text-slate-400 hover:text-[#0B044B] hover:bg-slate-100'
                  }`}
                >
                  {Icon && <Icon className="w-5 h-5" />}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col items-center gap-3 w-full px-3">
          <button
            type="button"
            onClick={() => setNotifDrawerOpen(true)}
            title="Notifications"
            aria-label="Open notifications"
            className="relative w-11 h-11 rounded-xl flex items-center justify-center text-slate-500 hover:text-[#0B044B] hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#5B4CE2] text-white text-[10px] font-bold flex items-center justify-center font-mono-tabular">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={logout}
            title="Sign Out"
            aria-label="Sign Out"
            className="w-11 h-11 rounded-xl flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </aside>

      {/* Mobile Header Bar */}
      <div className="lg:hidden bg-[#0B044B] text-white px-4 py-3 flex items-center justify-between sticky top-0 z-40 no-print">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            className="p-2 rounded-lg hover:bg-white/10"
          >
            <Menu className="w-5 h-5" />
          </button>
          <SahulatLogo size={28} light />
        </div>
        <div className="flex items-center gap-2">
          {filterSlot && (
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              aria-label="Open filters"
              className="p-2 rounded-lg hover:bg-white/10"
            >
              <SlidersHorizontal className="w-5 h-5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setNotifDrawerOpen(true)}
            aria-label="Open notifications"
            className="relative p-2 rounded-lg hover:bg-white/10"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#5B4CE2] text-[10px] font-bold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Main Content + Right Contextual Panel */}
      <div className="flex-1 flex flex-col xl:flex-row min-w-0">
        {/* Center Column */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Figma Curved Deep Midnight Indigo Header */}
          <header className="relative bg-gradient-to-br from-[#060235] via-[#0E0759] to-[#23178C] text-white px-5 md:px-8 pt-6 pb-20 xl:rounded-br-[48px] no-print">
            <div className="flex items-center justify-between gap-4 mb-6 overflow-x-auto">
              <div className="flex items-center gap-2 min-w-0">
                {tabs.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => onTabChange?.(tab.id)}
                      className={`px-3.5 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#6D5BD0] text-white shadow-sm'
                          : 'text-indigo-200/85 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="hidden md:flex items-center gap-3 shrink-0">
                <Link
                  to="/track"
                  className="text-xs font-medium text-indigo-200 hover:text-white whitespace-nowrap transition-colors"
                >
                  Track Booking
                </Link>
              </div>
            </div>

            <div>
              <h1 className="font-display text-2xl md:text-[28px] font-bold tracking-tight text-white">
                {title}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-indigo-200/90">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-indigo-300" />
                  <span>{subtitleMeta?.left || `Area: ${user?.area || 'Karachi'}`}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-indigo-300" />
                  <span className="capitalize">
                    {subtitleMeta?.right || `Account: ${user?.role || 'member'}`}
                  </span>
                </span>
              </div>
            </div>
          </header>

          {/* Overlapping 5-Card KPI Strip */}
          {kpis.length > 0 && (
            <section
              ref={kpiRowRef}
              className="px-5 md:px-8 -mt-12 relative z-10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4"
            >
              {kpis.map((kpi, idx) => {
                const KpiIcon = kpi.icon;
                const deltaColor =
                  kpi.tone === 'positive'
                    ? 'bg-emerald-50 text-emerald-700'
                    : kpi.tone === 'negative'
                    ? 'bg-rose-50 text-rose-700'
                    : kpi.tone === 'warning'
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-indigo-50 text-indigo-700';

                return (
                  <div
                    key={idx}
                    data-kpi-card
                    className="bg-white rounded-2xl p-4 border border-slate-100 shadow-[0_6px_24px_rgba(15,23,42,0.05)] flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="w-7 h-7 rounded-lg bg-indigo-50 text-[#5B4CE2] flex items-center justify-center">
                        {KpiIcon && <KpiIcon className="w-4 h-4" />}
                      </span>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-500 truncate">{kpi.label}</p>
                      <p className="mt-1 text-xl font-bold text-slate-900 font-mono-tabular truncate">
                        {kpi.value}
                      </p>
                      {kpi.subtext && (
                        <p className="mt-1 text-[11px] text-slate-400 truncate">{kpi.subtext}</p>
                      )}
                    </div>
                    {kpi.badgeText && (
                      <div className="mt-2.5">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${deltaColor}`}
                        >
                          {kpi.badgeText}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </section>
          )}

          {/* Main Workspace Body */}
          <main className="px-5 md:px-8 py-6 flex-1 space-y-6">{children}</main>
        </div>

        {/* Right Contextual Filters & User Profile Sidebar (Figma Right Rail) */}
        <aside className="hidden xl:flex flex-col justify-between w-[290px] shrink-0 bg-white border-l border-slate-200/80 xl:rounded-tl-[36px] xl:-ml-4 relative z-20 pt-7 pb-6 px-6 no-print">
          <div className="space-y-6">
            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
              <Filter className="w-4 h-4 text-[#0B044B]" />
              <h2 className="font-display text-base font-bold text-slate-900">Filters</h2>
            </div>

            {filterSlot ? (
              <div className="space-y-4">
                {filterSlot}
                {(onApplyFilters || onResetFilters) && (
                  <div className="grid grid-cols-2 gap-2.5 pt-2">
                    {onApplyFilters && (
                      <button
                        type="button"
                        onClick={onApplyFilters}
                        className="px-4 py-2 rounded-lg bg-[#0B044B] hover:bg-[#160D75] text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Apply
                      </button>
                    )}
                    {onResetFilters && (
                      <button
                        type="button"
                        onClick={onResetFilters}
                        className="px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Use workspace tabs to browse services, track bookings, and manage your account.
              </p>
            )}

            <div className="pt-4 border-t border-slate-100 space-y-2.5 text-xs text-slate-600">
              <button
                type="button"
                onClick={() => setNotifDrawerOpen(true)}
                className="w-full flex items-center justify-between py-1.5 hover:text-[#0B044B] transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Bell className="w-4 h-4 text-slate-400" />
                  <span>Notifications</span>
                </span>
                {unreadCount > 0 && (
                  <span className="font-mono-tabular font-semibold text-[#5B4CE2]">
                    {unreadCount} unread
                  </span>
                )}
              </button>
              <Link
                to="/track"
                className="w-full flex items-center gap-2 py-1.5 hover:text-[#0B044B] transition-colors"
              >
                <HelpCircle className="w-4 h-4 text-slate-400" />
                <span>Public Booking Tracker</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  const faqTab = tabs.find((t) => t.id === 'faq' || t.id === 'profile');
                  if (faqTab) onTabChange?.(faqTab.id);
                }}
                className="w-full flex items-center gap-2 py-1.5 hover:text-[#0B044B] transition-colors cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-slate-400" />
                <span>Policies & User Guide</span>
              </button>
            </div>
          </div>

          {/* Pinned User Profile Footer */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-slate-100 text-[#0B044B] font-display font-bold text-xs flex items-center justify-center shrink-0">
                  {initials}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 truncate">{user?.name}</p>
                <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              title="Sign Out"
              className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </aside>
      </div>

      {/* Live Toast Alert */}
      {latestToast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm bg-[#0B044B] text-white rounded-2xl p-4 shadow-xl border border-indigo-400/20 flex items-start gap-3 no-print">
          <Bell className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold">{latestToast.title}</p>
            <p className="text-xs text-indigo-100 mt-0.5">{latestToast.message}</p>
          </div>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss alert"
            className="text-indigo-200 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Slide-over Notifications Drawer */}
      {notifDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 no-print">
          <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">Notifications</h3>
                <p className="text-[11px] text-slate-500">Delivery: {transportMode}</p>
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllAsRead}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#5B4CE2] hover:bg-indigo-50 cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Mark all read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNotifDrawerOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {notifications.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  No notifications yet. Live updates for your bookings will appear here.
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n._id}
                    className={`px-5 py-4 transition-colors ${
                      n.isRead ? 'bg-white' : 'bg-indigo-50/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                        <p className="text-xs text-slate-600">{n.message}</p>
                        <p className="text-[11px] text-slate-400 font-mono-tabular">
                          {new Date(n.createdAt).toLocaleString()}
                        </p>
                      </div>
                      {!n.isRead && (
                        <button
                          type="button"
                          onClick={() => markAsRead(n._id)}
                          className="text-[11px] font-semibold text-[#5B4CE2] hover:underline shrink-0 cursor-pointer"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex bg-slate-950/40 lg:hidden no-print">
          <div className="w-72 bg-white h-full p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <SahulatLogo size={30} />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-lg text-slate-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="mt-4 space-y-1">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        onTabChange?.(tab.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium ${
                        isActive ? 'bg-[#0B044B] text-white' : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {Icon && <Icon className="w-4 h-4" />}
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <button
              type="button"
              onClick={logout}
              className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && filterSlot && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 xl:hidden no-print">
          <div className="w-80 bg-white h-full p-5 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <span className="font-display font-bold text-slate-900">Filters</span>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="p-1.5 rounded-lg text-slate-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {filterSlot}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-4">
              {onApplyFilters && (
                <button
                  type="button"
                  onClick={() => {
                    onApplyFilters();
                    setMobileFilterOpen(false);
                  }}
                  className="px-4 py-2 rounded-lg bg-[#0B044B] text-white text-xs font-semibold"
                >
                  Apply
                </button>
              )}
              {onResetFilters && (
                <button
                  type="button"
                  onClick={() => {
                    onResetFilters();
                    setMobileFilterOpen(false);
                  }}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
