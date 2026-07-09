// ─────────────────────────────────────────────
//  Bharathavani – Booking Service (Supabase)
// ─────────────────────────────────────────────

import { supabase } from './supabase';

export const ServiceType = {
  GARAGE:        'garage',
  HOSPITAL:      'hospital',
  FOOD:          'food',
  ACCOMMODATION: 'accommodation',
  SOS:           'sos',
};

export const BookingStatus = {
  PENDING:      'pending',
  ACCEPTED:     'accepted',
  ON_THE_WAY:   'on_the_way',
  IN_PROGRESS:  'in_progress',
  COMPLETED:    'completed',
  CANCELLED:    'cancelled',
  REJECTED:     'rejected',
};

// ── Create Booking ────────────────────────────

export async function createBooking(payload) {
  const prefix = { garage:'BVG', hospital:'BVH', food:'BVF', accommodation:'BVA', sos:'BVS' };
  const bookingId = (prefix[payload.serviceType] || 'BVX')
    + '-' + Date.now().toString(36).toUpperCase().slice(-7);

  const booking = {
    ...payload,
    service_type: payload.serviceType || payload.service_type,
    booking_id: bookingId,
    status:      BookingStatus.PENDING,
    final_cost:  null,
    payment_status: 'pending',
    payment_id:  null,
    rating:      null,
    review:      null,
  };
  delete booking.serviceType;

  const { data, error } = await supabase.from('bookings').insert(booking).select().single();
  if (error) throw error;
  return data;
}

// ── Status Updates ────────────────────────────

export async function acceptBooking(id, _partnerId) {
  const { error } = await supabase.from('bookings').update({
    status: BookingStatus.ACCEPTED,
    updated_at: new Date().toISOString(),
  }).eq('id', id);
  if (error) throw error;
}

export async function markOnTheWay(id) {
  const { error } = await supabase.from('bookings').update({
    status: BookingStatus.ON_THE_WAY,
    updated_at: new Date().toISOString(),
  }).eq('id', id);
  if (error) throw error;
}

export async function markInProgress(id) {
  const { error } = await supabase.from('bookings').update({
    status: BookingStatus.IN_PROGRESS,
    updated_at: new Date().toISOString(),
  }).eq('id', id);
  if (error) throw error;
}

export async function completeBooking(id, finalCost, notes = '') {
  const { error } = await supabase.from('bookings').update({
    status:       BookingStatus.COMPLETED,
    final_cost:   finalCost,
    partner_notes: notes,
    completed_at: new Date().toISOString(),
    updated_at:   new Date().toISOString(),
  }).eq('id', id);
  if (error) throw error;
}

export async function rejectBooking(id, _partnerId, reason = '') {
  const { error } = await supabase.from('bookings').update({
    status: BookingStatus.REJECTED,
    rejection_reason: reason,
    updated_at: new Date().toISOString(),
  }).eq('id', id);
  if (error) throw error;
}

export async function cancelBooking(id) {
  const { error } = await supabase.from('bookings').update({
    status: BookingStatus.CANCELLED,
    updated_at: new Date().toISOString(),
  }).eq('id', id);
  if (error) throw error;
}

// ── Real-time Listeners ───────────────────────

export function listenToBooking(id, callback) {
  const channel = supabase
    .channel(`booking-${id}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'bookings',
      filter: `id=eq.${id}`,
    }, ({ new: row }) => callback(row))
    .subscribe();
  return () => supabase.removeChannel(channel);
}

export function listenToPartnerRequests(partnerId, callback) {
  const channel = supabase
    .channel(`partner-requests-${partnerId}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'bookings',
      filter: `partner_id=eq.${partnerId}`,
    }, async () => {
      // Re-fetch pending bookings on any change
      const { data } = await supabase
        .from('bookings')
        .select('*')
        .eq('partner_id', partnerId)
        .eq('status', BookingStatus.PENDING)
        .order('created_at', { ascending: false });
      callback(data || []);
    })
    .subscribe();
  return () => supabase.removeChannel(channel);
}

// ── History ───────────────────────────────────

export async function getCustomerHistory(customerId, limit = 25) {
  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data || [];
}

export async function getPartnerHistory(partnerId, limit = 25) {
  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .eq('partner_id', partnerId)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data || [];
}

// ── Rate ──────────────────────────────────────

export async function rateBooking(id, partnerId, rating, review) {
  const { error } = await supabase
    .from('bookings')
    .update({ rating, review })
    .eq('id', id);
  if (error) throw error;

  // Update partner's average rating
  const { data: bookings } = await supabase
    .from('bookings')
    .select('rating')
    .eq('partner_id', partnerId)
    .not('rating', 'is', null);

  if (bookings && bookings.length > 0) {
    const avg = bookings.reduce((sum, b) => sum + b.rating, 0) / bookings.length;
    await supabase.from('users').update({
      rating: avg,
      total_ratings: bookings.length,
    }).eq('id', partnerId);
  }
}
