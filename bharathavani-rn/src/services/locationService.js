// ─────────────────────────────────────────────
//  BharatAgni – LocationService (Live GPS, SOS broadcast, geohash partner search)
// ─────────────────────────────────────────────

import Geolocation from '@react-native-community/geolocation';
import { PermissionsAndroid, Platform } from 'react-native';
import { supabase } from './supabase';
import * as geofire from 'geofire-common';

export const locationService = {
  // Request fine location access permissions
  async requestLocationPermission() {
    if (Platform.OS === 'android') {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        {
          title: 'BharatAgni Location Access',
          message: 'BharatAgni needs your location to dispatch emergency rescue and find nearby mechanics.',
          buttonPositive: 'Allow GPS Access',
        }
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    }
    return true;
  },

  // Retrieve current physical GPS position
  async getCurrentLocation() {
    return new Promise((resolve, reject) => {
      Geolocation.getCurrentPosition(
        pos => resolve(pos.coords),
        err => reject(err),
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
      );
    });
  },

  // Start watching location updates in real-time
  startWatching(uid, role, onUpdate) {
    return Geolocation.watchPosition(
      pos => {
        const { latitude, longitude } = pos.coords;
        onUpdate?.({ latitude, longitude });
        
        // If partner, update live tracking coordinates in Supabase Realtime Database
        if (role === 'partner' && uid) {
          this.updatePartnerLiveLocation(uid, latitude, longitude).catch(err => {
            console.warn('[LocationService] Update partner location failed:', err);
          });
        }
      },
      err => console.warn('[LocationService GPS Error]', err),
      { enableHighAccuracy: true, distanceFilter: 8, interval: 4000 }
    );
  },

  // Stop watching coordinates
  stopWatching(watchId) {
    if (watchId !== undefined && watchId !== null) {
      Geolocation.clearWatch(watchId);
    }
  },

  // Update live partner coordinates in postgres table
  async updatePartnerLiveLocation(uid, lat, lng, type = null) {
    const hash = geofire.geohashForLocation([lat, lng]);
    const payload = {
      id: uid,
      latitude: lat,
      longitude: lng,
      geohash: hash,
      updated_at: new Date().toISOString(),
    };
    if (type) {
      payload.type = type;
    }
    const { error } = await supabase
      .from('partner_locations')
      .upsert(payload);
    if (error) throw error;
  },

  // Trigger emergency SOS broadcast to contacts and nearby rescue teams
  async triggerSOS(uid, userProfile) {
    try {
      const coords = await this.getCurrentLocation();
      const address = 'SOS Broadcast Triggered';
      
      const { error } = await supabase
        .from('emergency_broadcasts')
        .insert({
          user_id: uid,
          latitude: coords.latitude,
          longitude: coords.longitude,
          status: 'active',
          profile: userProfile,
          created_at: new Date().toISOString()
        });
      if (error) throw error;
      console.log('[LocationService] SOS broadcast activated!', { lat: coords.latitude, lng: coords.longitude });
      return { latitude: coords.latitude, longitude: coords.longitude, address };
    } catch (e) {
      console.warn('[LocationService] SOS trigger failed:', e);
      throw e;
    }
  },

  // Cancel active SOS broadcast
  async cancelSOS(uid) {
    const { error } = await supabase
      .from('emergency_broadcasts')
      .update({ status: 'resolved', resolved_at: new Date().toISOString() })
      .eq('user_id', uid)
      .eq('status', 'active');
    if (error) throw error;
    console.log('[LocationService] SOS broadcast cancelled.');
    return true;
  },

  // Find nearby active partners within radius using geohash queries
  async findNearbyPartners(lat, lng, radiusInMeters = 15000, partnerType = 'garage') {
    const center = [lat, lng];
    const bounds = geofire.geohashQueryBounds(center, radiusInMeters);
    const promises = [];
    
    for (const b of bounds) {
      const q = supabase
        .from('partner_locations')
        .select('*')
        .gte('geohash', b[0])
        .lte('geohash', b[1]);
      promises.push(q);
    }
    
    const snapshots = await Promise.all(promises);
    const partners = [];
    
    for (const snap of snapshots) {
      if (snap.data) {
        for (const loc of snap.data) {
          const distInKm = geofire.distanceBetween([loc.latitude, loc.longitude], center);
          const distInM = distInKm * 1000;
          if (distInM <= radiusInMeters) {
            partners.push({
              uid: loc.id,
              latitude: loc.latitude,
              longitude: loc.longitude,
              distance: distInKm,
              type: loc.type || partnerType
            });
          }
        }
      }
    }
    
    return partners.sort((a, b) => a.distance - b.distance);
  }
};

export default locationService;
