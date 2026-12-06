import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  Search,
  ShieldCheck,
  Star,
  Wallet,
} from 'lucide-react';
import api from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';
import { getDashboardRouteForRole } from '../components/ProtectedRoute.jsx';
import { SahulatLogo } from '../components/SahulatLogo.jsx';

export default function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [areas, setAreas] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedArea, setSelectedArea] = useState('All');
  const [trackInput, setTrackInput] = useState('');
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const heroRef = useRef(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !heroRef.current) return;
    gsap.fromTo(
      heroRef.current.querySelectorAll('[data-hero-animate]'),
      { opacity: 0, y: 14 },
      { opacity: 1, y: 0, duration: 0.45, stagger: 0.08, ease: 'power2.out', clearProps: 'transform' }
    );
  }, []);

  useEffect(() => {
    let active = true;
    const loadMarketplace = async () => {
      try {
        setLoadingCatalog(true);
        const [catRes, svcRes, areaRes, faqRes] = await Promise.all([
          api.get('/marketplace/categories'),
          api.get('/marketplace/services', {
            params: {
              categoryId: selectedCategory !== 'All' ? selectedCategory : undefined,
              area: selectedArea !== 'All' ? selectedArea : undefined,
            },
          }),
          api.get('/marketplace/areas'),
          api.get('/marketplace/policies-faq'),
        ]);
        if (!active) return;
        setCategories(catRes.data?.data?.categories || []);
        setServices(svcRes.data?.data?.services || []);
        setAreas(areaRes.data?.data?.areas || []);
        setFaqs(faqRes.data?.data?.faqs || []);
      } catch {
        // Keep clean empty states on transient error
      } finally {
        if (active) setLoadingCatalog(false);
      }
    };
    loadMarketplace();
    return () => {
      active = false;
    };
  }, [selectedCategory, selectedArea]);

  const handleTrackSubmit = (e) => {
    e.preventDefault();
    const clean = trackInput.trim().toUpperCase();
    if (clean) {
      navigate(`/track/${encodeURIComponent(clean)}`);
    } else {
      navigate('/track');
    }
  };

  const dashboardRoute = user ? getDashboardRouteForRole(user.role) : '/login';

  return (
    <div className="min-h-screen bg-[#F4F6FB] text-slate-900 flex flex-col">
      {/* Top Navigation Bar (3-zone contract) */}
      <header className="bg-[#060235] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <Link to="/" className="whitespace-nowrap shrink-0">
            <SahulatLogo size={34} light />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-indigo-100/90">
            <a href="#services" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Services
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <Link to="/track" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Track Order
            </Link>
            <a href="#policies" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Policies
            </a>
          </nav>

          <div className="shrink-0">
            <Link
              to={dashboardRoute}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#6D5BD0] hover:bg-[#5B4CE2] text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <span>{user ? 'Open Dashboard' : 'Sign In'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section (Curved Midnight Indigo Canvas matching Figma) */}
      <section
        ref={heroRef}
        className="bg-gradient-to-br from-[#060235] via-[#0E0759] to-[#23178C] text-white rounded-b-[48px] px-6 pt-12 pb-20"
      >
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <p data-hero-animate className="text-xs font-medium text-indigo-200 tracking-wide">
              Karachi · Lahore · Islamabad — Household & Health Services
            </p>
            <h1
              data-hero-animate
              className="font-display font-bold leading-[1.1] tracking-tight text-white text-balance"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
            >
              Verified everyday services booked and tracked in one place.
            </h1>
            <p data-hero-animate className="text-base text-indigo-100/85 max-w-xl leading-relaxed">
              Schedule home maintenance, physician visits, and tutoring from CNIC-verified
              providers. Pay securely from your Sahulat Wallet with QR receipts and live job status
              updates.
            </p>

            <div data-hero-animate className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to={user ? dashboardRoute : '/login'}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-[#0B044B] hover:bg-indigo-50 text-sm font-bold transition-colors whitespace-nowrap"
              >
                <span>{user ? 'Go to Workspace' : 'Book a Service'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#services"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/25 hover:bg-white/10 text-sm font-semibold text-white transition-colors whitespace-nowrap"
              >
                Browse Catalog
              </a>
            </div>
          </div>

          {/* Right Focal Card: Live Tracking Lookup + Role Access */}
          <div data-hero-animate className="lg:col-span-5">
            <div className="bg-white text-slate-900 rounded-2xl p-6 shadow-2xl border border-slate-100 space-y-5">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Track an Active Booking
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Enter a Sahulat tracking ID to inspect live job progress and timeline.
                </p>
              </div>

              <form onSubmit={handleTrackSubmit} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={trackInput}
                    onChange={(e) => setTrackInput(e.target.value)}
                    placeholder="e.g. SH-2026-0001"
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-mono-tabular uppercase focus:outline-none focus:ring-2 focus:ring-[#5B4CE2]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#0B044B] hover:bg-[#191075] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  Track
                </button>
              </form>

              <div className="pt-4 border-t border-slate-100 grid grid-cols-3 gap-3 text-xs">
                <div className="space-y-1">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <p className="font-bold text-slate-900">Verified</p>
                  <p className="text-[11px] text-slate-500">CNIC & license review</p>
                </div>
                <div className="space-y-1">
                  <Wallet className="w-4 h-4 text-[#5B4CE2]" />
                  <p className="font-bold text-slate-900">Idempotent</p>
                  <p className="text-[11px] text-slate-500">Zero double charges</p>
                </div>
                <div className="space-y-1">
                  <CheckCircle2 className="w-4 h-4 text-[#0B044B]" />
                  <p className="font-bold text-slate-900">Immutable</p>
                  <p className="text-[11px] text-slate-500">Tamper-proof logs</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Marketplace Catalog */}
      <section id="services" className="max-w-7xl w-full mx-auto px-6 py-14 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Verified Marketplace Services
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Live offerings from approved providers across supported Pakistani neighborhoods.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Filter by category"
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700"
            >
              <option value="All">All Categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={selectedArea}
              onChange={(e) => setSelectedArea(e.target.value)}
              aria-label="Filter by area"
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700"
            >
              <option value="All">All Areas</option>
              {areas.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Interactive Category Tabs */}
        {categories.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                selectedCategory === 'All'
                  ? 'bg-[#0B044B] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              All ({categories.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat._id}
                type="button"
                onClick={() => setSelectedCategory(cat._id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  selectedCategory === cat._id
                    ? 'bg-[#0B044B] text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}

        {loadingCatalog ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-44 bg-white rounded-2xl border border-slate-100 animate-pulse" />
            ))}
          </div>
        ) : services.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 border border-slate-200/80 text-center space-y-3">
            <p className="font-display text-base font-bold text-slate-900">
              No verified services published for this filter yet
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Register as a Provider, upload your verification documents, and publish your first
              service offering after Admin approval.
            </p>
            <div className="pt-2">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0B044B] text-white text-xs font-semibold"
              >
                Get Started <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {services.slice(0, 6).map((svc) => (
              <div
                key={svc._id}
                className="bg-white rounded-2xl p-5 border border-slate-200/70 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>
                      {svc.categoryId?.name} · {svc.durationMinutes} min
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                      <ShieldCheck className="w-3.5 h-3.5" /> Verified
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-900">{svc.title}</h3>
                  <p className="text-xs text-slate-600 line-clamp-2">{svc.description}</p>
                  <p className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {(svc.areaTags || []).slice(0, 3).join(', ')}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-slate-800">
                      {svc.providerId?.businessName}
                    </p>
                    <p className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      {svc.providerId?.ratingAverage || 'New'} ({svc.providerId?.ratingCount || 0})
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono-tabular font-bold text-sm text-[#0B044B]">
                      PKR {Number(svc.price).toLocaleString()}
                    </span>
                    <Link
                      to={user?.role === 'customer' ? '/customer' : '/login'}
                      className="px-3 py-1.5 rounded-lg bg-[#0B044B] text-white text-xs font-semibold whitespace-nowrap"
                    >
                      Book
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Editorial Numbered Workflow Section (Bento Grid) */}
      <section id="how-it-works" className="max-w-7xl w-full mx-auto px-6 py-8">
        <div className="mb-6">
          <h2 className="font-display text-2xl font-bold text-slate-900">
            How the Sahulat Marketplace Operates
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Role-separated Customer, Provider, and Admin workflows backed by server-side checks.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="md:col-span-2 bg-white rounded-2xl p-6 border border-slate-200/70 space-y-2">
            <p className="text-xs font-semibold text-[#5B4CE2]">01. Customer Booking & Slot Control</p>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Schedule verified visits with automatic slot conflict prevention
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
              Customers filter services by neighborhood and category, pick an available date and
              time slot, and receive a unique tracking number (SH-2026-XXXX) stored with an
              immutable status history trail.
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200/70 space-y-2">
            <p className="text-xs font-semibold text-[#5B4CE2]">02. Provider Verification</p>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Admin-reviewed CNIC & trade badges
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Providers upload CNIC and professional licenses via Multer + Cloudinary. Only verified
              providers appear in customer search and can accept jobs.
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200/70 space-y-2">
            <p className="text-xs font-semibold text-[#5B4CE2]">03. Sahulat Wallet</p>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Idempotent PKR payments & QR receipts
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Payments calculate pricing strictly on the backend, guard against retries with
              idempotency keys, and issue printable QR receipts.
            </p>
          </div>

          <div className="md:col-span-2 bg-white rounded-2xl p-6 border border-slate-200/70 space-y-2">
            <p className="text-xs font-semibold text-[#5B4CE2]">04. Real-Time Hybrid Alerts</p>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Socket.IO push updates paired with reliable HTTP polling
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
              Every job transition persists first in MongoDB, then broadcasts through JWT-verified
              Socket.IO rooms while HTTP polling keeps alerts synchronized across serverless hosts.
            </p>
          </div>
        </div>
      </section>

      {/* Policies & FAQ Section */}
      {faqs.length > 0 && (
        <section id="policies" className="max-w-7xl w-full mx-auto px-6 py-10">
          <h2 className="font-display text-xl font-bold text-slate-900 mb-5">
            Marketplace Policies & FAQ
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {faqs.map((faq) => (
              <div
                key={faq._id}
                className="bg-white rounded-2xl p-5 border border-slate-200/70 space-y-1.5"
              >
                <p className="text-[11px] font-semibold text-[#5B4CE2]">{faq.category}</p>
                <h3 className="text-sm font-bold text-slate-900">{faq.question}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Quiet Footer */}
      <footer className="mt-auto bg-white border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <SahulatLogo size={24} />
            <span>· One app for everyday Pakistani services</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/track" className="hover:text-slate-900">
              Public Tracker
            </Link>
            <Link to="/login" className="hover:text-slate-900">
              Sign In / Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
