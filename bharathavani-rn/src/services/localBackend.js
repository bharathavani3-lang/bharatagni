// ─────────────────────────────────────────────
//  BharatAgni – Internal Logic (Local Backend)
// ─────────────────────────────────────────────

import { localDB } from './localDb';

/**
 * Mock data for local partner discovery
 */
const MOCK_PARTNERS = [
  { id: 'p1', name: 'NH8 Rapid Repair', meta: 'Emergency Mechanic • 2.4km away', rating: 4.8, eta: 12, cost: 450, avatarColor: '#FFE0B2', avatarIcon: '🔧' },
  { id: 'p2', name: 'Highway Sahayata', meta: 'Medical Response • 5.1km away', rating: 4.9, eta: 8, cost: 0, avatarColor: '#FFCDD2', avatarIcon: require('../assets/hospital_icon.png') },
  { id: 'p3', name: 'SafeStay Transit', meta: 'Verified Rest Stop • 1.2km away', rating: 4.6, eta: 5, cost: 1200, avatarColor: '#C8E6C9', avatarIcon: require('../assets/hotel_icon.png') },
  { id: 'p4', name: 'FuelGo Express', meta: 'Fuel Delivery • 3.8km away', rating: 4.5, eta: 15, cost: 200, avatarColor: '#B3E5FC', avatarIcon: '⛽' },
];

export const localBackend = {
  /**
   * Search for nearby service providers
   */
  async getNearbyPartners(serviceType = 'general') {
    // Simulate network delay
    await new Promise(r => setTimeout(r, 800));
    return MOCK_PARTNERS;
  },

  /**
   * Create a booking locally
   */
  async createBooking(partner, user) {
    const booking = {
      partnerId: partner.id,
      partnerName: partner.name,
      userName: user.name,
      userEmail: user.email,
      status: 'confirmed',
      otp: Math.floor(1000 + Math.random() * 9000).toString(),
    };
    const saved = await localDB.addBooking(booking);
    
    // Add a mock notification
    await localDB.addNotification(
      'Booking Confirmed', 
      `Your service with ${partner.name} is confirmed. OTP: ${booking.otp}`
    );
    
    return saved;
  },

  /**
   * Handle SOS locally
   */
  async triggerSOS(location, user) {
    console.log('SOS Triggered Locally:', { location, user });
    await localDB.addNotification(
      '🚨 SOS ALERT', 
      'Emergency services have been notified of your location. Stay calm, help is on the way.'
    );
    return { success: true, trackingId: 'SOS-' + Date.now() };
  }
};
