// ─────────────────────────────────────────────
//  BharatAgni – Razorpay Standard Web Checkout
//  Uses VITE_RAZORPAY_KEY_ID only (NEVER KEY_SECRET)
// ─────────────────────────────────────────────

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

/**
 * Initiates Razorpay Standard Checkout:
 * 1. Calls POST /api/create-order on backend
 * 2. Opens Razorpay payment modal with order_id
 * 3. Sends payment_id, order_id, signature to POST /api/verify-payment
 */
export async function openRazorpayCheckout({
  amountINR,
  receipt,
  description = 'BharatAgni Service Payment',
  prefill = {},
  notes = {},
  onSuccess,
  onError,
  onDismiss,
}) {
  const keyId = import.meta.env.VITE_RAZORPAY_KEY_ID;
  if (!keyId) {
    onError?.('VITE_RAZORPAY_KEY_ID is not configured in .env.');
    return;
  }

  if (typeof window === 'undefined' || !window.Razorpay) {
    onError?.('Razorpay Checkout script failed to load. Check your internet connection.');
    return;
  }

  const amountPaise = Math.round(Number(amountINR) * 100);
  if (!Number.isFinite(amountPaise) || amountPaise < 100) {
    onError?.('Minimum payment amount is ₹1 (100 paise).');
    return;
  }

  // Step 1: Create order via backend
  let order;
  try {
    const res = await fetch(`${API_BASE}/api/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt: receipt || `bharatagni_${Date.now()}`,
        notes,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || 'Could not create payment order.');
    }
    order = data;
  } catch (err) {
    onError?.(err?.message || 'Unable to reach payment backend.');
    return;
  }

  // Step 2: Open Razorpay Checkout Modal
  const rzp = new window.Razorpay({
    key: keyId,
    amount: order.amount,
    currency: order.currency,
    order_id: order.order_id,
    name: 'BharatAgni',
    description,
    prefill: {
      name: prefill.name || '',
      email: prefill.email || '',
      contact: prefill.phone || '',
    },
    notes,
    theme: {
      color: '#FFC700',
    },
    modal: {
      ondismiss: () => {
        onDismiss?.();
      },
    },
    handler: async (response) => {
      // Step 3: Verify HMAC-SHA256 signature on backend
      try {
        const verifyRes = await fetch(`${API_BASE}/api/verify-payment`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          }),
        });
        const verifyData = await verifyRes.json();
        if (!verifyRes.ok || !verifyData.verified) {
          throw new Error(verifyData?.error || 'Payment signature verification failed.');
        }
        onSuccess?.({
          ...verifyData,
          amountINR: order.amount / 100,
          currency: order.currency,
        });
      } catch (err) {
        onError?.(err?.message || 'Payment verification failed.');
      }
    },
  });

  rzp.on('payment.failed', (failure) => {
    const desc =
      failure?.error?.description ||
      failure?.error?.reason ||
      'Payment failed. Please try again.';
    onError?.(desc);
  });

  rzp.open();
}
