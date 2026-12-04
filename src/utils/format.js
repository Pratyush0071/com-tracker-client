export function formatINRFromPaise(paise, showZeroDecimals = false) {
  const safe = Number.isFinite(paise) ? paise : 0;
  const rupees = Math.round(safe) / 100;
  const hasDecimals = Math.abs(Math.round(safe) % 100) !== 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasDecimals || showZeroDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(rupees);
}

export function formatINRFromRupees(rupees) {
  const safe = Number.isFinite(rupees) ? rupees : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatISTDateDisplay(dateStr) {
  if (!dateStr || !dateStr.includes('-')) return dateStr || '-';
  const [y, m, d] = dateStr.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  if (!m || m < 1 || m > 12) return dateStr;
  return `${String(d).padStart(2, '0')} ${months[m - 1]} ${y}`;
}

export function formatTime12HourIST(timeStr) {
  if (!timeStr) return '-';
  const raw = String(timeStr).trim();
  if (/[AP]M$/i.test(raw)) return raw.toUpperCase();
  const match = raw.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) return raw;
  const h24 = parseInt(match[1], 10);
  const mins = match[2];
  if (Number.isNaN(h24) || h24 < 0 || h24 > 23) return raw;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  return `${String(h12).padStart(2, '0')}:${mins} ${period}`;
}

export function formatDateTimeIST(iso) {
  if (!iso) return '-';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
      .format(new Date(iso))
      .replace(/\b(am|pm)\b/gi, (m) => m.toUpperCase());
  } catch {
    return iso;
  }
}
