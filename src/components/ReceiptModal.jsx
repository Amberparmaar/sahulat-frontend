import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ExternalLink, Printer, X } from 'lucide-react';
import api from '../api/axios.js';
import { SahulatLogo } from './SahulatLogo.jsx';

export function ReceiptModal({ bookingId, onClose }) {
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/bookings/${bookingId}/receipt`);
        if (active) setReceipt(res.data?.data?.receipt);
      } catch (err) {
        if (active) setError(err.friendlyMessage || 'Could not load receipt.');
      } finally {
        if (active) setLoading(false);
      }
    };
    if (bookingId) load();
    return () => {
      active = false;
    };
  }, [bookingId]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 bg-[#0B044B] text-white flex items-center justify-between no-print">
          <SahulatLogo size={28} light />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Receipt
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6">
          {loading ? (
            <div className="space-y-3 py-8">
              <div className="h-4 bg-slate-100 rounded w-1/2 mx-auto animate-pulse" />
              <div className="h-24 bg-slate-100 rounded animate-pulse" />
            </div>
          ) : error ? (
            <p className="text-sm text-red-600 text-center py-6">{error}</p>
          ) : receipt ? (
            <div className="space-y-5">
              <div className="flex items-start justify-between border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs text-slate-500">Official Payment Receipt</p>
                  <h3 className="font-display text-lg font-bold text-slate-900 font-mono-tabular">
                    {receipt.receiptNumber}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Tracking ID:{' '}
                    <span className="font-mono-tabular font-semibold text-[#0B044B]">
                      {receipt.trackingNumber}
                    </span>
                  </p>
                </div>
                <div className="text-right">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold ${
                      receipt.paymentStatus === 'Paid'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {receipt.paymentStatus}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-slate-400">Customer</p>
                  <p className="font-semibold text-slate-900 mt-0.5">{receipt.customerName}</p>
                </div>
                <div>
                  <p className="text-slate-400">Provider</p>
                  <p className="font-semibold text-slate-900 mt-0.5">
                    {receipt.providerName}
                    {receipt.providerVerified ? ' · Verified' : ''}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">Service</p>
                  <p className="font-semibold text-slate-900 mt-0.5">{receipt.serviceTitle}</p>
                </div>
                <div>
                  <p className="text-slate-400">Scheduled Slot</p>
                  <p className="font-semibold text-slate-900 font-mono-tabular mt-0.5">
                    {receipt.scheduledDate} · {receipt.scheduledTime}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">Area</p>
                  <p className="font-semibold text-slate-900 mt-0.5">{receipt.area}</p>
                </div>
                <div>
                  <p className="text-slate-400">Amount</p>
                  <p className="font-bold text-base text-[#0B044B] font-mono-tabular mt-0.5">
                    PKR {Number(receipt.amount).toLocaleString()}
                  </p>
                </div>
              </div>

              {/* QR Code for Public Tracking */}
              <div className="bg-[#F4F6FB] rounded-xl p-4 flex items-center gap-4 border border-slate-200/70">
                {receipt.qrCodeDataUrl && (
                  <img
                    src={receipt.qrCodeDataUrl}
                    alt={`QR code to track ${receipt.trackingNumber}`}
                    className="w-24 h-24 rounded-lg bg-white p-1 border border-slate-200 shrink-0"
                  />
                )}
                <div className="space-y-1.5 min-w-0">
                  <p className="text-xs font-bold text-slate-900">Scan to Track Live Status</p>
                  <p className="text-[11px] text-slate-500">
                    Anyone with this receipt QR can view limited status progress without exposing private address or payment info.
                  </p>
                  <Link
                    to={`/track/${receipt.trackingNumber}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B4CE2] hover:underline no-print"
                  >
                    Open Public Tracker <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
