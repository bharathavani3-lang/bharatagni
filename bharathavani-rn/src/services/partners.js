// ─────────────────────────────────────────────
//  BharatAgni – Real Registered Partners Service (Supabase)
//  Returns ONLY real partners who signed up & registered.
// ─────────────────────────────────────────────

import { supabase } from './supabase';
import { saveOfflineCache, loadOfflineCache } from './regionAndOffline';

/**
 * Fetch real registered partners from Supabase `users` table.
 * Automatically caches results and falls back to saved offline data when network is unavailable.
 * @param {string[]} partnerTypes Optional array of partner_type values to filter.
 */
export async function fetchRegisteredPartners(partnerTypes = []) {
  const allowed = (partnerTypes || []).map(t => String(t).toLowerCase());
  const cacheKey = `partners_${allowed.slice().sort().join('_') || 'all'}`;

  try {
    const { data, error } = await supabase
      .from('users')
      .select('id, phone, current_role, id_verification, profile, rating, total_ratings, created_at')
      .eq('current_role', 'partner');

    if (error) throw error;

    const partners = (data || [])
      .map(row => {
        const profile = row.profile && typeof row.profile === 'object' ? row.profile : {};
        const type = String(profile.partner_type || profile.partnerType || '').toLowerCase();
        return {
          uid: row.id,
          id: row.id,
          name: profile.businessName || profile.ownerName || profile.name || 'Registered Partner',
          ownerName: profile.ownerName || profile.name || '',
          partnerType: type,
          phone: profile.mobileNumber || row.phone || '',
          address: profile.fullAddress || '',
          pinCode: profile.pinCode || '',
          meta: profile.fullAddress
            ? `${type ? type.replace(/_/g, ' ').toUpperCase() + ' · ' : ''}${profile.fullAddress}`
            : (type ? type.replace(/_/g, ' ').toUpperCase() : 'Registered Partner'),
          rating: typeof row.rating === 'number' ? row.rating : null,
          totalRatings: row.total_ratings || 0,
          baseRate: Number(profile.baseRate || profile.price || 0),
          price: Number(profile.price || profile.baseRate || 0),
          verificationStatus: row.id_verification?.status || 'Pending',
          isRegistered: Boolean(profile.isRegistered || profile.businessName),
          locationPhoto: profile.locationPhoto || null,
          latitude: profile.latitude || null,
          longitude: profile.longitude || null,
          createdAt: row.created_at,
        };
      })
      .filter(p => p.isRegistered)
      .filter(p => (allowed.length === 0 ? true : allowed.includes(p.partnerType)));

    await saveOfflineCache(cacheKey, partners);
    return partners;
  } catch (err) {
    const cached = await loadOfflineCache(cacheKey);
    if (cached && Array.isArray(cached.data)) {
      return cached.data;
    }
    throw err;
  }
}

/**
 * Count real online partners currently active in `partner_locations`.
 */
export async function fetchOnlinePartnerCount() {
  try {
    const { count, error } = await supabase
      .from('partner_locations')
      .select('id', { count: 'exact', head: true })
      .eq('is_online', true);
    if (error) {
      const cached = await loadOfflineCache('online_count');
      return typeof cached?.data === 'number' ? cached.data : 0;
    }
    const val = count || 0;
    await saveOfflineCache('online_count', val);
    return val;
  } catch {
    const cached = await loadOfflineCache('online_count');
    return typeof cached?.data === 'number' ? cached.data : 0;
  }
}
