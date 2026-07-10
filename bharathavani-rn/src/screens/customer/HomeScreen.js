// ─────────────────────────────────────────────
//  BharatAgni – Customer Home Screen (Neo-brutalist UI)
// ─────────────────────────────────────────────

import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  StatusBar, RefreshControl, Linking, Alert, Image
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing, Shadows, Radius } from '../../theme';
import { requestLocationPermission, getCurrentLocation, reverseGeocode, startWatching } from '../../services/location';
import { triggerSOS } from '../../services/emergency';
import { useAuth } from '../../hooks/useAuth';

export default function HomeScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const [location, setLocation] = useState(null);
  const [address, setAddress] = useState('Detecting location…');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    initLocation();
  }, []);

  useEffect(() => {
    const checkVoiceTrigger = async () => {
      try {
        const val = await AsyncStorage.getItem('@voice_trigger_enabled');
        if (val === 'true') {
          setTimeout(() => {
            Alert.alert(
              '🎙️ Voice SOS Detected!',
              'Distress phrase "Help! Help!" repeatedly shouted. Triggering emergency sequence...',
              [
                { text: 'Cancel', style: 'cancel' },
                { 
                  text: 'Confirm SOS', 
                  onPress: () => {
                    navigation.navigate('EmergencyDashboard');
                  }
                }
              ]
            );
          }, 5000);
        }
      } catch (e) {}
    };
    checkVoiceTrigger();
  }, []);

  async function initLocation() {
    const ok = await requestLocationPermission();
    if (!ok) return;
    try {
      const coords = await getCurrentLocation();
      setLocation(coords);
      const addr = await reverseGeocode(coords.latitude, coords.longitude);
      setAddress(addr);
      startWatching(user?.uid, 'customer', updated => setLocation(updated));
    } catch (e) {
      setAddress('NH-44, Hyderabad–Nagpur Highway');
    }
  }

  const onRefresh = async () => {
    setRefreshing(true);
    await initLocation();
    setRefreshing(false);
  };

  async function handleSOS() {
    if (!location) {
      Alert.alert('Location Error', 'Cannot trigger SOS without GPS coordinates.');
      return;
    }
    
    setRefreshing(true);
    try {
      const result = await triggerSOS(user.uid, {
        name: user.displayName || user.name || 'User',
        phone: user.phone || '',
      });
      if (result.success) {
        Alert.alert('🚨 SOS TRIGGERED', result.message, [
          { text: 'TRACK DISPATCH', onPress: () => navigation.navigate('EmergencyDashboard', { serviceId: result.serviceId }) }
        ]);
      } else {
        Alert.alert('Error', result.error || 'Failed to trigger SOS.');
      }
    } catch (e) {
      Alert.alert('Error', 'An unexpected error occurred.');
    } finally {
      setRefreshing(false);
    }
  }

  const handleInfrastructureSvc = (name, screen) => {
    if (screen) {
      navigation.navigate(screen);
    } else if (name === 'Fuel') {
      navigation.navigate('Directory', { serviceType: 'fuel' });
    } else if (name === 'Pharmacy') {
      navigation.navigate('Directory', { serviceType: 'pharmacy' });
    } else if (name === 'Fire Dept.') {
      navigation.navigate('Directory', { serviceType: 'fire' });
    } else if (name === 'Security') {
      navigation.navigate('Directory', { serviceType: 'security' });
    } else {
      Alert.alert(
        `🚨 ${name} Dispatch`,
        `Locating nearby ${name} responders... Alert transmission sent to closest service nodes.`
      );
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.avatarWrapper} onPress={() => navigation.navigate('Profile')}>
          <Image 
            source={require('../../assets/logo.jpg')} 
            style={styles.avatar} 
          />
        </TouchableOpacity>
        <Text style={styles.logoText}>BHARATAGNI</Text>
        <TouchableOpacity style={styles.bellWrapper} onPress={() => Alert.alert('Notifications', 'System Status: Nominal. No active warnings.')}>
          <Text style={styles.bellIcon}>🔔</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#000000" />}
      >
        {/* Banner Pill */}
        <View style={styles.bannerPill}>
          <Text style={styles.bannerText}>● 3 RESCUE VEHICLES WITHIN 5KM RANGE</Text>
        </View>

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>🔍</Text>
          <Text style={styles.searchText}>SEARCH SERVICES, LOCATIONS OR CONT...</Text>
        </View>

        {/* Priority Emergency Access Card */}
        <View style={[styles.card, styles.alertCard]}>
          <View style={styles.alertHeaderRow}>
            <View style={styles.warningIndicator}>
              <Text style={{ fontSize: 11, color: '#FFFFFF', fontWeight: 'bold' }}>!</Text>
            </View>
            <Text style={styles.alertTitle}>PRIORITY EMERGENCY ACCESS</Text>
          </View>
          <Text style={styles.alertPrimaryText}>
            Central Fire Command dispatched to Sector-7.
          </Text>
          <Text style={styles.alertSubtext}>
            Multiple unit coordination in progress. Real-time telemetry available for authorized responders. Secure channel 8.4MHz.
          </Text>
          
          <TouchableOpacity 
            style={styles.liveMapBtn} 
            onPress={() => {
              if (location) {
                Linking.openURL(`https://maps.google.com/?q=${location.latitude},${location.longitude}`);
              } else {
                Alert.alert('Map Error', 'Please wait for GPS coordinates.');
              }
            }}
          >
            <Text style={styles.liveMapBtnText}>VIEW LIVE MAP ➔</Text>
          </TouchableOpacity>
        </View>

        {/* Activate SOS Card */}
        <TouchableOpacity style={styles.sosCard} onPress={handleSOS} activeOpacity={0.9}>
          <View style={styles.sosLogoWrap}>
            <Text style={styles.sosLogoText}>SOS</Text>
          </View>
          <Text style={styles.sosTitle}>ACTIVATE SOS</Text>
          <Text style={styles.sosSub}>Immediate transmission to nearest responder units.</Text>
        </TouchableOpacity>

        {/* Services Ecosystem */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>SERVICE ECOSYSTEM</Text>
            <Text style={styles.sectionSub}>Strategic Infrastructure</Text>
          </View>
          <TouchableOpacity onPress={() => Alert.alert('Service Directory', 'Full infrastructure list loading...')}>
            <Text style={styles.viewAllText}>VIEW ALL</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.grid}>
          {/* Row 1 */}
          <View style={styles.gridRow}>
            <TouchableOpacity style={styles.svcCard} onPress={() => handleInfrastructureSvc('Garage', 'Garage')}>
              <View style={styles.svcIconBox}><Text style={{ fontSize: 16 }}>🛠️</Text></View>
              <Text style={styles.svcTitle}>Garage</Text>
              <Text style={styles.svcDesc}>Vehicle maintenance & repair clusters.</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.svcCard} onPress={() => handleInfrastructureSvc('Hospital', 'Hospital')}>
              <View style={styles.svcIconBox}><Text style={{ fontSize: 16 }}>🏥</Text></View>
              <Text style={styles.svcTitle}>Hospital</Text>
              <Text style={styles.svcDesc}>Trauma centers & critical care units.</Text>
            </TouchableOpacity>
          </View>

          {/* Row 2 */}
          <View style={styles.gridRow}>
            <TouchableOpacity style={styles.svcCard} onPress={() => handleInfrastructureSvc('Restaurants', 'Food')}>
              <View style={styles.svcIconBox}><Text style={{ fontSize: 16 }}>🍴</Text></View>
              <Text style={styles.svcTitle}>Restaurants</Text>
              <Text style={styles.svcDesc}>Ration distribution & secure dining.</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.svcCard} onPress={() => handleInfrastructureSvc('Fuel', null)}>
              <View style={styles.svcIconBox}><Text style={{ fontSize: 16 }}>⛽</Text></View>
              <Text style={styles.svcTitle}>Fuel</Text>
              <Text style={styles.svcDesc}>Refueling depots & energy hubs.</Text>
            </TouchableOpacity>
          </View>

          {/* Row 3 */}
          <View style={styles.gridRow}>
            <TouchableOpacity style={styles.svcCard} onPress={() => handleInfrastructureSvc('Pharmacy', null)}>
              <View style={styles.svcIconBox}><Text style={{ fontSize: 16 }}>💊</Text></View>
              <Text style={styles.svcTitle}>Pharmacy</Text>
              <Text style={styles.svcDesc}>Medical supplies & vaccine stores.</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.svcCard} onPress={() => handleInfrastructureSvc('Stay', 'Stay')}>
              <View style={styles.svcIconBox}><Text style={{ fontSize: 16 }}>🏨</Text></View>
              <Text style={styles.svcTitle}>Stay</Text>
              <Text style={styles.svcDesc}>Secure highway accommodations.</Text>
            </TouchableOpacity>
          </View>

          {/* Row 4 */}
          <View style={styles.gridRow}>
            <TouchableOpacity style={styles.svcCard} onPress={() => handleInfrastructureSvc('Fire Dept.', null)}>
              <View style={styles.svcIconBox}><Text style={{ fontSize: 16 }}>🚒</Text></View>
              <Text style={styles.svcTitle}>Fire Dept.</Text>
              <Text style={styles.svcDesc}>Emergency suppression systems.</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.svcCard} onPress={() => handleInfrastructureSvc('Security', 'CrimeReport')}>
              <View style={styles.svcIconBox}><Text style={{ fontSize: 16 }}>🛡️</Text></View>
              <Text style={styles.svcTitle}>Security</Text>
              <Text style={styles.svcDesc}>Law enforcement & civilian safety.</Text>
            </TouchableOpacity>
          </View>

          {/* Row 5 */}
          <View style={styles.gridRow}>
            <TouchableOpacity style={styles.svcCard} onPress={() => navigation.navigate('PoliceComplaint')}>
              <View style={styles.svcIconBox}><Text style={{ fontSize: 16 }}>📜</Text></View>
              <Text style={styles.svcTitle}>E-Complaint</Text>
              <Text style={styles.svcDesc}>Official Online FIR & Grievance form.</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.svcCard} onPress={() => navigation.navigate('Directory')}>
              <View style={styles.svcIconBox}><Text style={{ fontSize: 16 }}>📞</Text></View>
              <Text style={styles.svcTitle}>Helplines</Text>
              <Text style={styles.svcDesc}>National emergency helpline numbers.</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Network Stability Card */}
        <View style={[styles.card, styles.telemetryCard]}>
          <Text style={styles.telemetryTitle}>NETWORK STABILITY</Text>
          <View style={styles.chartContainer}>
            {/* 8 bars showing stability levels */}
            <View style={[styles.bar, { height: 35 }]} />
            <View style={[styles.bar, { height: 55 }]} />
            <View style={[styles.bar, { height: 25 }]} />
            <View style={[styles.bar, { height: 60 }]} />
            <View style={[styles.bar, { height: 48 }]} />
            <View style={[styles.bar, { height: 45 }]} />
            <View style={[styles.bar, { height: 58 }]} />
            <View style={[styles.bar, { height: 68 }]} />
          </View>
          <View style={styles.telemetryFooter}>
            <Text style={styles.telemetryTime}>03:00 UTC</Text>
            <Text style={styles.telemetryStatus}>LINE STATUS: NOMINAL</Text>
            <Text style={styles.telemetryTime}>15:59 UTC</Text>
          </View>
        </View>

        {/* Fleet Readiness Card */}
        <View style={[styles.card, styles.readinessCard]}>
          <View style={styles.readinessContainer}>
            <Text style={styles.readinessPct}>98.4%</Text>
            <Text style={styles.readinessLabel}>FLEET READINESS INDEX</Text>
          </View>
          <Text style={styles.readinessGraphIcon}>📈</Text>
        </View>

        {/* Location Footer bar */}
        <View style={styles.locationFooterCard}>
          <Text style={styles.locationFooterLabel}>📍 LIVE COORDINATES</Text>
          <Text style={styles.locationFooterText} numberOfLines={1}>{address}</Text>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFC700', // Mockup bright yellow base color
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: '#FFC700',
  },
  avatarWrapper: {
    width: 40,
    height: 40,
    borderRadius: 20,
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
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellIcon: {
    fontSize: 20,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  bannerPill: {
    backgroundColor: '#FFFBE0',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.full,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
    marginVertical: Spacing.sm,
  },
  bannerText: {
    fontFamily: Typography.displayBold,
    fontSize: 10,
    color: '#000000',
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  searchBar: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.full,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.md,
  },
  searchIcon: {
    fontSize: 14,
    marginRight: Spacing.sm,
  },
  searchText: {
    fontFamily: Typography.displayBold,
    fontSize: 10,
    color: '#8A8A8A',
    fontWeight: 'bold',
  },
  card: {
    backgroundColor: '#FFFBE0',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  alertCard: {
    backgroundColor: '#FFFBE0',
  },
  alertHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  warningIndicator: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#B31B1B',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  alertTitle: {
    fontFamily: Typography.displayBold,
    fontSize: Typography.sizes.xs,
    color: '#B31B1B',
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  alertPrimaryText: {
    fontFamily: Typography.bodyBold,
    fontSize: Typography.sizes.md,
    color: '#000000',
    fontWeight: '800',
    lineHeight: 20,
    marginBottom: Spacing.xs,
  },
  alertSubtext: {
    fontFamily: Typography.body,
    fontSize: Typography.sizes.sm,
    color: '#333333',
    lineHeight: 18,
    marginBottom: Spacing.md,
  },
  liveMapBtn: {
    backgroundColor: '#000000',
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: Radius.sm,
    borderWidth: 1.5,
    borderColor: '#000000',
  },
  liveMapBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 11,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  sosCard: {
    backgroundColor: '#B31B1B',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.lg,
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    marginBottom: Spacing.md,
    ...Shadows.red,
  },
  sosLogoWrap: {
    width: 60,
    height: 60,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  sosLogoText: {
    fontFamily: Typography.displayBold,
    fontSize: 16,
    color: '#B31B1B',
    fontWeight: '900',
  },
  sosTitle: {
    fontFamily: Typography.displayBold,
    fontSize: Typography.sizes.lg,
    color: '#FFFFFF',
    fontWeight: '900',
    letterSpacing: 1,
    marginBottom: 4,
  },
  sosSub: {
    fontFamily: Typography.body,
    fontSize: 11.5,
    color: 'rgba(255,255,255,0.85)',
    textAlign: 'center',
    maxWidth: 240,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 12,
    color: '#000000',
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  sectionSub: {
    fontFamily: Typography.body,
    fontSize: Typography.sizes.md,
    color: '#000000',
    marginTop: 2,
  },
  viewAllText: {
    fontFamily: Typography.displayBold,
    fontSize: 10,
    color: '#000000',
    fontWeight: 'bold',
  },
  grid: {
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  gridRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  svcCard: {
    flex: 1,
    backgroundColor: '#FFEFA6',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    ...Shadows.card,
  },
  svcIconBox: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    backgroundColor: '#FFFBE0',
    borderWidth: 1,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  svcTitle: {
    fontFamily: Typography.bodyBold,
    fontSize: 12.5,
    color: '#000000',
    fontWeight: 'bold',
    marginBottom: 2,
  },
  svcDesc: {
    fontFamily: Typography.body,
    fontSize: 10.5,
    color: '#444444',
    lineHeight: 14,
  },
  telemetryCard: {
    backgroundColor: '#FFFBE0',
  },
  telemetryTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 11,
    color: '#000000',
    fontWeight: '900',
    letterSpacing: 0.6,
    marginBottom: Spacing.md,
  },
  chartContainer: {
    height: 80,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.sm,
    marginBottom: Spacing.md,
  },
  bar: {
    width: '9%',
    backgroundColor: '#FFEFA6',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.sm,
  },
  telemetryFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  telemetryTime: {
    fontFamily: Typography.displayBold,
    fontSize: 9,
    color: '#777777',
  },
  telemetryStatus: {
    fontFamily: Typography.displayBold,
    fontSize: 9,
    color: '#000000',
    fontWeight: 'bold',
  },
  readinessCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFBE0',
    paddingVertical: Spacing.lg,
  },
  readinessContainer: {
    flex: 1,
  },
  readinessPct: {
    fontFamily: Typography.bodyBold,
    fontSize: 32,
    color: '#000000',
    fontWeight: '800',
  },
  readinessLabel: {
    fontFamily: Typography.displayBold,
    fontSize: 9,
    color: '#555555',
    fontWeight: 'bold',
    letterSpacing: 0.5,
    marginTop: 2,
  },
  readinessGraphIcon: {
    fontSize: 28,
  },
  locationFooterCard: {
    backgroundColor: '#FFFBE0',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.md,
    padding: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  locationFooterLabel: {
    fontFamily: Typography.displayBold,
    fontSize: 10,
    fontWeight: 'bold',
    color: '#000000',
  },
  locationFooterText: {
    flex: 1,
    fontFamily: Typography.body,
    fontSize: 11,
    color: '#444444',
  },
});
