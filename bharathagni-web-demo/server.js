import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import cors from 'cors';
import Razorpay from 'razorpay';

const app = express();
const PORT = Number(process.env.PORT || 5000);
const KEY_ID = process.env.RAZORPAY_KEY_ID;
const KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;
const WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET;

app.use(cors());
// Capture raw body for Razorpay webhook HMAC verification
app.use(express.json({
  verify: (req, _res, buf) => {
    req.rawBody = buf;
  },
}));

function getRazorpayClient() {
  if (!KEY_ID || !KEY_SECRET) {
    return null;
  }
  return new Razorpay({
    key_id: KEY_ID,
    key_secret: KEY_SECRET,
  });
}

// Health check (never exposes credentials)
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    razorpay_configured: Boolean(KEY_ID && KEY_SECRET),
  });
});

// STEP 1: Create Razorpay Order
app.post('/api/create-order', async (req, res) => {
  try {
    const razorpay = getRazorpayClient();
    if (!razorpay) {
      return res.status(401).json({
        error: 'Razorpay credentials are not configured on the server.',
      });
    }

    const { amount, currency = 'INR', receipt, notes } = req.body || {};
    const parsedAmount = Number(amount);

    if (!Number.isFinite(parsedAmount) || Math.round(parsedAmount) < 100) {
      return res.status(400).json({
        error: 'Invalid amount. Minimum amount is 100 paise (₹1).',
      });
    }

    const order = await razorpay.orders.create({
      amount: Math.round(parsedAmount),
      currency: String(currency).toUpperCase(),
      receipt: receipt ? String(receipt).slice(0, 40) : `rcpt_${Date.now()}`,
      notes: notes && typeof notes === 'object' ? notes : {},
    });

    return res.status(200).json({
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      receipt: order.receipt,
    });
  } catch (err) {
    const statusCode = err?.statusCode || err?.response?.status;
    if (statusCode === 401) {
      return res.status(401).json({
        error: 'Razorpay authentication failed. Verify RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.',
      });
    }
    const detail = err?.error?.description || err?.message || 'Failed to create Razorpay order.';
    console.error('[Razorpay create-order error]', detail);
    return res.status(500).json({ error: detail });
  }
});

// STEP 3: Verify Razorpay Payment Signature (HMAC-SHA256)
app.post('/api/verify-payment', (req, res) => {
  if (!KEY_SECRET) {
    return res.status(401).json({
      verified: false,
      error: 'RAZORPAY_KEY_SECRET is not configured on the server.',
    });
  }

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({
      verified: false,
      error: 'Missing required fields: razorpay_order_id, razorpay_payment_id, razorpay_signature.',
    });
  }

  const expectedSignature = crypto
    .createHmac('sha256', KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  const receivedBuf = Buffer.from(String(razorpay_signature), 'utf8');

  const signaturesMatch =
    expectedBuf.length === receivedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, receivedBuf);

  if (!signaturesMatch) {
    return res.status(400).json({
      verified: false,
      error: 'Signature verification failed. Payment not marked as paid.',
    });
  }

  return res.status(200).json({
    verified: true,
    order_id: razorpay_order_id,
    payment_id: razorpay_payment_id,
  });
});

// STEP 7: Fetch payment status directly from Razorpay (confirm captured/authorized)
app.get('/api/payment-status/:paymentId', async (req, res) => {
  try {
    const razorpay = getRazorpayClient();
    if (!razorpay) {
      return res.status(401).json({ error: 'Razorpay credentials are not configured on the server.' });
    }
    const { paymentId } = req.params;
    if (!paymentId || !String(paymentId).startsWith('pay_')) {
      return res.status(400).json({ error: 'Invalid payment ID.' });
    }
    const payment = await razorpay.payments.fetch(paymentId);
    return res.status(200).json({
      payment_id: payment.id,
      order_id: payment.order_id,
      amount: payment.amount,
      currency: payment.currency,
      status: payment.status,
      method: payment.method,
      captured: Boolean(payment.captured),
    });
  } catch (err) {
    const detail = err?.error?.description || err?.message || 'Unable to fetch payment status.';
    return res.status(err?.statusCode || 500).json({ error: detail });
  }
});

// GO-LIVE STEP 3: Razorpay Webhook Receiver (verifies X-Razorpay-Signature)
app.post('/api/razorpay-webhook', (req, res) => {
  if (!WEBHOOK_SECRET) {
    return res.status(401).json({ error: 'RAZORPAY_WEBHOOK_SECRET is not configured on the server.' });
  }
  const signature = req.get('x-razorpay-signature');
  if (!signature || !req.rawBody) {
    return res.status(400).json({ error: 'Missing webhook signature or body.' });
  }
  const expected = crypto
    .createHmac('sha256', WEBHOOK_SECRET)
    .update(req.rawBody)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(String(signature), 'utf8');
  const valid = expectedBuf.length === receivedBuf.length && crypto.timingSafeEqual(expectedBuf, receivedBuf);

  if (!valid) {
    return res.status(400).json({ error: 'Invalid webhook signature.' });
  }

  const event = req.body?.event || 'unknown';
  const paymentEntity = req.body?.payload?.payment?.entity;
  console.log(`[Razorpay webhook] ${event}`, paymentEntity?.id || '');
  return res.status(200).json({ received: true, event });
});

app.listen(PORT, () => {
  console.log(`BharatAgni Razorpay API running on http://localhost:${PORT}`);
});
