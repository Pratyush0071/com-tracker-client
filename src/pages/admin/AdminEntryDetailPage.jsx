import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, Package, ReceiptText, User } from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../../api/client.js';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton.jsx';
import { StatusLabel } from '../../components/common/StatusLabel.jsx';
import {
  formatDateTimeIST,
  formatINRFromPaise,
  formatISTDateDisplay,
  formatTime12HourIST,
} from '../../utils/format.js';

export function AdminEntryDetailPage() {
  const { entryId } = useParams();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!entryId) return;
    setLoading(true);
    setNotFound(false);
    apiClient
      .get(`/admin/sales/${entryId}`)
      .then((res) => {
        setData(res.data);
      })
      .catch((err) => {
        if (err?.response?.status === 404 || err?.response?.status === 400) {
          setNotFound(true);
        } else {
          showToast(getApiErrorMessage(err, 'Failed to load entry details'), 'error');
        }
      })
      .finally(() => setLoading(false));
  }, [entryId, showToast]);

  if (loading) {
    return <LoadingSkeleton rows={4} />;
  }

  if (notFound || !data?.entry) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate('/admin/sales-reports')}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('All Entries', 'सभी एंट्री')}</span>
        </button>
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
          <p className="text-base font-bold text-slate-900">
            {t('Entry not found', 'एंट्री नहीं मिली')}
          </p>
          <p className="text-sm text-slate-500 mt-1">
            {t(
              'This sales entry may have been deleted.',
              'यह बिक्री एंट्री हटाई जा चुकी हो सकती है।'
            )}
          </p>
        </div>
      </div>
    );
  }

  const { entry, employee, cycleLabel } = data;

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/admin/sales-reports')}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            aria-label="Back to All Entries"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold text-slate-900">
                {t('Entry Details', 'एंट्री विवरण')}
              </h1>
              <StatusLabel status={entry.status} />
            </div>
            <p className="text-xs text-slate-500 mt-0.5 font-mono">
              {cycleLabel}
            </p>
          </div>
        </div>

        <Link
          to={`/admin/employees/${employee.id}`}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-950 text-white text-xs font-semibold hover:bg-slate-800"
        >
          <User className="w-4 h-4" />
          <span>{t('View Employee', 'कर्मचारी देखें')}</span>
        </Link>
      </div>

      {/* Hero Amount & Commission */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
            {t('Sale Amount', 'बिक्री राशि')}
          </p>
          <p className="text-3xl font-extrabold font-mono tabular-nums text-slate-900 mt-1.5">
            {formatINRFromPaise(entry.amountPaise)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
            {t('Commission', 'कमीशन')}
          </p>
          <p className="text-3xl font-extrabold font-mono tabular-nums text-teal-700 mt-1.5">
            {formatINRFromPaise(entry.commissionPaise)}
          </p>
        </div>
      </div>

      {/* Details Card */}
      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-2 text-sm text-slate-500">
            <User className="w-4 h-4 text-slate-400" />
            {t('Employee', 'कर्मचारी')}
          </span>
          <span className="text-sm font-bold text-slate-900 text-right">
            {employee.fullName}{' '}
            <span className="font-mono text-xs text-slate-500">({employee.employeeCode})</span>
          </span>
        </div>

        <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-2 text-sm text-slate-500">
            <Package className="w-4 h-4 text-slate-400" />
            {t('Product Name', 'सामान का नाम')}
          </span>
          <span className="text-sm font-semibold text-slate-900 text-right">
            {entry.productName || '—'}
          </span>
        </div>

        <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-2 text-sm text-slate-500">
            <ReceiptText className="w-4 h-4 text-slate-400" />
            {t('Order / Place', 'ऑर्डर / जगह')}
          </span>
          <span className="text-sm font-semibold text-slate-900 text-right">
            {entry.orderName || '—'}
          </span>
        </div>

        <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-2 text-sm text-slate-500">
            <Calendar className="w-4 h-4 text-slate-400" />
            {t('Date', 'तारीख')}
          </span>
          <span className="text-sm font-mono font-semibold text-slate-900">
            {formatISTDateDisplay(entry.entryDateIST)}
          </span>
        </div>

        <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-2 text-sm text-slate-500">
            <Clock className="w-4 h-4 text-slate-400" />
            {t('Time', 'समय')}
          </span>
          <span className="text-sm font-mono font-semibold text-slate-900">
            {formatTime12HourIST(entry.entryTimeIST)}
          </span>
        </div>

        <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
          <span className="text-sm text-slate-500">
            {t('Recorded At', 'दर्ज समय')}
          </span>
          <span className="text-xs font-mono text-slate-600">
            {formatDateTimeIST(entry.createdAt)}
          </span>
        </div>
      </div>
    </div>
  );
}
