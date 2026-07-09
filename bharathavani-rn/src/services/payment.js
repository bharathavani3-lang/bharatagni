// ─────────────────────────────────────────────
//  BharatAgni – Payment Service (Razorpay)
// ─────────────────────────────────────────────

import RazorpayCheckout from 'react-native-razorpay';
import { supabase } from './supabase';


const RAZORPAY_KEY = 'rzp_live_XXXXXXXXXXXXXXXX'; // Replace with your live key
const API_BASE     = 'https://api.bharatagni.in'; // Your Node.js backend URL
const COMMISSION   = 0.12; // 12% platform fee

// ── Step 1: Create order via backend ─────────

export async function createOrder(amountINR, bookingId, customerPhone) {
  const res = await fetch(`${API_BASE}/payments/create-order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      amount:   Math.round(amountINR * 100), // paise
      currency: 'INR',
      receipt:  bookingId,
      notes:    { bookingId, customerPhone, app: 'BharatAgni' },
    }),
  });
  if (!res.ok) throw new Error('Could not create payment order');
  return res.json();
}

// ── Step 2: Open Razorpay checkout ───────────

export async function openCheckout({ order, customerName, customerPhone, customerEmail = '' }) {
  const options = {
    description:  'BharatAgni Service Payment',
    image:        'https://bharatagni.in/logo.png',
    currency:     'INR',
    key:          RAZORPAY_KEY,
    amount:       order.amount,
    order_id:     order.id,
    name:         'BharatAgni',
    prefill: {
      name:    customerName,
      email:   customerEmail,
      contact: customerPhone,
    },
    theme:  { color: '#FF6000' },
    method: { upi: true, card: true, netbanking: true, wallet: true },
  };

  return RazorpayCheckout.open(options);
  // returns: { razorpay_payment_id, razorpay_order_id, razorpay_signature }
}

// ── Step 3: Verify payment signature ─────────

export async function verifyPayment(paymentId, orderId, signature) {
  const res = await fetch(`${API_BASE}/payments/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      razorpayPaymentId: paymentId,
      razorpayOrderId:   orderId,
      razorpaySignature: signature,
    }),
  });
  if (!res.ok) throw new Error('Payment verification failed');
  return res.json();
}

// ── Step 4: Record payment in Firestore ───────

export async function recordPayment({ bookingId, bookingDocId, customerId, partnerId, amountINR, paymentId, orderId, method }) {
  const net = Math.round(amountINR * (1 - COMMISSION));

  // Save payment record
  await supabase.from('payments').insert({
    booking_id: bookingId,
    booking_doc_id: bookingDocId,
    customer_id: customerId,
    partner_id: partnerId,
    amount: amountINR,
    currency: 'INR',
    razorpay_payment_id: paymentId,
    razorpay_order_id: orderId,
    method,
    status: 'captured',
    paid_at: new Date().toISOString(),
  });

  // Mark booking as paid
  await supabase.from('bookings').update({
    payment_status: 'paid',
    payment_id: paymentId,
    paid_at: new Date().toISOString(),
  }).eq('id', bookingDocId);

  // Credit partner earnings (increment via raw update)
  const { data: user } = await supabase.from('users').select('earnings').eq('id', partnerId).single();
  const earnings = user?.earnings || { total: 0, today: 0, week: 0, month: 0 };
  await supabase.from('users').update({
    earnings: {
      total: (earnings.total || 0) + net,
      today: (earnings.today || 0) + net,
      week:  (earnings.week  || 0) + net,
      month: (earnings.month || 0) + net,
    },
  }).eq('id', partnerId);
}

// ── Full payment flow (convenience) ──────────

export async function processPayment({ bookingDocId, bookingId, amountINR, customerName, customerPhone, customerId, partnerId }) {
  const order = await createOrder(amountINR, bookingId, customerPhone);
  const payment = await openCheckout({ order, customerName, customerPhone });
  await verifyPayment(payment.razorpay_payment_id, payment.razorpay_order_id, payment.razorpay_signature);
  await recordPayment({
    bookingDocId, bookingId, customerId, partnerId,
    amountINR, method: 'razorpay',
    paymentId: payment.razorpay_payment_id,
    orderId:   payment.razorpay_order_id,
  });
  return payment;
}
