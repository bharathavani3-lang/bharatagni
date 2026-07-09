import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking, ActivityIndicator, Alert } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing, Shadows } from '../theme';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../services/supabase';
import { getCurrentLocation, subscribeToPartnerLocation, updatePartnerLiveLocation } from '../services/location';

export default function ActiveJobScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { job } = route.params;
  
  const [partnerLoc, setPartnerLoc] = useState(null);
  const [customerLoc, setCustomerLoc] = useState(null);
  const [status, setStatus] = useState(job.status || 'accepted');
  const [loading, setLoading] = useState(true);
  
  const mapRef = useRef(null);

  useEffect(() => {
    initLocations();
    
    // Subscribe to job status changes
    const jobSub = supabase
      .channel(`job-status-${job.id}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'services',
        filter: `id=eq.${job.id}`,
      }, (payload) => {
        setStatus(payload.new.status);
        if (payload.new.status === 'completed') {
          Alert.alert('Job Complete', 'The service has been marked as complete.');
          navigation.goBack();
        }
      })
      .subscribe();

    // If I am the customer, subscribe to partner location
    let locSub = null;
    if (user.role === 'customer' && job.partner_id) {
      locSub = subscribeToPartnerLocation(job.partner_id, (newLoc) => {
        setPartnerLoc({ latitude: newLoc.latitude, longitude: newLoc.longitude });
      });
    }

    // If I am the partner, start streaming my location
    let interval = null;
    if (user.role === 'partner') {
      interval = setInterval(async () => {
        const c = await getCurrentLocation();
        await updatePartnerLiveLocation(user.uid, c.latitude, c.longitude, user.partner_type || user.partnerType);
        setPartnerLoc(c);
      }, 5000);
    }

    return () => {
      supabase.removeChannel(jobSub);
      if (locSub) supabase.removeChannel(locSub);
      if (interval) clearInterval(interval);
    };
  }, []);

  async function initLocations() {
    try {
      const c = await getCurrentLocation();
      if (user.role === 'customer') {
        setCustomerLoc(c);
      } else {
        // Partner sees customer's fixed job location
        setCustomerLoc({ latitude: job.latitude, longitude: job.longitude });
        setPartnerLoc(c);
      }
    } catch (e) {
      console.warn('Location init failed', e);
    } finally {
      setLoading(false);
    }
  }

  const handleCall = () => {
    const phone = user.role === 'customer' ? job.partner_phone : job.customer_phone;
    if (phone) Linking.openURL(`tel:${phone}`);
  };

  if (loading) return (
    <View style={styles.loader}>
      <ActivityIndicator size="large" color={Colors.saffron} />
      <Text style={styles.loaderText}>Establishing GPS link...</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={{
          latitude: customerLoc?.latitude || 20.5937,
          longitude: customerLoc?.longitude || 78.9629,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
      >
        {customerLoc && (
          <Marker coordinate={customerLoc} title="Customer Location">
            <View style={styles.markerCircle}><Text>🏠</Text></View>
          </Marker>
        )}
        {partnerLoc && (
          <Marker coordinate={partnerLoc} title="Partner Location">
            <View style={[styles.markerCircle, { backgroundColor: Colors.green }]}><Text>🚑</Text></View>
          </Marker>
        )}
      </MapView>

      <TouchableOpacity style={[styles.backBtn, { top: insets.top + 10 }]} onPress={() => navigation.goBack()}>
        <Text style={styles.backBtnText}>←</Text>
      </TouchableOpacity>

      <View style={[styles.panel, { paddingBottom: insets.bottom + 20 }]}>
        <View style={styles.panelHeader}>
          <View>
            <Text style={styles.panelTitle}>{job.service_type?.toUpperCase()} DISPATCH</Text>
            <Text style={styles.panelStatus}>STATUS: {status.toUpperCase()}</Text>
          </View>
          <TouchableOpacity style={styles.callBtn} onPress={handleCall}>
            <Text style={styles.callBtnText}>📞 CALL</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Assigned Agent:</Text>
          <Text style={styles.infoValue}>{user.role === 'customer' ? (job.partner_name || 'Dispatching...') : job.customer_name}</Text>
        </View>

        <View style={styles.divider} />

        <Text style={styles.etaText}>
          {user.role === 'customer' 
            ? "Your responder is en-route. Please stay with your vehicle." 
            : "Navigating to customer coordinates. High priority dispatch."}
        </Text>

        {user.role === 'partner' && status === 'accepted' && (
          <TouchableOpacity 
            style={styles.actionBtn} 
            onPress={() => Linking.openURL(`google.navigation:q=${job.latitude},${job.longitude}`)}
          >
            <Text style={styles.actionBtnText}>OPEN NAVIGATION</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: Colors.white },
  map:          { flex: 1 },
  loader:       { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.offWhite },
  loaderText:   { marginTop: 12, fontFamily: Typography.bodyBold, color: Colors.muted },
  backBtn:      { position: 'absolute', left: 20, width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.white, alignItems: 'center', justifyContent: 'center', ...Shadows.card },
  backBtnText:  { fontSize: 20, fontWeight: '800', color: Colors.dark },
  panel:        { backgroundColor: Colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, ...Shadows.card },
  panelHeader:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  panelTitle:   { fontFamily: Typography.display, fontSize: 18, fontWeight: '900', color: Colors.dark },
  panelStatus:  { fontFamily: Typography.bodyBold, fontSize: 11, color: Colors.saffron, marginTop: 2 },
  callBtn:      { backgroundColor: '#E3F2FD', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  callBtnText:  { fontFamily: Typography.bodyBold, fontSize: 12, color: '#1976D2' },
  infoRow:      { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  infoLabel:    { fontFamily: Typography.body, fontSize: 13, color: Colors.muted },
  infoValue:    { fontFamily: Typography.bodyBold, fontSize: 13, color: Colors.dark },
  divider:      { height: 1, backgroundColor: '#EEE', marginVertical: 12 },
  etaText:      { fontFamily: Typography.body, fontSize: 13, color: Colors.muted, textAlign: 'center', marginBottom: 16 },
  actionBtn:    { backgroundColor: Colors.dark, padding: 16, borderRadius: 12, alignItems: 'center' },
  actionBtnText:{ fontFamily: Typography.bodyBold, fontSize: 14, color: Colors.white, fontWeight: '800' },
  markerCircle: { width: 34, height: 34, borderRadius: 17, backgroundColor: Colors.white, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: Colors.saffron, ...Shadows.card },
});
