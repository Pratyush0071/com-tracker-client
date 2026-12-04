import { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';

export function Modal({ open, title, onClose, children }) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="bg-slate-900 border border-slate-700 text-slate-100 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 bg-slate-950 border-b border-slate-800 sticky top-0 z-10">
          <h2 className="text-lg font-semibold text-white">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 text-slate-100">{children}</div>
      </div>
    </div>
  );
}

export function DeleteConfirmModal({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  loading = false,
  onConfirm,
  onClose,
}) {
  const { t } = useLanguage();

  return (
    <Modal
      open={open}
      title={title || t('Confirm Delete', 'हटाने की पुष्टि करें')}
      onClose={loading ? () => {} : onClose}
    >
      <div className="space-y-5">
        <div className="flex items-start gap-3 p-3.5 rounded-xl bg-red-950/60 border border-red-800/80">
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <p className="text-sm text-slate-200 leading-relaxed">
            {message ||
              t(
                'Are you sure you want to delete this item? This action cannot be undone.',
                'क्या आप वाकई इसे हटाना चाहते हैं? यह वापस नहीं हो सकेगा।'
              )}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="h-11 px-4 rounded-xl border border-slate-600 bg-slate-800 text-slate-100 text-sm font-bold hover:bg-slate-700 disabled:opacity-50 transition-colors"
          >
            {cancelLabel || t('No', 'नहीं')}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="h-11 px-4 rounded-xl bg-red-600 text-white text-sm font-bold hover:bg-red-500 disabled:opacity-50 transition-colors"
          >
            {loading
              ? t('Deleting...', 'हटाया जा रहा है...')
              : confirmLabel || t('Yes, Delete', 'हाँ, हटाएं')}
          </button>
        </div>
      </div>
    </Modal>
  );
}
