import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://sstkhglvwhcioryyyxnx.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_fFRKDi9cTLaTscbrmZbWcA_piTx0HAd';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
});

/**
 * Fetch ONLY real registered partners from Supabase `users` table (with offline fallback cache).
 */
export async function fetchRegisteredPartners(partnerTypes = []) {
  const allowed = (partnerTypes || []).map((t) => String(t).toLowerCase());
  const cacheKey = `ba_offline_partners_${allowed.slice().sort().join('_') || 'all'}`;

  try {
    const { data, error } = await supabase
      .from('users')
      .select('id, phone, current_role, id_verification, profile, rating, total_ratings, created_at')
      .eq('current_role', 'partner');

    if (error) throw error;

    const list = (data || [])
      .map((row) => {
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
            : type
              ? type.replace(/_/g, ' ').toUpperCase()
              : 'Registered Partner',
          rating: typeof row.rating === 'number' ? row.rating : null,
          totalRatings: row.total_ratings || 0,
          baseRate: Number(profile.baseRate || profile.price || 0),
          price: Number(profile.price || profile.baseRate || 0),
          verificationStatus: row.id_verification?.status || 'Pending',
          isRegistered: Boolean(profile.isRegistered || profile.businessName),
          locationPhoto: profile.locationPhoto || null,
          latitude: profile.latitude ?? null,
          longitude: profile.longitude ?? null,
          createdAt: row.created_at,
        };
      })
      .filter((p) => p.isRegistered)
      .filter((p) => (allowed.length === 0 ? true : allowed.includes(p.partnerType)));

    try { localStorage.setItem(cacheKey, JSON.stringify(list)); } catch {}
    return list;
  } catch (err) {
    try {
      const raw = localStorage.getItem(cacheKey);
      if (raw) return JSON.parse(raw);
    } catch {}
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
      const cached = localStorage.getItem('ba_offline_online_count');
      return cached ? Number(cached) || 0 : 0;
    }
    const val = count || 0;
    try { localStorage.setItem('ba_offline_online_count', String(val)); } catch {}
    return val;
  } catch {
    try {
      const cached = localStorage.getItem('ba_offline_online_count');
      return cached ? Number(cached) || 0 : 0;
    } catch {
      return 0;
    }
  }
}

/**
 * Reverse geocode real GPS coordinates using OpenStreetMap Nominatim.
 */
export async function reverseGeocode(lat, lng) {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
      { headers: { Accept: 'application/json' } }
    );
    if (!res.ok) throw new Error('Geocoding failed');
    const data = await res.json();
    return data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  } catch {
    return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  }
}
