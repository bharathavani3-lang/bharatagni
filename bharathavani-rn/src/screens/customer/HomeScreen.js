// ─────────────────────────────────────────────
//  BharatAgni – Customer Home Screen (Professional Neo-brutalist UI)
// ─────────────────────────────────────────────

import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  StatusBar, RefreshControl, Linking, Alert, Image, Platform
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Typography, Spacing, Shadows, Radius } from '../../theme';
import { requestLocationPermission, getCurrentLocation, reverseGeocode, startWatching } from '../../services/location';
import { requestAllAppPermissions } from '../../services/permissions';
import { fetchOnlinePartnerCount } from '../../services/partners';
import { triggerSOS } from '../../services/emergency';
import {
  checkIsOnline,
  saveOfflineCache,
  loadOfflineCache,
  queueOfflineServiceRequest,
  getOfflineQueueCount,
  flushOfflineQueue,
} from '../../services/regionAndOffline';
import { useAuth } from '../../hooks/useAuth';

const ICONS_3D = {
  garage:   require('../../assets/garage_icon.png'),
  hospital: require('../../assets/hospital_icon.png'),
  food:     require('../../assets/restaurant_icon.png'),
  stay:     require('../../assets/hotel_icon.png'),
  fuel:     require('../../assets/fuel_icon.png'),
  pharmacy: require('../../assets/pharmacy_icon.png'),
  security: require('../../assets/security_icon.png'),
  helpline: require('../../assets/helpline_icon.png'),
};

const SERVICE_ROWS = [
  [
    { key: 'garage',   title: 'Garage & Tow',    desc: 'Repairs, tyres & towing',   icon: ICONS_3D.garage,   screen: 'Garage',   tint: '#FFEFA6' },
    { key: 'hospital', title: 'Mobile Hospital', desc: 'ICU trauma vans en-route',  icon: ICONS_3D.hospital, screen: 'Hospital', tint: '#FFF1F0', comingSoon: true },
  ],
  [
    { key: 'food',     title: 'Restaurants',     desc: 'Hygiene-vetted dhabas',     icon: ICONS_3D.food,     screen: 'Food',     tint: '#FFF5E0' },
    { key: 'stay',     title: 'Stay & Rest',     desc: 'CCTV-secure highway inns',  icon: ICONS_3D.stay,     screen: 'Stay',     tint: '#FFFBE0' },
  ],
  [
    { key: 'fuel',     title: 'Fuel & EV',       desc: '24/7 fuel & EV hubs',       icon: ICONS_3D.fuel,     serviceType: 'fuel',     tint: '#EEF7EE' },
    { key: 'pharmacy', title: 'Pharmacy',        desc: 'Medicines & first aid',     icon: ICONS_3D.pharmacy, serviceType: 'pharmacy', tint: '#EEF8F2' },
  ],
  [
    { key: 'security', title: 'Safety Shield',   desc: 'Verified safe corridors',   icon: ICONS_3D.security, serviceType: 'security', tint: '#FFF4E5' },
    { key: 'helpline', title: 'Helplines',       desc: '24/7 national directory',   icon: ICONS_3D.helpline, screen: 'Directory',    tint: '#FFEBEE' },
  ],
];

const BAR_HEIGHTS = [34, 52, 42, 64, 56, 70, 62, 76];

