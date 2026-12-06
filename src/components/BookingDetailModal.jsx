import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  MapPin,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import api from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';

export function BookingDetailModal({ bookingId, onClose, onUpdated, onOpenReceipt }) {
  const { user, setWalletBalance } = useAuth();
  const [booking, setBooking] = useState(null);
  const [history, setHistory] = useState([]);
  const [review, setReview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Idempotency key held per active payment attempt so retries never double-charge
  const [paymentAttemptKey, setPaymentAttemptKey] = useState(
    () => `pay-${bookingId}-${Date.now()}`
  );
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [statusNote, setStatusNote] = useState('');

  const loadDetails = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/bookings/${bookingId}`);
      const data = res.data?.data;
      setBooking(data.booking);
      setHistory(data.statusHistory || []);
      setReview(data.review || null);
      setError('');
    } catch (err) {
      setError(err.friendlyMessage || 'Failed to load booking details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (bookingId) {
      setPaymentAttemptKey(`pay-${bookingId}-${Date.now()}`);
      loadDetails();
    }
  }, [bookingId]);

  const handleStatusUpdate = async (nextStatus) => {
    try {
      setActionLoading(true);
      setError('');
      await api.patch(`/bookings/${bookingId}/status`, {
        status: nextStatus,
        note: statusNote || undefined,
      });
      setStatusNote('');
      setNotice(`Status updated to ${nextStatus}.`);
      await loadDetails();
      onUpdated?.();
    } catch (err) {
      setError(err.friendlyMessage || 'Could not update booking status.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleWalletPay = async () => {
    try {
      setActionLoading(true);
      setError('');
      const res = await api.post(
        `/wallet/pay/${bookingId}`,
        { idempotencyKey: paymentAttemptKey },
        { headers: { 'Idempotency-Key': paymentAttemptKey } }
      );
      const data = res.data?.data;
      if (typeof data?.wallet?.balance === 'number') {
        setWalletBalance(data.wallet.balance);
      }
      setNotice(
        data?.idempotentReplay
          ? 'Payment verified safely (idempotent replay — no duplicate charge).'
          : `Payment completed! Receipt ${data?.transaction?.receiptNumber || ''} generated.`
      );
      await loadDetails();
      onUpdated?.();
    } catch (err) {
      setError(err.friendlyMessage || 'Wallet payment failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      setError('');
      await api.post(`/bookings/${bookingId}/review`, { rating, comment });
      setNotice('Review submitted. Thank you for your feedback!');
      await loadDetails();
      onUpdated?.();
    } catch (err) {
      setError(err.friendlyMessage || 'Could not submit review.');
    } finally {
      setActionLoading(false);
    }
  };

  const providerNextActions = () => {
    if (!booking || user?.role !== 'provider') return [];
    if (booking.status === 'Requested') return ['Accepted', 'Cancelled'];
    if (booking.status === 'Accepted') return ['On the way', 'Cancelled'];
    if (booking.status === 'On the way') return ['In Progress', 'Cancelled'];
    if (booking.status === 'In Progress') return ['Completed'];
    return [];
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
        <div className="px-6 py-4 bg-[#0B044B] text-white flex items-center justify-between">
          <div>
            <p className="text-[11px] text-indigo-200">Booking Lifecycle & Receipt</p>
            <h3 className="font-display text-lg font-bold font-mono-tabular">
              {booking?.trackingNumber || 'Loading...'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}
          {notice && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
              {notice}
            </div>
          )}

          {loading || !booking ? (
            <div className="space-y-3 py-8">
              <div className="h-5 bg-slate-100 rounded w-1/3 animate-pulse" />
              <div className="h-28 bg-slate-100 rounded animate-pulse" />
            </div>
          ) : (
            <>
              {/* Top Summary */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4 border-b border-slate-100">
                <div className="space-y-1.5">
                  <p className="text-xs text-slate-400">Service Booked</p>
                  <p className="font-display font-bold text-slate-900">
                    {booking.serviceId?.title}
                  </p>
                  <p className="text-xs text-slate-600">
                    {booking.categoryId?.name} · {booking.scheduledDate} at {booking.scheduledTime}
                  </p>
                  <p className="text-xs text-slate-600 inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {booking.area} — {booking.address}
                  </p>
                </div>

                <div className="space-y-1.5 md:text-right">
                  <p className="text-xs text-slate-400">Amount & Status</p>
                  <p className="font-mono-tabular text-xl font-bold text-[#0B044B]">
                    PKR {Number(booking.amount).toLocaleString()}
                  </p>
                  <p className="text-xs font-semibold text-slate-700">
                    Status: {booking.status} · Payment: {booking.paymentStatus}
                  </p>
                  <p className="text-xs text-slate-500 inline-flex items-center gap-1 md:justify-end">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    {booking.providerId?.businessName}
                  </p>
                </div>
              </div>

              {/* Actions Bar */}
              <div className="flex flex-wrap items-center gap-2.5">
                {user?.role === 'customer' &&
                  booking.paymentStatus === 'Unpaid' &&
                  booking.status !== 'Cancelled' && (
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={handleWalletPay}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B044B] hover:bg-[#191075] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                    >
                      <CreditCard className="w-4 h-4" />
                      Pay PKR {Number(booking.amount).toLocaleString()} with Sahulat Wallet
                    </button>
                  )}

                {booking.paymentStatus === 'Paid' && (
                  <button
                    type="button"
                    onClick={() => onOpenReceipt?.(booking._id)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    <FileText className="w-4 h-4" />
                    View QR Receipt
                  </button>
                )}

                {user?.role === 'customer' &&
                  ['Requested', 'Accepted'].includes(booking.status) && (
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => handleStatusUpdate('Cancelled')}
                      className="px-4 py-2 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold disabled:opacity-50 cursor-pointer"
                    >
                      Cancel Booking
                    </button>
                  )}
              </div>

              {/* Provider Status Transition Controls */}
              {user?.role === 'provider' && providerNextActions().length > 0 && (
                <div className="p-4 rounded-xl bg-[#F4F6FB] border border-slate-200/70 space-y-3">
                  <p className="text-xs font-bold text-slate-800">Update Job Status</p>
                  <input
                    type="text"
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    placeholder="Optional note for status history (e.g. Dispatched with spares)"
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#5B4CE2]"
                  />
                  <div className="flex flex-wrap gap-2">
                    {providerNextActions().map((st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleStatusUpdate(st)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50 ${
                          st === 'Cancelled'
                            ? 'border border-rose-200 text-rose-700 hover:bg-rose-50'
                            : 'bg-[#0B044B] text-white hover:bg-[#191075]'
                        }`}
                      >
                        Mark as {st}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Immutable Booking Status History */}
              <div className="space-y-3">
                <h4 className="font-display text-sm font-bold text-slate-900">
                  Immutable Status History
                </h4>
                <div className="space-y-2.5">
                  {history.map((item) => (
                    <div
                      key={item._id}
                      className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#5B4CE2] mt-0.5 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900">{item.status}</span>
                          <span className="text-[11px] text-slate-400 font-mono-tabular inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(item.timestamp).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">{item.note}</p>
                        <p className="text-[11px] text-slate-400 capitalize mt-0.5">
                          Actor: {item.changedBy?.name || 'System'} ({item.changedByRole})
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Customer Review Form */}
              {user?.role === 'customer' && booking.status === 'Completed' && !review && (
                <form
                  onSubmit={handleReviewSubmit}
                  className="p-4 rounded-xl bg-[#F4F6FB] border border-slate-200/70 space-y-3"
                >
                  <p className="text-xs font-bold text-slate-900">Rate Your Service Experience</p>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setRating(num)}
                        className="p-1 cursor-pointer"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            num <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={2}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share how the provider performed..."
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#5B4CE2]"
                  />
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="px-4 py-2 rounded-lg bg-[#0B044B] text-white text-xs font-semibold cursor-pointer"
                  >
                    Submit Review
                  </button>
                </form>
              )}

              {review && (
                <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200/70 space-y-1">
                  <div className="flex items-center gap-1 text-amber-500">
                    {Array.from({ length: review.rating }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    ))}
                    <span className="text-xs font-bold text-slate-900 ml-1">Customer Review</span>
                  </div>
                  <p className="text-xs text-slate-700">{review.comment || 'No comment written.'}</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
