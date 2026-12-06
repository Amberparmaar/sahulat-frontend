import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock, MapPin, Search, ShieldCheck } from 'lucide-react';
import api from '../api/axios.js';
import { SahulatLogo } from '../components/SahulatLogo.jsx';

export default function PublicTrackPage() {
  const { trackingNumber: paramTrack } = useParams();
  const navigate = useNavigate();
  const [query, setQuery] = useState(paramTrack || '');
  const [tracking, setTracking] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchTracking = async (code) => {
    const clean = (code || '').trim().toUpperCase();
    if (!clean) return;
    try {
      setLoading(true);
      setError('');
      const res = await api.get(`/public/track/${encodeURIComponent(clean)}`);
      setTracking(res.data?.data?.tracking || null);
    } catch (err) {
      setTracking(null);
      setError(err.friendlyMessage || 'Booking tracking number not found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (paramTrack) {
      setQuery(paramTrack);
      fetchTracking(paramTrack);
    }
  }, [paramTrack]);

  const onSearch = (e) => {
    e.preventDefault();
    const clean = query.trim().toUpperCase();
    if (!clean) return;
    navigate(`/track/${clean}`);
  };

  return (
    <div className="min-h-screen bg-[#F4F6FB]">
      <header className="bg-gradient-to-br from-[#060235] via-[#0E0759] to-[#23178C] text-white px-6 py-5">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
          <SahulatLogo size={34} light />
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Dashboard Sign In
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-10 space-y-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 space-y-4">
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900">
              Public Booking Status Tracker
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Enter your Sahulat tracking code (e.g., SH-2026-0001) or scan a receipt QR code. Only
              non-sensitive status and area info are displayed publicly.
            </p>
          </div>

          <form onSubmit={onSearch} className="flex gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="SH-2026-0001"
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm font-mono-tabular uppercase focus:outline-none focus:ring-2 focus:ring-[#5B4CE2]"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#0B044B] hover:bg-[#191075] text-white text-xs font-semibold cursor-pointer"
            >
              Track
            </button>
          </form>
        </div>

        {loading && (
          <div className="bg-white rounded-2xl p-6 border border-slate-100 space-y-3">
            <div className="h-4 bg-slate-100 rounded w-1/3 animate-pulse" />
            <div className="h-24 bg-slate-100 rounded animate-pulse" />
          </div>
        )}

        {error && !loading && (
          <div className="bg-white rounded-2xl p-6 border border-rose-200 text-sm text-rose-700">
            {error}
          </div>
        )}

        {tracking && !loading && (
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <p className="text-xs text-slate-400">Tracking Number</p>
                <h2 className="font-display text-2xl font-bold text-[#0B044B] font-mono-tabular">
                  {tracking.trackingNumber}
                </h2>
                <p className="text-sm font-semibold text-slate-800 mt-1">{tracking.serviceTitle}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {tracking.categoryName} ·{' '}
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {tracking.area}, {tracking.city}
                  </span>
                </p>
              </div>
              <div className="text-right space-y-1">
                <span className="inline-block px-3 py-1 rounded-lg bg-indigo-50 text-[#0B044B] text-xs font-bold">
                  {tracking.status}
                </span>
                <p className="text-xs text-slate-500">
                  Slot: <span className="font-mono-tabular">{tracking.scheduledDate} {tracking.scheduledTime}</span>
                </p>
                <p className="text-xs text-slate-600 inline-flex items-center gap-1 justify-end">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  {tracking.providerBusinessName}
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-bold text-slate-700">Verified Status Timeline</h3>
              {tracking.timeline?.map((step, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#5B4CE2]" />
                    <span className="font-semibold text-slate-900">{step.status}</span>
                    <span className="text-slate-400 capitalize">by {step.changedByRole}</span>
                  </div>
                  <span className="text-slate-500 font-mono-tabular inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {new Date(step.timestamp).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
