import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import gsap from 'gsap';
import {
  ArrowRight,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getDashboardRouteForRole } from '../components/ProtectedRoute.jsx';
import { SahulatLogo } from '../components/SahulatLogo.jsx';

const AREAS = [
  'DHA Phase 5',
  'DHA Phase 6',
  'Clifton Block 4',
  'Gulshan-e-Iqbal',
  'PECHS Block 6',
  'Bahria Town',
  'Model Town',
  'F-7 Markaz',
];

export default function AuthPage() {
  const { user, login, register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const cardRef = useRef(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      name: '',
      email: '',
      password: '',
      phone: '',
      role: 'customer',
      area: 'DHA Phase 5',
      city: 'Karachi',
      address: '',
      businessName: '',
      inviteCode: '',
    },
  });

  const selectedRole = watch('role');

  useEffect(() => {
    if (user) {
      navigate(getDashboardRouteForRole(user.role), { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !cardRef.current) return;
    gsap.fromTo(
      cardRef.current,
      { opacity: 0, y: 14 },
      { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out', clearProps: 'transform' }
    );
  }, [mode]);

  const onSubmit = async (values) => {
    try {
      setSubmitting(true);
      setServerError('');
      if (mode === 'login') {
        const data = await login(values.email, values.password);
        navigate(getDashboardRouteForRole(data.user.role), { replace: true });
      } else {
        const data = await registerUser(values);
        navigate(getDashboardRouteForRole(data.user.role), { replace: true });
      }
    } catch (err) {
      setServerError(err.friendlyMessage || 'Authentication failed. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6FB] flex flex-col lg:flex-row">
      {/* Left Brand Panel (Deep Midnight Indigo matching Figma Header) */}
      <div className="lg:w-[44%] bg-gradient-to-br from-[#060235] via-[#0E0759] to-[#23178C] text-white p-8 md:p-12 flex flex-col justify-between lg:rounded-br-[56px]">
        <div className="flex items-center justify-between">
          <Link to="/" className="hover:opacity-90 transition-opacity">
            <SahulatLogo size={38} light />
          </Link>
          <Link
            to="/track"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-indigo-100 transition-colors"
          >
            <Search className="w-3.5 h-3.5" />
            Track Booking
          </Link>
        </div>

        <div className="my-10 space-y-5 max-w-md">
          <h1 className="font-display text-3xl md:text-4xl font-bold leading-tight text-balance">
            One app for everyday Pakistani services.
          </h1>
          <p className="text-sm text-indigo-200 leading-relaxed">
            Book verified home technicians and health visits, pay securely with idempotent Sahulat
            Wallet receipts, and track every visit live from request to completion.
          </p>

          <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-indigo-100">
            <div className="p-3.5 rounded-xl bg-white/10 border border-white/10 space-y-1">
              <ShieldCheck className="w-4 h-4 text-emerald-300" />
              <p className="font-semibold text-white">Verified Providers</p>
              <p className="text-indigo-200/80">CNIC & license checked before going live</p>
            </div>
            <div className="p-3.5 rounded-xl bg-white/10 border border-white/10 space-y-1">
              <KeyRound className="w-4 h-4 text-indigo-300" />
              <p className="font-semibold text-white">Immutable Audit</p>
              <p className="text-indigo-200/80">SH-2026 tracking & QR payment receipts</p>
            </div>
          </div>
        </div>

        <p className="text-xs text-indigo-200/75">
          Sahulat Services Marketplace · Karachi · Lahore · Islamabad
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex-1 flex items-center justify-center p-6 md:p-12">
        <div
          ref={cardRef}
          className="w-full max-w-md bg-white rounded-2xl p-7 md:p-8 shadow-[0_8px_30px_rgba(15,23,42,0.06)] border border-slate-100 space-y-6"
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                {mode === 'login' ? 'Sign in to Sahulat' : 'Create your account'}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {mode === 'login'
                  ? 'Access your Customer, Provider, or Admin workspace.'
                  : 'Join as a household customer, service provider, or invited admin.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setServerError('');
              }}
              className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'login' ? 'bg-white text-[#0B044B] shadow-sm' : 'text-slate-600'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setServerError('');
                reset({ role: 'customer', area: 'DHA Phase 5', city: 'Karachi' });
              }}
              className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'register' ? 'bg-white text-[#0B044B] shadow-sm' : 'text-slate-600'
              }`}
            >
              Register
            </button>
          </div>

          {serverError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Account Role
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {['customer', 'provider', 'admin'].map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setValue('role', r)}
                        className={`py-2 px-3 rounded-lg text-xs font-semibold capitalize border transition-colors cursor-pointer ${
                          selectedRole === r
                            ? 'bg-[#0B044B] text-white border-[#0B044B]'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      {...register('name', { required: 'Full name is required', minLength: 2 })}
                      placeholder="e.g. Fatima Khan"
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#5B4CE2]"
                    />
                  </div>
                  {errors.name && (
                    <p className="text-[11px] text-rose-600 mt-1">{errors.name.message}</p>
                  )}
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="email"
                  {...register('email', { required: 'Email is required' })}
                  placeholder="you@sahulat.pk"
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#5B4CE2]"
                />
              </div>
              {errors.email && (
                <p className="text-[11px] text-rose-600 mt-1">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="password"
                  {...register('password', {
                    required: 'Password is required',
                    minLength: { value: 6, message: 'Minimum 6 characters' },
                  })}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#5B4CE2]"
                />
              </div>
              {errors.password && (
                <p className="text-[11px] text-rose-600 mt-1">{errors.password.message}</p>
              )}
            </div>

            {mode === 'register' && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                    <div className="relative">
                      <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        {...register('phone')}
                        placeholder="+92 300 ..."
                        className="w-full pl-8 pr-2.5 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#5B4CE2]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Area</label>
                    <div className="relative">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <select
                        {...register('area')}
                        className="w-full pl-8 pr-2 py-2 rounded-lg border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#5B4CE2]"
                      >
                        {AREAS.map((a) => (
                          <option key={a} value={a}>
                            {a}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {selectedRole === 'provider' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Business / Service Name
                    </label>
                    <input
                      {...register('businessName', {
                        required: 'Business name is required for providers',
                      })}
                      placeholder="e.g. Karachi Home Repairs"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#5B4CE2]"
                    />
                    {errors.businessName && (
                      <p className="text-[11px] text-rose-600 mt-1">
                        {errors.businessName.message}
                      </p>
                    )}
                  </div>
                )}

                {selectedRole === 'admin' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Admin Invite Code (Required)
                    </label>
                    <input
                      {...register('inviteCode', {
                        required: 'Admin invite code is required',
                      })}
                      placeholder="Enter valid admin invite code"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#5B4CE2]"
                    />
                    {errors.inviteCode && (
                      <p className="text-[11px] text-rose-600 mt-1">{errors.inviteCode.message}</p>
                    )}
                  </div>
                )}
              </>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-[#0B044B] hover:bg-[#191075] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <span>{submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
