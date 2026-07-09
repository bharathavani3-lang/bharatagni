// ─────────────────────────────────────────────
//  BharatAgni – Location & SOS Service
// ─────────────────────────────────────────────

import Geolocation from '@react-native-community/geolocation';
import { PermissionsAndroid, Platform } from 'react-native';
import { supabase } from './supabase';
import * as geofire from 'geofire-common';

// ── Permission ────────────────────────────────

export async function requestLocationPermission() {
  if (Platform.OS === 'android') {
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      {
        title: 'BharatAgni Location Access',
        message: 'BharatAgni needs your location for emergency services and finding nearby partners.',
        buttonPositive: 'Allow',
      }
    );
    return granted === PermissionsAndroid.RESULTS.GRANTED;
  }
  return true; // iOS handled via Info.plist
}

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
  _watchId = Geolocation.watchPosition(
    pos => {
      const { latitude, longitude } = pos.coords;
      // Local logic only
      console.log('[GPS Update]', { latitude, longitude });
      onUpdate?.({ latitude, longitude });
    },
    err => console.warn('[GPS]', err),
    { enableHighAccuracy: true, distanceFilter: 10, interval: 3000 }
  );
}

export function stopWatching() {
  if (_watchId !== null) {
    Geolocation.clearWatch(_watchId);
    _watchId = null;
  }
}

// ── Nearby Partners ───────────────────────────

export async function findNearbyPartners(lat, lng, radiusKm = 15, partnerType) {
  // Local partners are now handled by localBackend.getNearbyPartners
  return []; 
}

// ── SOS ───────────────────────────────────────

export async function triggerSOS(uid, userProfile, coords) {
  // Local SOS handled by localBackend.triggerSOS
  console.log('[SOS Triggered Locally]', { uid, coords });
}

export async function cancelSOS(uid) {
  console.log('[SOS Cancelled Locally]', uid);
}

// ── Partner Live Location ────────────────────

export async function updatePartnerLiveLocation(uid, lat, lng, type = null) {
  try {
    const payload = {
      id: uid,
      latitude: lat,
      longitude: lng,
      updated_at: new Date().toISOString(),
    };
    if (type) {
      payload.type = type;
    }
    const { error } = await supabase
      .from('partner_locations')
      .upsert(payload);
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
  return Math.ceil((distKm / speedKmh) * 60);
}


export function formatDist(km) {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}

// ── Reverse Geocoding ─────────────────────────
export async function reverseGeocode(latitude, longitude) {
  // Return a realistic mock Indian location based on coordinates
  const latVal = parseFloat(latitude) || 17.2514;
  const lngVal = parseFloat(longitude) || 78.4325;
  
  if (latVal > 17.2 && latVal < 17.3 && lngVal > 78.3 && lngVal < 78.5) {
    return `NH-44 Bypass Exit 4, Shamshabad Rural, Hyderabad, Telangana 501218, India`;
  }
  
  // Dynamic mock address based on lat/lng range for general India locations
  return `National Highway Sector, Lat: ${latVal.toFixed(4)}, Lng: ${lngVal.toFixed(4)}, India`;
}