export default function HomeScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const [location, setLocation] = useState(null);
  const [address, setAddress] = useState('Detecting live GPS coordinates…');
  const [onlineCount, setOnlineCount] = useState(0);
  const [isOffline, setIsOffline] = useState(false);
  const [pendingSync, setPendingSync] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const syncNetworkAndData = async () => {
    const online = await checkIsOnline();
    setIsOffline(!online);
    if (online) {
      await flushOfflineQueue(user?.uid || null);
      const cnt = await fetchOnlinePartnerCount();
      setOnlineCount(cnt);
      await saveOfflineCache('online_count', cnt);
    } else {
      const cachedCnt = await loadOfflineCache('online_count');
      if (cachedCnt && typeof cachedCnt.data === 'number') setOnlineCount(cachedCnt.data);
    }
    const qCount = await getOfflineQueueCount();
    setPendingSync(qCount);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await requestAllAppPermissions();
      } catch (e) {
        console.warn('[Home] Permissions skipped:', e?.message);
      }
      if (!active) return;
      try {
        const cachedAddr = await loadOfflineCache('last_address');
        if (cachedAddr?.data && active) setAddress(cachedAddr.data);
        const cachedLoc = await loadOfflineCache('last_location');
        if (cachedLoc?.data && active) setLocation(cachedLoc.data);
      } catch {}
      try {
        await initLocation();
      } catch {}
      try {
        await syncNetworkAndData();
      } catch {}
    })();
    return () => { active = false; };
  }, []);

  async function initLocation() {
    const ok = await requestLocationPermission();
    if (!ok) return;
    try {
      const coords = await getCurrentLocation();
      setLocation(coords);
      await saveOfflineCache('last_location', coords);
      const addr = await reverseGeocode(coords.latitude, coords.longitude);
      setAddress(addr);
      await saveOfflineCache('last_address', addr);
      startWatching(user?.uid, 'customer', updated => setLocation(updated));
    } catch (e) {
      const cachedAddr = await loadOfflineCache('last_address');
      setAddress(cachedAddr?.data || 'GPS unavailable — tap to retry');
    }
  }

  const onRefresh = async () => {
    setRefreshing(true);
    await initLocation();
    await syncNetworkAndData();
    setRefreshing(false);
  };

  async function handleSOS() {
    if (!location) {
      Alert.alert(
        'Emergency Call',
        'GPS coordinates are still loading. Call 112 immediately for help?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Dial 112', onPress: () => Linking.openURL('tel:112') },
        ]
      );
      return;
    }

    setRefreshing(true);
    try {
      const online = await checkIsOnline();
      if (!online) {
        setIsOffline(true);
        await queueOfflineServiceRequest({
          customer_id: user?.uid || null,
          service_type: 'sos_emergency',
          status: 'requested',
          latitude: location.latitude,
          longitude: location.longitude,
          customer_profile: { name: user?.name || 'User', phone: user?.phone || '' },
          priority: 'critical',
        });
        setPendingSync(await getOfflineQueueCount());
        const smsBody = `EMERGENCY SOS via BharatAgni! GPS: https://maps.google.com/?q=${location.latitude},${location.longitude}`;
        Alert.alert(
          'Offline SOS Saved',
          'No internet detected. Your SOS is queued to auto-sync once online. Send emergency SMS or dial 112 now?',
          [
            { text: 'Dial 112', onPress: () => Linking.openURL('tel:112') },
            { text: 'Send SMS', onPress: () => Linking.openURL(`sms:112?body=${encodeURIComponent(smsBody)}`) },
            { text: 'Close', style: 'cancel' },
          ]
        );
        return;
      }

      const result = await triggerSOS(user.uid, {
        name: user.displayName || user.name || 'User',
        phone: user.phone || '',
      });
      if (result.success) {
        Alert.alert('🚨 SOS TRIGGERED', result.message, [
          { text: 'TRACK DISPATCH', onPress: () => navigation.navigate('EmergencyDashboard', { serviceId: result.serviceId }) },
        ]);
      } else {
        Alert.alert('Error', result.error || 'Failed to trigger SOS.');
      }
    } catch (e) {
      await queueOfflineServiceRequest({
        customer_id: user?.uid || null,
        service_type: 'sos_emergency',
        status: 'requested',
        latitude: location.latitude,
        longitude: location.longitude,
        customer_profile: { name: user?.name || 'User', phone: user?.phone || '' },
        priority: 'critical',
      });
      setPendingSync(await getOfflineQueueCount());
      Alert.alert('Saved Offline', 'Network issue detected. SOS queued and ready to sync automatically. You can also dial 112 now.', [
        { text: 'Dial 112', onPress: () => Linking.openURL('tel:112') },
        { text: 'OK', style: 'cancel' },
      ]);
    } finally {
      setRefreshing(false);
    }
  }

  const handleServicePress = (item) => {
    if (item.screen) {
      navigation.navigate(item.screen);
    } else if (item.serviceType) {
      navigation.navigate('Directory', { serviceType: item.serviceType });
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

      {/* Crisp Brand Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.avatarWrapper} onPress={() => navigation.navigate('Profile')} activeOpacity={0.8}>
          <Image source={require('../../assets/logo.jpg')} style={styles.avatar} />
        </TouchableOpacity>
        <View style={styles.brandCenter}>
          <Text style={styles.logoText}>BHARATAGNI</Text>
          <Text style={styles.logoSub}>HIGHWAY SAFETY NETWORK</Text>
        </View>
        <TouchableOpacity
          style={styles.bellWrapper}
          activeOpacity={0.8}
          onPress={() => Alert.alert('System Status', 'All highway assistance channels are nominal. No active advisories on your route.')}
        >
          <Text style={styles.bellIcon}>🔔</Text>
          <View style={styles.bellDot} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#000000" />}
      >
        {/* Live Status Pill */}
        <View style={[styles.bannerPill, isOffline && { backgroundColor: '#7C2D12' }]}>
          <View style={[styles.liveDot, isOffline && { backgroundColor: '#FBBF24' }]} />
          <Text style={styles.bannerText}>
            {isOffline
              ? `OFFLINE MODE · SAVED DATA${pendingSync > 0 ? ` (${pendingSync} QUEUED)` : ''}`
              : onlineCount > 0
                ? `${onlineCount} VERIFIED PARTNER${onlineCount === 1 ? '' : 'S'} ONLINE`
                : 'LIVE GPS & EMERGENCY NETWORK READY'}
          </Text>
        </View>

        {/* Interactive Search Bar */}
        <TouchableOpacity
          style={styles.searchBar}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Services')}
        >
          <Text style={styles.searchIcon}>🔍</Text>
          <Text style={styles.searchText}>Search garages, stays, food, fuel…</Text>
          <View style={styles.searchChip}>
            <Text style={styles.searchChipText}>ALL</Text>
          </View>
        </TouchableOpacity>

        {/* Hero SOS Emergency Card */}
        <TouchableOpacity style={styles.sosCard} onPress={handleSOS} activeOpacity={0.9}>
          <View style={styles.sosTopRow}>
            <View style={styles.sosTag}>
              <Text style={styles.sosTagText}>● 24/7 EMERGENCY</Text>
            </View>
            <TouchableOpacity
              style={styles.dial112Pill}
              onPress={() => Linking.openURL('tel:112')}
              activeOpacity={0.8}
            >
              <Text style={styles.dial112Text}>📞 DIAL 112</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.sosMainRow}>
            <View style={styles.sosOuterRing}>
              <View style={styles.sosLogoWrap}>
                <Text style={styles.sosLogoText}>SOS</Text>
              </View>
            </View>
            <View style={styles.sosTextCol}>
              <Text style={styles.sosTitle}>ACTIVATE SOS</Text>
              <Text style={styles.sosSub}>
                Broadcast live GPS coordinates instantly to the nearest highway response units.
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Priority Route Status Card */}
        <View style={styles.alertCard}>
          <View style={styles.alertHeaderRow}>
            <View style={styles.alertBadge}>
              <Text style={styles.alertBadgeText}>● LIVE ROUTE</Text>
            </View>
            <Text style={styles.alertMeta}>{location ? 'GPS · LOCKED' : 'GPS · SEARCHING'}</Text>
          </View>
          <Text style={styles.alertPrimaryText}>
            Roadside assistance & verified safe stops ready along your corridor.
          </Text>
          <TouchableOpacity
            style={styles.liveMapBtn}
            activeOpacity={0.85}
            onPress={() => {
              if (location) {
                Linking.openURL(`https://maps.google.com/?q=${location.latitude},${location.longitude}`);
              } else {
                Alert.alert('GPS Initializing', 'Please wait a moment while we acquire your coordinates.');
              }
            }}
          >
            <Text style={styles.liveMapBtnText}>OPEN LIVE ROUTE MAP ➔</Text>
          </TouchableOpacity>
        </View>

        {/* Service Ecosystem Section */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>SERVICE ECOSYSTEM</Text>
            <Text style={styles.sectionSub}>Highway Support & Essentials</Text>
          </View>
          <TouchableOpacity style={styles.viewAllBtn} onPress={() => navigation.navigate('Services')}>
            <Text style={styles.viewAllText}>VIEW ALL ➔</Text>
          </TouchableOpacity>
        </View>

        {/* Balanced 4×2 3D Icon Grid */}
        <View style={styles.grid}>
          {SERVICE_ROWS.map((row, rowIdx) => (
            <View key={rowIdx} style={styles.gridRow}>
              {row.map(item => (
                <TouchableOpacity
                  key={item.key}
                  style={[styles.svcCard, { backgroundColor: item.tint }]}
                  activeOpacity={0.85}
                  onPress={() => handleServicePress(item)}
                >
                  <View style={styles.svcTopRow}>
                    <View style={styles.svcIcon3dBox}>
                      <Image source={item.icon} style={styles.svcIcon3dImg} resizeMode="cover" />
                    </View>
                    {item.comingSoon ? (
                      <View style={styles.comingSoonBadge}>
                        <Text style={styles.comingSoonBadgeText}>SOON</Text>
                      </View>
                    ) : (
                      <Text style={styles.svcArrow}>↗</Text>
                    )}
                  </View>
                  <Text style={styles.svcTitle} numberOfLines={1}>{item.title}</Text>
                  <Text style={styles.svcDesc} numberOfLines={2}>{item.desc}</Text>
                  {item.comingSoon && (
                    <Text style={styles.comingSoonNote}>Coming Soon</Text>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          ))}
        </View>

        {/* Professional Telemetry Summary Row */}
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { flex: 1.35 }]}>
            <View style={styles.statHeaderRow}>
              <Text style={styles.telemetryTitle}>NETWORK</Text>
              <View style={styles.nominalPill}>
                <Text style={styles.nominalPillText}>NOMINAL</Text>
              </View>
            </View>
            <View style={styles.chartContainer}>
              {BAR_HEIGHTS.map((h, i) => (
                <View
                  key={i}
                  style={[
                    styles.bar,
                    { height: `${h}%`, backgroundColor: i >= 4 ? '#00A550' : '#FFC700' },
                  ]}
                />
              ))}
            </View>
            <Text style={styles.telemetrySub}>GPS signal stability · Real-time</Text>
          </View>

          <View style={[styles.statCard, styles.readinessCard]}>
            <Text style={styles.telemetryTitle}>PARTNERS</Text>
            <Text style={styles.readinessPct}>{onlineCount}</Text>
            <Text style={styles.readinessLabel}>ONLINE NOW</Text>
            <View style={styles.readyBarTrack}>
              <View style={[styles.readyBarFill, { width: onlineCount > 0 ? '100%' : '8%' }]} />
            </View>
          </View>
        </View>

        {/* Dark Location Footer */}
        <TouchableOpacity
          style={styles.locationFooterCard}
          activeOpacity={0.85}
          onPress={initLocation}
        >
          <View style={styles.locPinBox}>
            <Text style={{ fontSize: 14 }}>📍</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.locationFooterLabel}>LIVE GPS LOCATION</Text>
            <Text style={styles.locationFooterText} numberOfLines={1}>{address}</Text>
          </View>
          <Text style={styles.locRefresh}>↻</Text>
        </TouchableOpacity>

        <View style={{ height: 32 }} />
      </ScrollView>
    </View>
  );
}

const mono = Platform.OS === 'ios' ? 'Courier New' : 'monospace';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFC700',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 12,
    backgroundColor: '#FFC700',
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(0,0,0,0.14)',
  },
  avatarWrapper: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#000000',
    backgroundColor: '#FFFBE0',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  brandCenter: {
    alignItems: 'center',
  },
  logoText: {
    fontFamily: Typography.displayBold,
    fontSize: 18,
    color: '#000000',
    fontWeight: '900',
    letterSpacing: 1.6,
  },
  logoSub: {
    fontFamily: mono,
    fontSize: 8.5,
    color: '#3A2E00',
    fontWeight: '700',
    letterSpacing: 1.1,
    marginTop: 1,
  },
  bellWrapper: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#FFFBE0',
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  bellIcon: {
    fontSize: 18,
  },
  bellDot: {
    position: 'absolute',
    top: 7,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#B31B1B',
    borderWidth: 1.2,
    borderColor: '#FFFBE0',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: 12,
    paddingBottom: Spacing.xl,
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  bannerPill: {
    flexDirection: 'row',
    backgroundColor: '#000000',
    borderRadius: Radius.full,
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    gap: 8,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#00E676',
  },
  bannerText: {
    fontFamily: mono,
    fontSize: 10,
    color: '#FFC700',
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  searchBar: {
    backgroundColor: '#FFFBE0',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 14,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  searchIcon: {
    fontSize: 15,
    marginRight: 10,
  },
  searchText: {
    flex: 1,
    fontFamily: Typography.body,
    fontSize: 13,
    color: '#555555',
    fontWeight: '600',
  },
  searchChip: {
    backgroundColor: '#000000',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
  },
  searchChipText: {
    fontFamily: mono,
    fontSize: 9,
    fontWeight: '900',
    color: '#FFC700',
    letterSpacing: 0.5,
  },
  sosCard: {
    backgroundColor: '#B31B1B',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 5,
  },
  sosTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sosTag: {
    backgroundColor: 'rgba(0,0,0,0.3)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  sosTagText: {
    fontFamily: mono,
    fontSize: 9.5,
    color: '#FFEFA6',
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  dial112Pill: {
    backgroundColor: '#FFC700',
    borderWidth: 1.5,
    borderColor: '#000000',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  dial112Text: {
    fontFamily: mono,
    fontSize: 9.5,
    color: '#000000',
    fontWeight: '900',
  },
  sosMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  sosOuterRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosLogoWrap: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosLogoText: {
    fontFamily: Typography.displayBold,
    fontSize: 16,
    color: '#B31B1B',
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  sosTextCol: {
    flex: 1,
  },
  sosTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 19,
    color: '#FFFFFF',
    fontWeight: '900',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  sosSub: {
    fontFamily: Typography.body,
    fontSize: 12,
    color: 'rgba(255,255,255,0.9)',
    lineHeight: 16,
  },
  alertCard: {
    backgroundColor: '#FFFBE0',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 18,
    padding: 15,
    marginBottom: 18,
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  alertHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  alertBadge: {
    backgroundColor: '#E8F5E9',
    borderWidth: 1,
    borderColor: '#00A550',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  alertBadgeText: {
    fontFamily: mono,
    fontSize: 9,
    color: '#007A3D',
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  alertMeta: {
    fontFamily: mono,
    fontSize: 9.5,
    color: '#666666',
    fontWeight: '700',
  },
  alertPrimaryText: {
    fontFamily: Typography.bodyBold,
    fontSize: 13.5,
    color: '#000000',
    fontWeight: '700',
    lineHeight: 19,
    marginBottom: 12,
  },
  liveMapBtn: {
    backgroundColor: '#000000',
    paddingVertical: 11,
    alignItems: 'center',
    borderRadius: 10,
  },
  liveMapBtnText: {
    fontFamily: mono,
    fontSize: 11,
    color: '#FFC700',
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontFamily: mono,
    fontSize: 11,
    color: '#3A2E00',
    fontWeight: '900',
    letterSpacing: 1,
  },
  sectionSub: {
    fontFamily: Typography.displayBold,
    fontSize: 17,
    color: '#000000',
    fontWeight: '900',
    marginTop: 1,
  },
  viewAllBtn: {
    backgroundColor: '#FFFBE0',
    borderWidth: 1.5,
    borderColor: '#000000',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  viewAllText: {
    fontFamily: mono,
    fontSize: 9.5,
    color: '#000000',
    fontWeight: '900',
  },
  grid: {
    marginBottom: 16,
    gap: 12,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 12,
  },
  svcCard: {
    flex: 1,
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 18,
    padding: 13,
    shadowColor: '#000000',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  svcTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  svcIcon3dBox: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: '#FFFBE0',
    borderWidth: 1.5,
    borderColor: '#000000',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  svcIcon3dImg: {
    width: '100%',
    height: '100%',
  },
  svcArrow: {
    fontSize: 15,
    fontWeight: '900',
    color: '#000000',
    opacity: 0.55,
  },
  comingSoonBadge: {
    backgroundColor: '#000000',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  comingSoonBadgeText: {
    fontFamily: mono,
    fontSize: 8,
    color: '#FFC700',
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  svcTitle: {
    fontFamily: Typography.bodyBold,
    fontSize: 13.5,
    color: '#000000',
    fontWeight: '800',
    marginBottom: 2,
  },
  svcDesc: {
    fontFamily: Typography.body,
    fontSize: 10.5,
    color: '#444444',
    lineHeight: 14,
  },
  comingSoonNote: {
    fontFamily: mono,
    fontSize: 9,
    color: '#B31B1B',
    fontWeight: '900',
    marginTop: 4,
    textTransform: 'uppercase',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFBE0',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 18,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  statHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  telemetryTitle: {
    fontFamily: mono,
    fontSize: 9.5,
    color: '#444444',
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  nominalPill: {
    backgroundColor: '#E8F5E9',
    borderWidth: 1,
    borderColor: '#00A550',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  nominalPillText: {
    fontFamily: mono,
    fontSize: 7.5,
    color: '#007A3D',
    fontWeight: '900',
  },
  chartContainer: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 4,
    marginBottom: 8,
  },
  bar: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#000000',
    borderRadius: 3,
  },
  telemetrySub: {
    fontFamily: Typography.body,
    fontSize: 9.5,
    color: '#666666',
  },
  readinessCard: {
    justifyContent: 'space-between',
  },
  readinessPct: {
    fontFamily: Typography.bodyBold,
    fontSize: 28,
    color: '#000000',
    fontWeight: '900',
    marginTop: 4,
  },
  readinessLabel: {
    fontFamily: mono,
    fontSize: 8.5,
    color: '#666666',
    fontWeight: '800',
    letterSpacing: 0.4,
    marginBottom: 8,
  },
  readyBarTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E8E0C5',
    borderWidth: 1,
    borderColor: '#000000',
    overflow: 'hidden',
  },
  readyBarFill: {
    width: '98%',
    height: '100%',
    backgroundColor: '#00A550',
  },
  locationFooterCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#000000',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 4,
    elevation: 3,
  },
  locPinBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#FFC700',
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationFooterLabel: {
    fontFamily: mono,
    fontSize: 8.5,
    color: '#FFC700',
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  locationFooterText: {
    fontFamily: Typography.body,
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '600',
    marginTop: 1,
  },
  locRefresh: {
    color: '#FFC700',
    fontSize: 18,
    fontWeight: '900',
  },
});
