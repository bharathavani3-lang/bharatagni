// ─────────────────────────────────────────────
//  BharatAgni – Region Restriction (Andhra Pradesh)
//  & Offline Mode / Cache / Sync Queue Service
// ─────────────────────────────────────────────

import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';

const CACHE_PREFIX = '@ba_offline_';
const QUEUE_KEY = '@ba_offline_queue';
const LAST_REGION_KEY = '@ba_last_region';

// Simplified ray-casting polygon tracing Andhra Pradesh (used offline when reverse geocoding is unreachable).
// Online reverse-geocoding `address.state` always takes priority for exact border accuracy.
const AP_POLYGON = [
  [19.16, 84.78], // NE coast near Ichchapuram (AP/Odisha border)
  [18.88, 84.42],
  [18.70, 83.85],
  [18.35, 83.25],
  [18.12, 82.65],
  [17.78, 81.95],
  [17.55, 81.25],
  [17.30, 80.95],
  [17.05, 80.45],
  [16.82, 80.02],
  [16.65, 79.42],
  [16.12, 78.80],
  [15.96, 78.00], // Near Kurnool north border
  [15.68, 77.28], // NW border near Adoni
  [14.95, 76.82],
  [14.12, 76.95],
  [13.68, 77.45],
  [13.02, 78.40], // Kuppam/Chittoor SW
  [13.12, 79.12],
  [13.42, 79.72],
  [13.52, 80.22], // SE border near Pulicat/Tada (north of Chennai)
  [14.45, 80.22],
  [15.55, 80.25],
  [16.25, 81.35],
  [16.95, 82.45],
  [17.70, 83.42],
  [18.45, 84.22],
];

function pointInPolygon(lat, lng, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const yi = polygon[i][0];
    const xi = polygon[i][1];
    const yj = polygon[j][0];
    const xj = polygon[j][1];
    const intersect =
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function isAndhraPradeshText(text) {
  const s = String(text || '').toLowerCase();
  return s.includes('andhra pradesh') || s.includes('andhrapradesh');
}

export function isCoordsInAndhraPradesh(lat, lng) {
  if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) return false;
  return pointInPolygon(Number(lat), Number(lng), AP_POLYGON);
}

/**
 * Determine whether the user is currently in Andhra Pradesh.
 * Online: uses OpenStreetMap Nominatim `address.state`.
 * Offline: falls back to the offline AP polygon check.
 */
/**
 * Determine whether the user is currently in Andhra Pradesh.
 * Online: uses OpenStreetMap Nominatim `address.state`.
 * Offline: falls back to the offline AP polygon check.
 */
export async function checkRegionRestriction(lat, lng) {
  let stateName = '';
  let restricted = false;
  let source = 'offline-polygon';

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=8`,
      {
        headers: { 'User-Agent': 'BharatAgniApp/1.0' },
        signal: controller.signal,
      }
    );
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      stateName = data?.address?.state || data?.display_name || '';
      restricted = isAndhraPradeshText(stateName);
      source = 'online-geocode';
    } else {
      restricted = isCoordsInAndhraPradesh(lat, lng);
    }
  } catch {
    restricted = isCoordsInAndhraPradesh(lat, lng);
  }

  const result = {
    restricted,
    stateName: restricted ? 'Andhra Pradesh' : stateName,
    source,
    checkedAt: Date.now(),
  };

  try {
    await AsyncStorage.setItem(LAST_REGION_KEY, JSON.stringify(result));
  } catch {}

  return result;
}

export async function getLastCachedRegion() {
  try {
    const raw = await AsyncStorage.getItem(LAST_REGION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Lightweight network availability check (works without extra native dependencies).
 */
export async function checkIsOnline() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch('https://sstkhglvwhcioryyyxnx.supabase.co/auth/v1/health', {
      method: 'GET',
      headers: { apikey: 'sb_publishable_fFRKDi9cTLaTscbrmZbWcA_piTx0HAd' },
      signal: controller.signal,
    });
    clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
}

export async function saveOfflineCache(key, data) {
  try {
    await AsyncStorage.setItem(
      CACHE_PREFIX + key,
      JSON.stringify({ data, savedAt: Date.now() })
    );
  } catch {}
}

export async function loadOfflineCache(key) {
  try {
    const raw = await AsyncStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function queueOfflineServiceRequest(payload) {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const entry = {
      ...payload,
      _offlineId: `off_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      _queuedAt: new Date().toISOString(),
    };
    list.push(entry);
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(list));
    return entry;
  } catch {
    return null;
  }
}

export async function getOfflineQueueCount() {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.length : 0;
  } catch {
    return 0;
  }
}

export async function removeQueuedOfflineRequest(offlineId) {
  if (!offlineId) return;
  try {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) return;
    const filtered = list.filter((item) => item._offlineId !== offlineId);
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(filtered));
  } catch {}
}

export async function flushOfflineQueue(realUserId = null) {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list) || list.length === 0) return 0;

    const remaining = [];
    let synced = 0;

    for (const item of list) {
      const { _offlineId, _queuedAt, ...dbPayload } = item;
      if (String(dbPayload.customer_id || '').startsWith('offline_')) {
        if (realUserId && !String(realUserId).startsWith('offline_')) {
          dbPayload.customer_id = realUserId;
        } else {
          // Keep queued until user signs in online so RLS permits insert
          remaining.push(item);
          continue;
        }
      }
      try {
        const { error } = await supabase.from('services').insert(dbPayload);
        if (error) remaining.push(item);
        else synced++;
      } catch {
        remaining.push(item);
      }
    }

    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
    return synced;
  } catch {
    return 0;
  }
}
