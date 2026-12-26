// The house rules for bookings, in one place. The server applies them; the pages use the same file to show them.
export const GST_PERCENT = 18;
export const CHECK_IN_TIME = '12:00 PM'; // the server also refuses an earlier arrival
export const CHECK_OUT_TIME = '10:00 AM';
export const MAX_GUESTS = 20;
export const MAX_NIGHTS = 30;
export const MAX_DAYS_AHEAD = 365;
export const HOLD_MINUTES = 15; // how long unpaid dates are kept
export const TERMS_VERSION = '2026-12-26'; // shown as the date on the terms and cancellation pages, and saved with each booking

const DAY = 24 * 60 * 60 * 1000;
export const isDate = (value) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) && !isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value);
export const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);

// Today's date in India, wherever the server or the visitor is.
export const todayInIndia = () => new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);

// Worked out in whole paise, so the total never contains a fraction of a paisa.
export function priceFor(roomPrice, nights) {
  const room = Math.round(Number(roomPrice) * 100) * nights;
  const gst = Math.round((room * GST_PERCENT) / 100);
  return { room: room / 100, gst: gst / 100, total: (room + gst) / 100 };
}

export const rupees = (amount) =>
  '₹' + Number(amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// The refund promised on the cancellation page. Local festivals (Onam, Vishu) also count as peak season there,
// but their dates move every year, so the admin has to choose for those.
export function refundPercent(checkIn, today = todayInIndia()) {
  const day = checkIn.slice(5);
  const peak = day >= '12-20' || day <= '01-10' || (day >= '03-15' && day <= '04-15');
  const left = daysBetween(today, checkIn);
  const [full, half] = peak ? [14, 7] : [7, 3];
  return left > full ? 100 : left >= half ? 50 : 0;
}
