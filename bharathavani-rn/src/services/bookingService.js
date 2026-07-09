// ─────────────────────────────────────────────
//  BharatAgni – BookingService (Service Requests & Real-time status updates)
// ─────────────────────────────────────────────

import { supabase } from './supabase';
import {
  createBooking,
  acceptBooking,
  markOnTheWay,
  markInProgress,
  completeBooking,
  rejectBooking,
  cancelBooking,
  listenToBooking,
  listenToPartnerRequests,
  getCustomerHistory,
  getPartnerHistory,
  rateBooking,
  ServiceType,
  BookingStatus
} from './booking';

export const bookingService = {
  ServiceType,
  BookingStatus,

  // Create a new booking request
  async createBooking(payload) {
    return createBooking(payload);
  },

  // Partner accepts a booking
  async acceptBooking(id, partnerId) {
    return acceptBooking(id, partnerId);
  },

  // Partner starts driving to customer location
  async markOnTheWay(id) {
    return markOnTheWay(id);
  },

  // Partner begins service work on customer vehicle
  async markInProgress(id) {
    return markInProgress(id);
  },

  // Complete booking with final service cost
  async completeBooking(id, finalCost, notes) {
    return completeBooking(id, finalCost, notes);
  },

  // Reject booking
  async rejectBooking(id, partnerId, reason) {
    return rejectBooking(id, partnerId, reason);
  },

  // Cancel booking
  async cancelBooking(id) {
    return cancelBooking(id);
  },

  // Listen for real-time status updates of a specific booking
  listenToBooking(id, callback) {
    return listenToBooking(id, callback);
  },

  // Listen for incoming booking offers for a partner
  listenToPartnerRequests(partnerId, callback) {
    return listenToPartnerRequests(partnerId, callback);
  },

  // Fetch full operation logs
  async getCustomerHistory(customerId, limit) {
    return getCustomerHistory(customerId, limit);
  },

  async getPartnerHistory(partnerId, limit) {
    return getPartnerHistory(partnerId, limit);
  },

  // Add rating and review comments
  async rateBooking(id, partnerId, rating, review) {
    return rateBooking(id, partnerId, rating, review);
  }
};

export default bookingService;
