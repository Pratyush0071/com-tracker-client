import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext.jsx';

export function RouteTransitionLoader() {
  const location = useLocation();
  const { t } = useLanguage();
  const prevPathRef = useRef(location.pathname);
  const [transitioning, setTransitioning] = useState(false);

  useEffect(() => {
    if (prevPathRef.current === location.pathname) {
      return;
    }
    prevPathRef.current = location.pathname;
    setTransitioning(true);

    const timer = setTimeout(() => {
      setTransitioning(false);
    }, 260);

    return () => clearTimeout(timer);
  }, [location.pathname]);

  if (!transitioning) return null;

  return (
    <>
      {/* Crisp top progress bar */}
      <div className="fixed top-0 inset-x-0 z-[70] h-1 bg-teal-950/20 overflow-hidden pointer-events-none">
        <div className="h-full w-full bg-teal-600 animate-pulse" />
      </div>

      {/* Subtle center loading pill during main page redirect */}
      <div className="fixed inset-0 z-[65] flex items-center justify-center bg-slate-950/25 backdrop-blur-[1px] pointer-events-none">
        <div className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-slate-900 border border-slate-700 text-white shadow-2xl">
          <div className="w-5 h-5 border-2 border-teal-400 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-semibold tracking-tight">
            {t('Loading...', 'लोड हो रहा है...')}
          </span>
        </div>
      </div>
    </>
  );
}
