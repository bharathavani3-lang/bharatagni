// ─────────────────────────────────────────────
//  BharatAgni – Police Dashboard Screen (Neo-brutalist UI)
// ─────────────────────────────────────────────

import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, StatusBar, Image, Vibration, FlatList
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing, Shadows, Radius } from '../../theme';
import { useAuth } from '../../hooks/useAuth';

export default function PoliceDashboard({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user, signOut } = useAuth();

  // Mock database of incidents
  const [incidents, setIncidents] = useState([
    {
      id: 'crime-01',
      type: 'HIGHWAY HARASSMENT',
      citizen: 'Priya Sharma',
      location: 'NH-44 Highway Marker 142 (Near Petrol Station)',
      time: 'Just Now',
      status: 'PENDING',
      details: 'Two suspicious individuals on a motorcycle are following my vehicle and attempting to block the lane.',
      dist: '0.8 km'
    },
    {
      id: 'GD-2026-IN-10982',
      type: '📜 CYBER CRIME (E-FIR)',
      citizen: 'Ramesh Patel',
      location: 'Pune Jurisdiction, Maharashtra, PIN: 411057',
      time: 'Just Now',
      status: 'PENDING',
      details: 'Official Grievance: Debit card cloned at ATM kiosk. Place Category: Bank / ATM. Suspect unidentified.',
      dist: 'Pune'
    },
    {
      id: 'crime-02',
      type: 'CAR THEFT REPORT',
      citizen: 'Amit Verma',
      location: 'NH-65 Rest Area Parking Area B',
      time: '12 Mins Ago',
      status: 'PENDING',
      details: 'Lock broken, silver hatchback stolen from Rest Plaza. Vehicle Plate: TS-08-EF-9980.',
      dist: '4.2 km'
    },
    {
      id: 'crime-03',
      type: 'HIGHWAY ROBBERY',
      citizen: 'Rajesh G.',
      location: 'NH-44 Bypass Exit 4',
      time: '1 Hour Ago',
      status: 'RESOLVED',
      details: 'Luggage stolen from trunk while stopped at toll crossing.',
      dist: '9.0 km'
    }
  ]);

  // Handle accepting case
  const handleAcceptCase = (id) => {
    setIncidents(prev => prev.map(inc => inc.id === id ? { ...inc, status: 'INVESTIGATING' } : inc));
    Vibration.vibrate(100);
    Alert.alert('Patrol Dispatched', 'GPS routing active. Officer dispatched to coordinates.', [
      {
        text: 'LAUNCH TELEMETRY',
        onPress: () => {
          const caseDetails = incidents.find(inc => inc.id === id);
          navigation.navigate('ActiveInvestigation', { incident: { ...caseDetails, status: 'INVESTIGATING' } });
        }
      }
    ]);
  };

  const pendingCases = incidents.filter(inc => inc.status === 'PENDING');
  const otherCases = incidents.filter(inc => inc.status !== 'PENDING');

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

      {/* Header */}
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={styles.badgeWrapper}>
            <Text style={{ fontSize: 16 }}>👮</Text>
          </View>
          <View>
            <Text style={styles.officerName}>OFFICER {user.displayName?.toUpperCase() || 'AGENT'}</Text>
            <Text style={styles.officerBadge}>BADGE ID: {user.badgeId || 'POL-DEMO'}</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.signOutBtn} onPress={signOut}>
          <Text style={styles.signOutBtnText}>LOGOUT</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Status bar node */}
        <View style={styles.statusNode}>
          <Text style={styles.statusText}>● TERMINAL ONLINE - JURISDICTION: {user.district?.toUpperCase() || 'HIGHWAY SECTOR'}</Text>
        </View>

        {/* Flashing alert if pending incidents */}
        {pendingCases.length > 0 && (
          <View style={[styles.card, styles.alertFlashCard]}>
            <View style={styles.flashHeader}>
              <Text style={styles.flashTitle}>🚨 ACTIVE HIGHWAY BEACONS</Text>
              <View style={styles.beaconCircle} />
            </View>
            <Text style={styles.flashBody}>
              {pendingCases.length} pending online civilian complaints within your jurisdiction. Dispatch patrol nodes immediately.
            </Text>
          </View>
        )}

        {/* Pending incidents block */}
        <Text style={styles.sectionHeading}>INCOMING INCIDENT DISPATCH</Text>
        {pendingCases.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={{ fontSize: 24, marginBottom: 4 }}>🕊️</Text>
            <Text style={styles.emptyTitle}>NO INCOMING EMERGENCY CALLS</Text>
            <Text style={styles.emptyDesc}>Highway patrol sector is completely nominal.</Text>
          </View>
        ) : (
          pendingCases.map(item => (
            <View key={item.id} style={styles.incidentCard}>
              <View style={styles.cardHeaderRow}>
                <Text style={styles.incidentTypeText}>{item.type}</Text>
                <Text style={styles.distanceText}>{item.dist}</Text>
              </View>
              <Text style={styles.incidentLoc}>📍 {item.location}</Text>
              <Text style={styles.incidentCitizen}>REPORTED BY: {item.citizen} ({item.time})</Text>
              <Text style={styles.incidentDesc}>{item.details}</Text>

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={styles.acceptBtn}
                  onPress={() => handleAcceptCase(item.id)}
                >
                  <Text style={styles.acceptBtnText}>ACCEPT COMPLAINT & DISPATCH PATROL ➔</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

        {/* History / Other Cases */}
        <Text style={[styles.sectionHeading, { marginTop: 20 }]}>CASE HISTORIES / LOGS</Text>
        {otherCases.map(item => (
          <TouchableOpacity
            key={item.id}
            style={[styles.incidentCard, { backgroundColor: '#F0EBE6', borderColor: '#8A8074' }]}
            onPress={() => navigation.navigate('ActiveInvestigation', { incident: item })}
          >
            <View style={styles.cardHeaderRow}>
              <Text style={[styles.incidentTypeText, { color: '#000' }]}>{item.type}</Text>
              <View style={[styles.statusTag, item.status === 'RESOLVED' ? styles.tagResolved : styles.tagInvestigating]}>
                <Text style={styles.statusTagText}>{item.status}</Text>
              </View>
            </View>
            <Text style={[styles.incidentLoc, { color: '#555' }]}>📍 {item.location}</Text>
            <Text style={styles.incidentCitizen}>Case Reference: {item.id}</Text>
            <Text style={{ fontFamily: Typography.bodyBold, fontSize: 11, color: '#CC4A00', marginTop: 4 }}>
              VIEW DETAILS & GPS ROUTE →
            </Text>
          </TouchableOpacity>
        ))}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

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
    paddingVertical: Spacing.sm,
    backgroundColor: '#FFFBE0',
    borderBottomWidth: 1.5,
    borderBottomColor: '#000000',
  },
  badgeWrapper: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.5,
    borderColor: '#000000',
    backgroundColor: '#FFC700',
    alignItems: 'center',
    justifyContent: 'center',
  },
  officerName: {
    fontFamily: Typography.displayBold,
    fontSize: 12,
    color: '#000000',
    fontWeight: '950',
  },
  officerBadge: {
    fontFamily: Platform.OS === 'ios' ? 'Courier New' : 'monospace',
    fontSize: 9.5,
    color: '#CC4A00',
    fontWeight: 'bold',
  },
  signOutBtn: {
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: '#000000',
  },
  signOutBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 10,
    color: '#FFC700',
    fontWeight: '900',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  statusNode: {
    backgroundColor: '#000000',
    borderRadius: Radius.full,
    paddingVertical: 6,
    alignItems: 'center',
    marginVertical: 10,
  },
  statusText: {
    fontFamily: Platform.OS === 'ios' ? 'Courier New' : 'monospace',
    fontSize: 9.5,
    color: '#00FF66',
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
  alertFlashCard: {
    backgroundColor: '#FFF1F0',
    borderColor: '#B31B1B',
  },
  flashHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  flashTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 12,
    color: '#B31B1B',
    fontWeight: '900',
  },
  beaconCircle: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FF3B30',
  },
  flashBody: {
    fontFamily: Typography.body,
    fontSize: 11.5,
    color: '#5A1A1A',
    lineHeight: 15,
  },
  sectionHeading: {
    fontFamily: Typography.displayBold,
    fontSize: 11.5,
    color: '#000000',
    fontWeight: '900',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  emptyBox: {
    backgroundColor: '#FFFBE0',
    borderWidth: 1.5,
    borderColor: '#000',
    borderRadius: Radius.lg,
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 12,
    color: '#000',
    fontWeight: 'bold',
  },
  emptyDesc: {
    fontFamily: Typography.body,
    fontSize: 10,
    color: '#666',
    marginTop: 4,
    textAlign: 'center',
  },
  incidentCard: {
    backgroundColor: '#FFFBE0',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  incidentTypeText: {
    fontFamily: Typography.displayBold,
    fontSize: 12.5,
    color: '#B31B1B',
    fontWeight: '950',
  },
  distanceText: {
    fontFamily: Platform.OS === 'ios' ? 'Courier New' : 'monospace',
    fontSize: 10,
    color: '#000',
    fontWeight: 'bold',
    backgroundColor: '#FFEFA6',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: '#000',
    borderRadius: 4,
  },
  incidentLoc: {
    fontFamily: Typography.bodyBold,
    fontSize: 11.5,
    color: '#333333',
    marginBottom: 4,
  },
  incidentCitizen: {
    fontFamily: Typography.body,
    fontSize: 10.5,
    color: '#777777',
    marginBottom: 6,
  },
  incidentDesc: {
    fontFamily: Typography.body,
    fontSize: 11,
    color: '#444444',
    lineHeight: 15,
    backgroundColor: '#F5ECE4',
    padding: 8,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: '#CCC',
    marginBottom: 10,
  },
  actionRow: {
    flexDirection: 'row',
    marginTop: 4,
  },
  acceptBtn: {
    flex: 1,
    backgroundColor: '#000000',
    borderRadius: Radius.sm,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acceptBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 10,
    color: '#FFC700',
    fontWeight: 'bold',
  },
  statusTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#000',
  },
  tagInvestigating: {
    backgroundColor: '#FFEFA6',
  },
  tagResolved: {
    backgroundColor: '#00FF66',
  },
  statusTagText: {
    fontFamily: Typography.displayBold,
    fontSize: 8.5,
    color: '#000',
    fontWeight: 'bold',
  },
});
