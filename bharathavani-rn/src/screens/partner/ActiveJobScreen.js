// ─────────────────────────────────────────────
//  BharatAgni – Active Job Screen (Partner)
// ─────────────────────────────────────────────

import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking, ActivityIndicator, Alert } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Shadows } from '../../theme';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../services/supabase';
import { getCurrentLocation, updatePartnerLiveLocation } from '../../services/location';

export default function ActiveJobScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { job } = route?.params || {};
  
  const [partnerLoc, setPartnerLoc] = useState(null);
  const [customerLoc, setCustomerLoc] = useState(null);
  const [status, setStatus] = useState(job?.status || 'accepted');
  const [loading, setLoading] = useState(Boolean(job));
  
  const mapRef = useRef(null);

  useEffect(() => {
    if (!job?.id) return;
    initLocations();
    
    // Subscribe to status update changes
    const jobSub = supabase
      .channel(`partner-job-${job.id}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'services',
        filter: `id=eq.${job.id}`,
      }, (payload) => {
        setStatus(payload.new.status);
        if (payload.new.status === 'completed') {
          Alert.alert('Job Completed', 'This active responder mission is now completed!');
          navigation.goBack();
        }
      })
      .subscribe();

    const interval = setInterval(async () => {
      try {
        const c = await getCurrentLocation();
        await updatePartnerLiveLocation(user.uid, c.latitude, c.longitude, user.partner_type || user.partnerType);
        setPartnerLoc(c);
      } catch (e) {}
    }, 6000);

    return () => {
      supabase.removeChannel(jobSub);
      clearInterval(interval);
    };
  }, [job?.id]);

  async function initLocations() {
    if (!job) {
      setLoading(false);
      return;
    }
    try {
      const c = await getCurrentLocation();
      if (job.latitude && job.longitude) {
        setCustomerLoc({ latitude: Number(job.latitude), longitude: Number(job.longitude) });
      }
      setPartnerLoc(c);
    } catch (e) {
      console.warn('Location init error:', e);
    } finally {
      setLoading(false);
    }
  }

  const handleCall = () => {
    if (job?.customer_phone) Linking.openURL(`tel:${job.customer_phone}`);
  };

  if (!job) return (
    <View style={styles.loader}>
      <Text style={{ fontSize: 40, marginBottom: 12 }}>📭</Text>
      <Text style={[styles.loaderText, { fontSize: 16, color: Colors.dark }]}>No Active Job Assigned</Text>
      <Text style={[styles.loaderText, { fontWeight: '400', textAlign: 'center', paddingHorizontal: 32 }]}>
        Accept a real customer service request from your Partner Dashboard to start live tracking here.
      </Text>
    </View>
  );

  if (loading) return (
    <View style={styles.loader}>
      <ActivityIndicator size="large" color={Colors.green} />
      <Text style={styles.loaderText}>Linking active responder GPS satellite...</Text>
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
          <Marker coordinate={customerLoc} title="Citizen Location">
            <View style={styles.markerCircle}><Text>🏠</Text></View>
          </Marker>
        )}
        {partnerLoc && (
          <Marker coordinate={partnerLoc} title="My Location (Responder)">
            <View style={[styles.markerCircle, { borderColor: Colors.green }]}><Text>🚑</Text></View>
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
            <Text style={[styles.panelStatus, { color: Colors.green }]}>STATUS: {status.toUpperCase()}</Text>
          </View>
          <TouchableOpacity style={styles.callBtn} onPress={handleCall}>
            <Text style={styles.callBtnText}>📞 CALL</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Citizen Name:</Text>
          <Text style={styles.infoValue}>{job.customer_name}</Text>
        </View>

        <View style={styles.divider} />

        <Text style={styles.etaText}>
          Navigating to citizen coordinates. Keep high visibility indicators flashing.
        </Text>

        <TouchableOpacity 
          style={[styles.actionBtn, { backgroundColor: Colors.green }]} 
          onPress={() => Linking.openURL(`google.navigation:q=${job.latitude},${job.longitude}`)}
        >
          <Text style={styles.actionBtnText}>OPEN RADAR NAVIGATION</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.white },
  map: { flex: 1 },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.offWhite },
  loaderText: { marginTop: 12, fontFamily: Typography.bodyBold, color: Colors.muted },
  backBtn: { position: 'absolute', left: 20, width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.white, alignItems: 'center', justifyContent: 'center', ...Shadows.card },
  backBtnText: { fontSize: 20, fontWeight: '800', color: Colors.dark },
  panel: { backgroundColor: Colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, ...Shadows.card },
  panelHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  panelTitle: { fontFamily: Typography.displayBold, fontSize: 18, fontWeight: '900', color: Colors.dark },
  panelStatus: { fontFamily: Typography.bodyBold, fontSize: 11, marginTop: 2 },
  callBtn: { backgroundColor: '#E8F5E9', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  callBtnText: { fontFamily: Typography.bodyBold, fontSize: 12, color: Colors.green },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  infoLabel: { fontFamily: Typography.body, fontSize: 13, color: Colors.muted },
  infoValue: { fontFamily: Typography.bodyBold, fontSize: 13, color: Colors.dark },
  divider: { height: 1, backgroundColor: '#EEE', marginVertical: 12 },
  etaText: { fontFamily: Typography.body, fontSize: 13, color: Colors.muted, textAlign: 'center', marginBottom: 16 },
  actionBtn: { padding: 16, borderRadius: 12, alignItems: 'center' },
  actionBtnText: { fontFamily: Typography.bodyBold, fontSize: 14, color: Colors.white, fontWeight: '800' },
  markerCircle: { width: 34, height: 34, borderRadius: 17, backgroundColor: Colors.white, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: Colors.saffron, ...Shadows.card },
});
