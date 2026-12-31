// ─────────────────────────────────────────────
//  BharatAgni – Payment Service (Razorpay)
//  Matches backend endpoints:
//    POST /api/create-order
//    POST /api/verify-payment
//  NOTE: Only the public RAZORPAY_KEY_ID is used here.
//  RAZORPAY_KEY_SECRET must stay strictly on the backend server.
// ─────────────────────────────────────────────

import RazorpayCheckout from 'react-native-razorpay';
import { supabase } from './supabase';

const RAZORPAY_KEY_ID = 'rzp_test_UF8D00N990e6Ut'; // Public Test Key ID (replace with rzp_live_... key for production)
// Android emulator reaches localhost:5000 via 10.0.2.2:5000.
// For physical devices or production, point this to your deployed backend URL.
const API_BASE = typeof __DEV__ !== 'undefined' && __DEV__
  ? 'http://10.0.2.2:5000'
  : 'https://api.bharatagni.in';

const COMMISSION = 0.12; // 12% platform fee

// ── Step 1: Create order via backend ─────────

export async function createOrder(amountINR, bookingId, customerPhone = '') {
  const amountPaise = Math.round(Number(amountINR) * 100);
  if (!Number.isFinite(amountPaise) || amountPaise < 100) {
    throw new Error('Invalid amount. Minimum payment is ₹1 (100 paise).');
  }

  const res = await fetch(`${API_BASE}/api/create-order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      amount: amountPaise,
      currency: 'INR',
      receipt: bookingId ? String(bookingId).slice(0, 40) : `ba_${Date.now()}`,
      notes: { bookingId: bookingId || '', customerPhone, app: 'BharatAgni' },
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || 'Could not create payment order');
  }
  return data; // { order_id, amount, currency, receipt }
}

// ── Step 2: Open Razorpay checkout ───────────

export async function openCheckout({ order, customerName = '', customerPhone = '', customerEmail = '' }) {
  const orderId = order?.order_id || order?.id;
  if (!orderId) {
    throw new Error('Missing order_id from payment backend.');
  }

  const options = {
    description: 'BharatAgni Service Payment',
    image: 'https://bharatagni.in/logo.png',
    currency: order.currency || 'INR',
    key: RAZORPAY_KEY_ID,
    amount: String(order.amount),
    order_id: orderId,
    name: 'BharatAgni',
    prefill: {
      name: customerName,
      email: customerEmail,
      contact: customerPhone,
    },
    theme: { color: '#FFC700' },
    method: { upi: true, card: true, netbanking: true, wallet: true },
  };

  return RazorpayCheckout.open(options);
  // returns: { razorpay_payment_id, razorpay_order_id, razorpay_signature }
}

// ── Step 3: Verify payment signature ─────────

export async function verifyPayment(paymentId, orderId, signature) {
  if (!paymentId || !orderId || !signature) {
    throw new Error('Missing Razorpay payment verification fields.');
  }

  const res = await fetch(`${API_BASE}/api/verify-payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      razorpay_payment_id: paymentId,
      razorpay_order_id: orderId,
      razorpay_signature: signature,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.verified) {
    throw new Error(data?.error || 'Payment verification failed');
  }
  return data; // { verified: true, order_id, payment_id }
}

// ── Step 4: Record verified payment in Supabase ──

export async function recordPayment({
  bookingId,
  bookingDocId,
  customerId,
  partnerId,
  amountINR,
  paymentId,
  orderId,
  method = 'razorpay',
}) {
  const net = Math.round(Number(amountINR) * (1 - COMMISSION));

  // Save payment record
  const { error: payErr } = await supabase.from('payments').insert({
    booking_id: bookingId,
    booking_doc_id: bookingDocId,
    customer_id: customerId,
    partner_id: partnerId,
    amount: Number(amountINR),
    currency: 'INR',
    razorpay_payment_id: paymentId,
    razorpay_order_id: orderId,
    method,
    status: 'paid',
    paid_at: new Date().toISOString(),
  });
  if (payErr) throw payErr;

  // Mark service request as paid if booking/service ID provided
  if (bookingDocId) {
    await supabase
      .from('services')
      .update({
        status: 'paid',
      })
      .eq('id', bookingDocId);
  }

  // Credit partner earnings safely
  if (partnerId) {
    const { data: userRow } = await supabase
      .from('users')
      .select('earnings')
      .eq('id', partnerId)
      .maybeSingle();

    const earnings =
      userRow?.earnings && typeof userRow.earnings === 'object'
        ? userRow.earnings
        : { total: 0, today: 0, week: 0, month: 0 };

    await supabase
      .from('users')
      .update({
        earnings: {
          total: (Number(earnings.total) || 0) + net,
          today: (Number(earnings.today) || 0) + net,
          week: (Number(earnings.week) || 0) + net,
          month: (Number(earnings.month) || 0) + net,
        },
      })
      .eq('id', partnerId);
  }
}

// ── Full payment flow (convenience) ──────────

export async function processPayment({
  bookingDocId,
  bookingId,
  amountINR,
  customerName,
  customerPhone,
  customerEmail = '',
  customerId,
  partnerId,
}) {
  const order = await createOrder(amountINR, bookingId, customerPhone);
  const payment = await openCheckout({ order, customerName, customerPhone, customerEmail });
  await verifyPayment(
    payment.razorpay_payment_id,
    payment.razorpay_order_id,
    payment.razorpay_signature
  );
  await recordPayment({
    bookingDocId,
    bookingId,
    customerId,
    partnerId,
    amountINR,
    method: 'razorpay',
    paymentId: payment.razorpay_payment_id,
    orderId: payment.razorpay_order_id,
  });
  return payment;
}
