const SCRIPT = 'https://checkout.razorpay.com/v1/checkout.js';

// Calls our own server. Always gives back an object; `error` is a sentence that can be shown to the guest.
export async function callApi(path, body) {
  try {
    const response = await fetch(path, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    const result = await response.json();
    return response.ok ? result : { ...result, success: false, error: result.error || 'Something went wrong. Please try again.' };
  } catch {
    return { success: false, error: 'Could not reach the website. Please check your connection and try again.' };
  }
}

let loading;
const loadRazorpay = () =>
  (loading ||= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT;
    script.onload = resolve;
    script.onerror = () => {
      loading = null;
      reject(new Error('The payment window could not be loaded. Please try again.'));
    };
    document.body.appendChild(script);
  }));

// Razorpay only fills in a number that has its country code. Ten digits means an Indian number.
const withCountryCode = (phone) => {
  const digits = (phone || '').replace(/[^\d+]/g, '');
  return /^\d{10}$/.test(digits) ? `+91${digits}` : digits;
};

// Opens the payment window for a booking that is waiting for payment.
// 'confirmed', 'checking' (paid, but not confirmed yet), 'closed' (not paid) or { error }.
// The browser only passes on what Razorpay says; the server decides whether the booking is paid.
export async function payForBooking(booking) {
  try {
    const [order] = await Promise.all([
      callApi('/api/payments/create-order', { booking_id: booking.id }),
      loadRazorpay(),
    ]);
    if (order.error) return { error: order.error };
    if (order.paid) return { status: 'checking' };

    return await new Promise((resolve) => {
      let paid = false;
      new window.Razorpay({
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: 'Breeze and Grains',
        description: 'Room Booking Payment',
        timeout: Math.max(order.secondsLeft, 60),
        prefill: { name: booking.guest_name || '', email: booking.guest_email || '', contact: withCountryCode(booking.phone) },
        theme: { color: '#594B00' },
        modal: { ondismiss: () => paid || resolve({ status: 'closed' }) },
        handler: async (response) => {
          paid = true;
          const result = await callApi('/api/payments/verify-payment', response);
          resolve({ status: result.confirmed ? 'confirmed' : 'checking' });
        },
      }).open();
    });
  } catch (error) {
    return { error: error.message };
  }
}
