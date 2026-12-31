// ─────────────────────────────────────────────
//  BharatAgni – Location & Real Reverse Geocoding Service
// ─────────────────────────────────────────────

import Geolocation from '@react-native-community/geolocation';
import { supabase } from './supabase';
import { requestLocationPermission } from './permissions';
import { fetchRegisteredPartners } from './partners';
import * as geofire from 'geofire-common';

export { requestLocationPermission };

// ── Get Current Location ──────────────────────

export function getCurrentLocation() {
  return new Promise((resolve, reject) => {
    Geolocation.getCurrentPosition(
      pos => resolve(pos.coords),
      err => reject(err),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
    );
  });
}

// ── Watch Location ────────────────────────────

let _watchId = null;

export function startWatching(uid, role, onUpdate) {
  stopWatching();
  _watchId = Geolocation.watchPosition(
    pos => {
      const { latitude, longitude } = pos.coords;
      onUpdate?.({ latitude, longitude });
      if (role === 'partner' && uid) {
        updatePartnerLiveLocation(uid, latitude, longitude);
      }
    },
    err => console.warn('[GPS]', err),
    { enableHighAccuracy: true, distanceFilter: 15, interval: 4000 }
  );
}

export function stopWatching() {
  if (_watchId !== null) {
    Geolocation.clearWatch(_watchId);
    _watchId = null;
  }
}

// ── Nearby Registered Partners (Real Supabase Data) ──

export async function findNearbyPartners(lat, lng, radiusKm = 25, partnerType = null) {
  const types = partnerType ? [partnerType] : [];
  const partners = await fetchRegisteredPartners(types);
  return partners
    .map(p => {
      if (p.latitude != null && p.longitude != null && lat != null && lng != null) {
        const dist = geofire.distanceBetween([p.latitude, p.longitude], [lat, lng]);
        return { ...p, distanceKm: dist };
      }
      return { ...p, distanceKm: null };
    })
    .filter(p => p.distanceKm === null || p.distanceKm <= radiusKm)
    .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
}

// ── Partner Live Location ────────────────────

export async function updatePartnerLiveLocation(uid, lat, lng, isOnline = true) {
  try {
    const geohash = geofire.geohashForLocation([lat, lng]);
    const { error } = await supabase
      .from('partner_locations')
      .upsert({
        id: uid,
        latitude: lat,
        longitude: lng,
        geohash,
        is_online: isOnline,
        updated_at: new Date().toISOString(),
      });
    if (error) throw error;
  } catch (e) {
    console.warn('[LiveLoc] Update failed:', e);
  }
}

export function subscribeToPartnerLocation(partnerId, callback) {
  return supabase
    .channel(`partner-loc-${partnerId}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'partner_locations',
      filter: `id=eq.${partnerId}`,
    }, (payload) => callback(payload.new))
    .subscribe();
}

export function etaMinutes(distKm, speedKmh = 40) {
  return Math.max(1, Math.ceil((distKm / speedKmh) * 60));
}

export function formatDist(km) {
  if (km == null) return 'Nearby';
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}

// ── Real Reverse Geocoding (OpenStreetMap Nominatim) ──

export async function reverseGeocode(latitude, longitude) {
  const latVal = parseFloat(latitude);
  const lngVal = parseFloat(longitude);
  if (Number.isNaN(latVal) || Number.isNaN(lngVal)) {
    throw new Error('Invalid coordinates');
  }
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latVal}&lon=${lngVal}&zoom=16&addressdetails=1`,
      { headers: { 'User-Agent': 'BharatAgniApp/1.0' } }
    );
    if (res.ok) {
      const json = await res.json();
      if (json?.display_name) return json.display_name;
    }
  } catch (e) {
    console.warn('[Geocode] Nominatim lookup failed:', e);
  }
  return `Lat ${latVal.toFixed(5)}, Lng ${lngVal.toFixed(5)}`;
}
