// ─────────────────────────────────────────────
//  BharatAgni – PaymentService (Razorpay order creation, HMAC verification, partner earnings)
// ─────────────────────────────────────────────

import {
  createOrder,
  openCheckout,
  verifyPayment,
  recordPayment,
  processPayment
} from './payment';

export const paymentService = {
  // Create order via backend server
  async createOrder(amountINR, bookingId, customerPhone) {
    return createOrder(amountINR, bookingId, customerPhone);
  },

  // Open the Razorpay checkout overlay
  async openCheckout({ order, customerName, customerPhone, customerEmail = '' }) {
    return openCheckout({ order, customerName, customerPhone, customerEmail });
  },

  // Post signature credentials to server for validation
  async verifyPayment(paymentId, orderId, signature) {
    return verifyPayment(paymentId, orderId, signature);
  },

  // Record payment locally and update partner earnings
  async recordPayment(paymentDetails) {
    return recordPayment(paymentDetails);
  },

  // Complete convenience flow
  async processPayment(flowDetails) {
    return processPayment(flowDetails);
  }
};

export default paymentService;
