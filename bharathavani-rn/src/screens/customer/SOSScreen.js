// ─────────────────────────────────────────────
//  BharatAgni – SOS Screen / Emergency Dashboard (Neo-brutalist UI)
// ─────────────────────────────────────────────

import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  StatusBar, Linking, Alert, Image, Dimensions
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing, Shadows, Radius } from '../../theme';
import { useAuth } from '../../hooks/useAuth';
import { getCurrentLocation, reverseGeocode } from '../../services/location';
import { triggerSOS } from '../../services/emergency';

export default function SOSScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  
  const [address, setAddress] = useState('Detecting current location…');
  const [coords, setCoords] = useState(null);
  const [active, setActive] = useState(false);
  const [smsSent, setSmsSent] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const c = await getCurrentLocation();
        setCoords(c);
        const addr = await reverseGeocode(c.latitude, c.longitude);
        setAddress(addr);
        
        if (!active && user) {
          await triggerSOS(user.uid, user, {
            triggeredBy: (route?.params?.isVoiceTriggered || route?.params?.triggeredBy === 'voice') ? 'voice' : 'button'
          });
          setActive(true);
        }
      } catch (e) {
        setAddress('NH-44, KM-142, Nagpur Highway');
      }
    })();
  }, []);

  const handleSendSMS = () => {
    setSmsSent(true);
    Alert.alert(
      '💬 Emergency SMS Sent',
      `Urgent coordinates (${coords?.latitude?.toFixed(5) || '17.448'}, ${coords?.longitude?.toFixed(5) || '78.348'}) broadcasted to Kin (Rohan Verma) and Medical Guardian (Dr. Anjali Mehta).`
    );
  };

  const handleCancelSOS = () => {
    Alert.alert(
      'Cancel SOS?',
      'Are you sure you want to cancel the emergency broadcast?',
      [
        { text: 'NO', style: 'cancel' },
        { 
          text: 'YES, CANCEL', 
          onPress: () => {
            if (navigation.canGoBack()) {
              navigation.goBack();
            } else {
              navigation.navigate('Home');
            }
          }
        }
      ]
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLogoContainer}>
          <Text style={styles.headerLogoIcon}>✳</Text>
          <Text style={styles.headerLogoText}>BHARATAGNI</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.headerIcon} onPress={() => Alert.alert('Alerts', 'No warnings in your area.')}>
            <Text style={{ fontSize: 20 }}>🔔</Text>
          </TouchableOpacity>
          <View style={styles.avatarWrapper}>
            <Image 
              source={require('../../assets/logo.jpg')} 
              style={styles.avatar} 
            />
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Critical Priority Alert Panel */}
        <View style={[styles.card, styles.priorityCard]}>
          <View style={styles.priorityHeader}>
            <Text style={styles.criticalDot}>●</Text>
            <Text style={styles.priorityTitle}>CRITICAL PRIORITY</Text>
          </View>
          <Text style={styles.priorityHeading}>Alert Nearest Police</Text>
          <Text style={styles.priorityDesc}>
            Immediate tactical response required at current coordinates. 14 units identified in range.
          </Text>

          <TouchableOpacity style={styles.sosTriggerBtn} onPress={() => Alert.alert('SOS Triggered', 'Dispatch details updated.')}>
            <Text style={styles.sosTriggerBtnText}>SOS INITIATE SOS</Text>
          </TouchableOpacity>

          {/* Stylized dark-grid street map stub */}
          <View style={styles.mapStub}>
            {/* Horizontal Grid lines */}
            <View style={[styles.gridLineH, { top: '20%' }]} />
            <View style={[styles.gridLineH, { top: '40%' }]} />
            <View style={[styles.gridLineH, { top: '60%' }]} />
            <View style={[styles.gridLineH, { top: '80%' }]} />
            {/* Vertical Grid lines */}
            <View style={[styles.gridLineV, { left: '20%' }]} />
            <View style={[styles.gridLineV, { left: '40%' }]} />
            <View style={[styles.gridLineV, { left: '60%' }]} />
            <View style={[styles.gridLineV, { left: '80%' }]} />
            
            {/* Mock Streets */}
            <View style={styles.mockStreet1} />
            <View style={styles.mockStreet2} />

            {/* Glowing Map pins */}
            <View style={[styles.mapPin, { top: '30%', left: '45%' }]}>
              <View style={styles.pinDot} />
              <View style={styles.pinCircle} />
            </View>
            <View style={[styles.mapPin, { top: '65%', left: '25%' }]}>
              <View style={styles.pinDot} />
            </View>
            <View style={[styles.mapPin, { top: '15%', left: '75%' }]}>
              <View style={styles.pinDot} />
            </View>
            <View style={[styles.mapPin, { top: '80%', left: '80%' }]}>
              <View style={styles.pinDot} />
            </View>

            {/* User coordinate label overlay */}
            <View style={styles.mapCoordOverlay}>
              <Text style={styles.mapCoordText}>
                LAT: {coords?.latitude?.toFixed(4) || '17.4481'} LON: {coords?.longitude?.toFixed(4) || '78.3482'}
              </Text>
            </View>
          </View>
        </View>

        {/* Responder Units */}
        <View style={styles.respondersContainer}>
          {/* Apollo Mobile Unit */}
          <View style={styles.responderCard}>
            <View style={styles.responderHeader}>
              <View style={styles.responderIconBox}>
                <Text style={{ fontSize: 16 }}>💼</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.responderTitle}>Apollo Mobile Unit</Text>
                <Text style={styles.responderSubtitle}>ADVANCED LIFE SUPPORT</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.responderDistance}>0.8 KM</Text>
                <Text style={styles.responderEta}>ETA 2 MIN</Text>
              </View>
            </View>
            {/* Distance Progress Bar */}
            <View style={styles.progressContainer}>
              <View style={[styles.progressBar, { width: '70%' }]} />
            </View>
          </View>

          {/* Patrol Unit Alpha */}
          <View style={styles.responderCard}>
            <View style={styles.responderHeader}>
              <View style={styles.responderIconBox}>
                <Text style={{ fontSize: 16 }}>🛡️</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.responderTitle}>Patrol Unit Alpha</Text>
                <Text style={styles.responderSubtitle}>TACTICAL INTERVENTION</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.responderDistance}>1.2 KM</Text>
                <Text style={styles.responderEta}>ETA 5 MIN</Text>
              </View>
            </View>
            {/* Distance Progress Bar */}
            <View style={styles.progressContainer}>
              <View style={[styles.progressBar, { width: '45%' }]} />
            </View>
          </View>
        </View>

        {/* Send Emergency SMS Button */}
        <TouchableOpacity 
          style={[styles.smsBtn, smsSent && styles.smsBtnSent]} 
          onPress={handleSendSMS}
          activeOpacity={0.85}
        >
          <Text style={styles.smsBtnText}>
            {smsSent ? 'Emergency SMS Transmitted' : 'Send Emergency SMS'}
          </Text>
          <Text style={styles.smsBtnIcon}>➔</Text>
        </TouchableOpacity>

        {/* Emergency Contacts */}
        <View style={[styles.card, styles.contactsCard]}>
          <View style={styles.contactsHeaderRow}>
            <Text style={styles.contactsSectionTitle}>EMERGENCY CONTACTS</Text>
            <Text style={{ fontSize: 16 }}>👥</Text>
          </View>

          <View style={styles.contactItem}>
            <View style={styles.contactIconCircle}>
              <Text style={{ fontSize: 14 }}>👤</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.contactName}>Rohan Verma</Text>
              <Text style={styles.contactRelation}>Primary Kin</Text>
            </View>
            <View style={styles.notifiedBadge}>
              <Text style={styles.notifiedText}>NOTIFIED</Text>
            </View>
          </View>

          <View style={styles.contactItem}>
            <View style={styles.contactIconCircle}>
              <Text style={{ fontSize: 14 }}>👤</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.contactName}>Dr. Anjali Mehta</Text>
              <Text style={styles.contactRelation}>Medical Guardian</Text>
            </View>
            <View style={styles.notifiedBadge}>
              <Text style={styles.notifiedText}>NOTIFIED</Text>
            </View>
          </View>

          {/* Add New Contact Button */}
          <TouchableOpacity 
            style={styles.addContactBtn}
            onPress={() => Alert.alert('Add Contact', 'Adding emergency contact feature simulated.')}
          >
            <Text style={styles.addContactText}>+ ADD NEW CONTACT</Text>
          </TouchableOpacity>
        </View>

        {/* System Telemetry */}
        <View style={[styles.card, styles.telemetryCard]}>
          <Text style={styles.telemetrySectionTitle}>SYSTEM TELEMETRY</Text>
          
          <View style={styles.telemetryRow}>
            <Text style={styles.telemetryLabel}>Network Sync</Text>
            <View style={styles.telemetryStatusCol}>
              <Text style={styles.telemetryVal}>STABLE</Text>
              <View style={[styles.telemetryDot, { backgroundColor: '#00A550' }]} />
            </View>
          </View>

          <View style={styles.telemetryRow}>
            <Text style={styles.telemetryLabel}>GPS Accuracy</Text>
            <View style={styles.telemetryStatusCol}>
              <Text style={styles.telemetryVal}>&lt; 2M</Text>
              <View style={[styles.telemetryDot, { backgroundColor: '#00A550' }]} />
            </View>
          </View>

          <View style={styles.telemetryRow}>
            <Text style={styles.telemetryLabel}>Biometric Stream</Text>
            <View style={styles.telemetryStatusCol}>
              <Text style={styles.telemetryVal}>ACTIVE</Text>
              <View style={[styles.telemetryDot, { backgroundColor: '#000000' }]} />
            </View>
          </View>
        </View>

        {/* Cancel Emergency Option */}
        <TouchableOpacity style={styles.cancelBtn} onPress={handleCancelSOS}>
          <Text style={styles.cancelText}>✕ Cancel SOS Broadcast</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFC700', // Bright yellow
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: '#FFC700',
  },
  headerLogoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerLogoIcon: {
    fontSize: 22,
    color: '#000000',
    fontWeight: 'bold',
  },
  headerLogoText: {
    fontFamily: Typography.displayBold,
    fontSize: 16,
    color: '#000000',
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIcon: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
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
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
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
  priorityCard: {
    backgroundColor: '#FFFBE0',
  },
  priorityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: Spacing.xs,
  },
  criticalDot: {
    fontSize: 12,
    color: '#B31B1B',
  },
  priorityTitle: {
    fontFamily: Typography.displayBold,
    fontSize: Typography.sizes.xs,
    color: '#B31B1B',
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  priorityHeading: {
    fontFamily: Typography.bodyBold,
    fontSize: Typography.sizes.lg,
    color: '#000000',
    fontWeight: '800',
    marginBottom: Spacing.xs,
  },
  priorityDesc: {
    fontFamily: Typography.body,
    fontSize: Typography.sizes.sm,
    color: '#333333',
    lineHeight: 18,
    marginBottom: Spacing.md,
  },
  sosTriggerBtn: {
    backgroundColor: '#B31B1B',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.sm,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  sosTriggerBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '900',
  },
  mapStub: {
    height: 220,
    backgroundColor: '#111111',
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: '#000000',
    overflow: 'hidden',
    position: 'relative',
  },
  gridLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  gridLineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  mockStreet1: {
    position: 'absolute',
    top: '30%',
    left: 0,
    right: 0,
    height: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    transform: [{ rotate: '15deg' }],
  },
  mockStreet2: {
    position: 'absolute',
    left: '40%',
    top: 0,
    bottom: 0,
    width: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    transform: [{ rotate: '-10deg' }],
  },
  mapPin: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  pinCircle: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    opacity: 0.5,
  },
  mapCoordOverlay: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  mapCoordText: {
    fontFamily: Typography.displayBold,
    fontSize: 9,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  respondersContainer: {
    marginBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  responderCard: {
    backgroundColor: '#FFFBE0',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    ...Shadows.card,
  },
  responderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.sm,
  },
  responderIconBox: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  responderTitle: {
    fontFamily: Typography.bodyBold,
    fontSize: 13,
    color: '#000000',
    fontWeight: 'bold',
  },
  responderSubtitle: {
    fontFamily: Typography.displayBold,
    fontSize: 9,
    color: '#555555',
    fontWeight: 'bold',
    marginTop: 2,
  },
  responderDistance: {
    fontFamily: Typography.bodyBold,
    fontSize: 13,
    color: '#000000',
    fontWeight: 'bold',
  },
  responderEta: {
    fontFamily: Typography.displayBold,
    fontSize: 9,
    color: '#555555',
    fontWeight: 'bold',
    marginTop: 2,
  },
  progressContainer: {
    height: 6,
    backgroundColor: '#E0E0E0',
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#000000',
  },
  smsBtn: {
    backgroundColor: '#1E1E1E',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.full,
    paddingVertical: 14,
    paddingHorizontal: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  smsBtnSent: {
    backgroundColor: '#555555',
  },
  smsBtnText: {
    fontFamily: Typography.bodyBold,
    fontSize: 13.5,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  smsBtnIcon: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  contactsCard: {
    backgroundColor: '#FFFBE0',
  },
  contactsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1.5,
    borderBottomColor: '#000000',
    paddingBottom: Spacing.sm,
    marginBottom: Spacing.md,
  },
  contactsSectionTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 11,
    color: '#000000',
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
    paddingBottom: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  contactIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFEFA6',
    borderWidth: 1,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactName: {
    fontFamily: Typography.bodyBold,
    fontSize: 13,
    color: '#000000',
    fontWeight: 'bold',
  },
  contactRelation: {
    fontFamily: Typography.body,
    fontSize: 11,
    color: '#555555',
    marginTop: 1,
  },
  notifiedBadge: {
    backgroundColor: '#000000',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  notifiedText: {
    fontFamily: Typography.displayBold,
    fontSize: 9,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  addContactBtn: {
    borderWidth: 1.5,
    borderColor: '#000000',
    borderStyle: 'dashed',
    borderRadius: Radius.md,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: Spacing.xs,
  },
  addContactText: {
    fontFamily: Typography.displayBold,
    fontSize: 11,
    color: '#000000',
    fontWeight: 'bold',
  },
  telemetryCard: {
    backgroundColor: '#FFEFA6', // slightly darker yellow accent card
  },
  telemetrySectionTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 11,
    color: '#000000',
    fontWeight: '900',
    letterSpacing: 0.6,
    marginBottom: Spacing.md,
  },
  telemetryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  telemetryLabel: {
    fontFamily: Typography.displayBold,
    fontSize: 11.5,
    color: '#000000',
  },
  telemetryStatusCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  telemetryVal: {
    fontFamily: Typography.displayBold,
    fontSize: 11.5,
    color: '#000000',
    fontWeight: 'bold',
  },
  telemetryDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#000000',
  },
  cancelBtn: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    marginTop: Spacing.sm,
  },
  cancelText: {
    fontFamily: Typography.bodyBold,
    fontSize: 13,
    color: '#777777',
    fontWeight: 'bold',
  },
});
