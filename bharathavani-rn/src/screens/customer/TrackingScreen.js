// ─────────────────────────────────────────────
//  BharatAgni – Live Service Tracking Screen (Neo-brutalist UI)
// ─────────────────────────────────────────────

import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  StatusBar, Alert, Image, Dimensions, Linking
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing, Shadows, Radius } from '../../theme';
import { supabase } from '../../services/supabase';
import { useAuth } from '../../hooks/useAuth';

export default function TrackingScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [activeJob, setActiveJob] = useState(route?.params?.job || null);

  useEffect(() => {
    if (!user?.uid) return;
    let mounted = true;
    const loadActiveJob = async () => {
      try {
        const { data } = await supabase
          .from('services')
          .select('*')
          .eq('customer_id', user.uid)
          .in('status', ['requested', 'accepted', 'in_progress', 'en_route'])
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        if (mounted && data) setActiveJob(data);
      } catch (e) {}
    };
    loadActiveJob();

    const sub = supabase
      .channel(`customer-tracking-${user.uid}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'services',
        filter: `customer_id=eq.${user.uid}`,
      }, () => loadActiveJob())
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(sub);
    };
  }, [user?.uid]);

  // Generate repeating dots for background
  const renderDotGrid = () => {
    const dots = [];
    const screenWidth = Dimensions.get('window').width;
    const screenHeight = Dimensions.get('window').height;
    const rows = Math.floor(screenHeight / 25);
    const cols = Math.floor(screenWidth / 25);
    
    for (let i = 0; i < rows * cols; i++) {
      dots.push(<View key={i} style={styles.dot} />);
    }
    return (
      <View style={styles.dotGridContainer}>
        {dots}
      </View>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

      {/* Repeating Dot Grid Map Background */}
      {renderDotGrid()}

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.avatarWrapper}>
          <Image 
            source={require('../../assets/logo.jpg')} 
            style={styles.avatar} 
          />
        </View>
        <Text style={styles.logoText}>BHARATAGNI</Text>
        <TouchableOpacity style={styles.bellWrapper} onPress={() => Alert.alert('Alerts', 'No new alerts.')}>
          <Text style={{ fontSize: 20 }}>🔔</Text>
        </TouchableOpacity>
      </View>

      {/* Floating Map Controls on Right */}
      <View style={styles.floatingControls}>
        <TouchableOpacity 
          style={styles.controlBtn} 
          onPress={() => Alert.alert('Target Recenter', 'Recentering GPS tracking view on responder coordinates.')}
        >
          <Text style={styles.controlIcon}>⌖</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.controlBtn} 
          onPress={() => Alert.alert('Zoom In', 'Zoom level increased.')}
        >
          <Text style={styles.controlIcon}>+</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.controlBtn} 
          onPress={() => Alert.alert('Zoom Out', 'Zoom level decreased.')}
        >
          <Text style={styles.controlIcon}>−</Text>
        </TouchableOpacity>
      </View>

      {/* Mock Tracker Marker on Map */}
      <View style={styles.mockMarkerContainer}>
        <View style={styles.markerTooltip}>
          <Text style={styles.markerTooltipText}>YOUR LOCATION</Text>
        </View>
        <View style={styles.markerPin}>
          <View style={styles.markerPinCore} />
          <View style={styles.markerPinRing} />
        </View>
      </View>

      {/* Bottom Floating Details Card */}
      <View style={[styles.card, styles.floatingCard]}>
        {activeJob ? (
          <>
            <View style={styles.arrivalRow}>
              <View style={styles.timeLeftContainer}>
                <Text style={styles.arrivalLabel}>JOB STATUS</Text>
                <Text style={styles.arrivalVal}>
                  {String(activeJob.status || 'requested').toUpperCase()}
                </Text>
              </View>

              <View style={styles.liveStatusBadge}>
                <View style={styles.liveStatusHeader}>
                  <Text style={styles.redDot}>●</Text>
                  <Text style={styles.liveText}>LIVE</Text>
                </View>
                <Text style={styles.liveRouteText}>
                  {String(activeJob.service_type || 'Service Request').replace(/_/g, ' ').toUpperCase()}
                </Text>
              </View>
            </View>

            <View style={styles.driverBox}>
              <View style={styles.driverPhotoContainer}>
                <Image source={require('../../assets/logo.jpg')} style={styles.driverPhoto} />
                <View style={styles.driverVerifiedBadge}>
                  <Text style={{ fontSize: 8, color: '#FFFFFF' }}>✓</Text>
                </View>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.driverName}>
                  {activeJob.partner_name || (activeJob.partner_id ? 'Assigned Partner' : 'Finding nearest partner…')}
                </Text>
                <Text style={styles.driverTitle}>
                  ID: {String(activeJob.id || '').slice(0, 8).toUpperCase()}
                </Text>
              </View>

              <View style={styles.driverActions}>
                {activeJob.partner_phone ? (
                  <TouchableOpacity
                    style={styles.actionCallBtn}
                    onPress={() => Linking.openURL(`tel:${activeJob.partner_phone}`)}
                  >
                    <Text style={{ fontSize: 16, color: '#FFFFFF' }}>📞</Text>
                  </TouchableOpacity>
                ) : null}
                {activeJob.latitude && activeJob.longitude ? (
                  <TouchableOpacity
                    style={styles.actionMsgBtn}
                    onPress={() => Linking.openURL(`https://maps.google.com/?q=${activeJob.latitude},${activeJob.longitude}`)}
                  >
                    <Text style={{ fontSize: 16, color: '#000000' }}>📍</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>

            <View style={styles.bottomMetaRow}>
              <View style={styles.metaCard}>
                <Text style={styles.metaLabel}>SERVICE TYPE</Text>
                <View style={styles.metaBadge}>
                  <Text style={styles.metaBadgeText}>
                    {String(activeJob.service_type || 'SERVICE').toUpperCase()}
                  </Text>
                </View>
              </View>

              <View style={styles.metaCard}>
                <Text style={styles.metaLabel}>COORDINATES</Text>
                <Text style={styles.metaValue}>
                  {activeJob.latitude && activeJob.longitude
                    ? `${Number(activeJob.latitude).toFixed(4)}, ${Number(activeJob.longitude).toFixed(4)}`
                    : 'Pending'}
                </Text>
              </View>
            </View>
          </>
        ) : (
          <View style={{ alignItems: 'center', paddingVertical: 14 }}>
            <Text style={{ fontSize: 32, marginBottom: 8 }}>📍</Text>
            <Text style={[styles.driverName, { textAlign: 'center' }]}>No Active Service Request</Text>
            <Text style={[styles.driverTitle, { textAlign: 'center', marginTop: 4, marginBottom: 14 }]}>
              Book a real registered partner from Services to track your request live.
            </Text>
            <TouchableOpacity
              style={{ backgroundColor: '#000000', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 }}
              onPress={() => navigation.navigate('Services')}
            >
              <Text style={{ color: '#FFC700', fontWeight: '900', fontSize: 12 }}>BROWSE SERVICES ➔</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFC700', // Mockup bright yellow base color
    position: 'relative',
  },
  dotGridContainer: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-around',
    padding: Spacing.sm,
    gap: 22,
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#000000',
    opacity: 0.16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1.5,
    borderBottomColor: '#000000',
    zIndex: 10,
  },
  avatarWrapper: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#000000',
    overflow: 'hidden',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  logoText: {
    fontFamily: Typography.displayBold,
    fontSize: Typography.sizes.lg,
    color: '#000000',
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  bellWrapper: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingControls: {
    position: 'absolute',
    right: Spacing.lg,
    top: 100,
    gap: 12,
    zIndex: 10,
  },
  controlBtn: {
    width: 48,
    height: 48,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.card,
  },
  controlIcon: {
    fontFamily: Typography.displayBold,
    fontSize: 20,
    color: '#000000',
    fontWeight: 'bold',
  },
  mockMarkerContainer: {
    position: 'absolute',
    top: '32%',
    left: '42%',
    alignItems: 'center',
    zIndex: 5,
  },
  markerTooltip: {
    backgroundColor: '#000000',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    marginBottom: 4,
  },
  markerTooltipText: {
    fontFamily: Typography.displayBold,
    fontSize: 9,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  markerPin: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerPinCore: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#000000',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  markerPinRing: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: '#000000',
    opacity: 0.35,
  },
  card: {
    backgroundColor: '#FFFBE0',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    ...Shadows.card,
  },
  floatingCard: {
    position: 'absolute',
    bottom: Spacing.lg,
    left: Spacing.lg,
    right: Spacing.lg,
    backgroundColor: '#FFFBE0',
    zIndex: 10,
  },
  arrivalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.md,
  },
  timeLeftContainer: {
    flex: 1,
  },
  arrivalLabel: {
    fontFamily: Typography.displayBold,
    fontSize: 10,
    color: '#000000',
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  arrivalVal: {
    fontFamily: Typography.displayBold,
    fontSize: 24,
    color: '#000000',
    fontWeight: '900',
    marginTop: 4,
  },
  liveStatusBadge: {
    backgroundColor: '#FFEFA6',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.sm,
    padding: 6,
    alignItems: 'flex-start',
    maxWidth: '52%',
  },
  liveStatusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  redDot: {
    fontSize: 11,
    color: '#B31B1B',
  },
  liveText: {
    fontFamily: Typography.displayBold,
    fontSize: 9,
    color: '#000000',
    fontWeight: '900',
  },
  liveRouteText: {
    fontFamily: Typography.body,
    fontSize: 9.5,
    color: '#333333',
    lineHeight: 12,
  },
  driverBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: '#EAEAEA',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  driverPhotoContainer: {
    position: 'relative',
    width: 44,
    height: 44,
    borderRadius: Radius.sm,
    borderWidth: 1.5,
    borderColor: '#000000',
    overflow: 'hidden',
  },
  driverPhoto: {
    width: '100%',
    height: '100%',
  },
  driverVerifiedBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: '#000000',
    width: 14,
    height: 14,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  driverName: {
    fontFamily: Typography.bodyBold,
    fontSize: 14,
    color: '#000000',
    fontWeight: 'bold',
  },
  driverTitle: {
    fontFamily: Typography.body,
    fontSize: 10.5,
    color: '#555555',
    marginTop: 1,
  },
  driverStars: {
    fontSize: 9.5,
    color: '#000000',
    marginTop: 3,
  },
  driverActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionCallBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#000000',
  },
  actionMsgBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#000000',
  },
  bottomMetaRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  metaCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  metaLabel: {
    fontFamily: Typography.displayBold,
    fontSize: 8.5,
    color: '#666666',
    fontWeight: 'bold',
    marginBottom: 4,
  },
  metaBadge: {
    backgroundColor: '#000000',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  metaBadgeText: {
    fontFamily: Typography.displayBold,
    fontSize: 9.5,
    color: '#FFFFFF',
    fontWeight: '900',
  },
  metaValue: {
    fontFamily: Typography.displayBold,
    fontSize: 12.5,
    color: '#000000',
    fontWeight: 'bold',
  },
});
