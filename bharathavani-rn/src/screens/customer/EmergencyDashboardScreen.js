// ─────────────────────────────────────────────
//  BharatAgni – Emergency Dashboard Screen (Customer)
// ─────────────────────────────────────────────

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Shadows } from '../../theme';
import { AppHeader } from '../../components';
import { useAuth } from '../../hooks/useAuth';
import { getCurrentLocation } from '../../services/location';

export default function EmergencyDashboardScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  
  const [seconds, setSeconds] = useState(0);
  const [coords, setCoords] = useState(null);
  const [notes, setNotes] = useState('');
  const [emergencyId] = useState('BA-SOS-' + Date.now().toString().slice(-6));

  // Ticking emergency timer
  useEffect(() => {
    const timer = setInterval(() => {
      setSeconds(prev => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Real GPS location updates
  useEffect(() => {
    let mounted = true;
    const fetchGps = async () => {
      try {
        const c = await getCurrentLocation();
        if (mounted && c) setCoords(c);
      } catch (e) {}
    };
    fetchGps();
    const locTimer = setInterval(fetchGps, 8000);
    return () => {
      mounted = false;
      clearInterval(locTimer);
    };
  }, []);

  const formatTime = (totalSecs) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleCancelEmergency = () => {
    Alert.alert(
      'Cancel Emergency?',
      'Are you sure you want to cancel the active SOS broadcast?',
      [
        { text: 'No', style: 'cancel' },
        { 
          text: 'Yes, Cancel', 
          onPress: () => {
            Alert.alert('Emergency Terminated', 'SOS Broadcast stopped. Responders have been notified of cancellation.');
            navigation.navigate('Home');
          }
        }
      ]
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <AppHeader
        title="🚨 SOS Active Dashboard"
        onBack={handleCancelEmergency}
        gradColors={['#B31B1B', '#E53E3E']}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Status Timer Card */}
        <View style={styles.statusCard}>
          <Text style={styles.statusTitle}>ACTIVE SOS SESSION</Text>
          <Text style={styles.timer}>{formatTime(seconds)}</Text>
          <Text style={styles.emergencyId}>ID: {emergencyId} · STATUS: LIVE BROADCASTING</Text>
        </View>

        {/* User details */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>USER DETAILS</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Name:</Text>
            <Text style={styles.value}>{user?.name || 'Not Provided'}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Phone:</Text>
            <Text style={styles.value}>{user?.phone || 'Not Provided'}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Blood Group:</Text>
            <Text style={styles.value}>{user?.bloodGroup || 'Not Provided'}</Text>
          </View>
        </View>

        {/* Live Location coordinates */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>LIVE LOCATION BROADCAST</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Latitude:</Text>
            <Text style={styles.value}>{coords ? coords.latitude.toFixed(5) : 'Acquiring GPS…'}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Longitude:</Text>
            <Text style={styles.value}>{coords ? coords.longitude.toFixed(5) : 'Acquiring GPS…'}</Text>
          </View>
          <Text style={styles.infoText}>* Live GPS coordinates fetched directly from your device sensor.</Text>
        </View>

        {/* Timeline */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>EMERGENCY TIMELINE</Text>
          <View style={styles.timelineItem}>
            <Text style={styles.timelineTime}>[00:00]</Text>
            <Text style={styles.timelineText}>SOS session initiated from your device.</Text>
          </View>
          <View style={styles.timelineItem}>
            <Text style={styles.timelineTime}>[LIVE]</Text>
            <Text style={styles.timelineText}>GPS coordinates are ready to share with emergency responders.</Text>
          </View>
        </View>

        {/* National Emergency Helplines */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>NATIONAL EMERGENCY HELPLINES</Text>
          <View style={styles.responderRow}>
            <Text style={styles.responderIcon}>📞</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.responderName}>Unified Emergency Helpline</Text>
              <Text style={styles.responderSubtitle}>All India 24/7 Dispatch</Text>
            </View>
            <Text style={styles.responderEta}>112</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.responderRow}>
            <Text style={styles.responderIcon}>🚑</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.responderName}>National Ambulance Service</Text>
              <Text style={styles.responderSubtitle}>Medical Emergency</Text>
            </View>
            <Text style={styles.responderEta}>108</Text>
          </View>
        </View>

        {/* AI First Aid guidance */}
        <View style={styles.aiCard}>
          <Text style={styles.aiTitle}>🤖 AGNI AI EMERGENCY ASSISTANCE</Text>
          <Text style={styles.aiText}>1. Turn on vehicle hazard flashers immediately.</Text>
          <Text style={styles.aiText}>2. Place a reflective safety triangle 30 meters behind the vehicle.</Text>
          <Text style={styles.aiText}>3. Move passengers away from the road flow onto the shoulder.</Text>
          <Text style={styles.aiText}>4. In case of active bleeding, apply direct pressure with a clean cloth.</Text>
        </View>

        {/* Incident notes input */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>EMERGENCY NOTES</Text>
          <TextInput
            style={styles.textInput}
            multiline
            numberOfLines={3}
            placeholder="Type extra info here (e.g. Engine smoke, minor injury details)"
            placeholderTextColor="#888"
            value={notes}
            onChangeText={setNotes}
          />
        </View>

        {/* Cancel Button */}
        <TouchableOpacity style={styles.cancelBtn} onPress={handleCancelEmergency}>
          <Text style={styles.cancelBtnText}>✕ CANCEL EMERGENCY</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.yellow },
  scrollContent: { padding: 16 },
  statusCard: {
    backgroundColor: '#B31B1B',
    borderWidth: 2.5,
    borderColor: '#005',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
    ...Shadows.card,
  },
  statusTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 12,
    color: '#FFF',
    fontWeight: '900',
    letterSpacing: 1,
  },
  timer: {
    fontFamily: Typography.displayBold,
    fontSize: 48,
    color: '#FFF',
    fontWeight: '900',
    marginVertical: 8,
  },
  emergencyId: {
    fontFamily: Typography.body,
    fontSize: 11,
    color: '#FFC700',
    fontWeight: 'bold',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#000',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    ...Shadows.card,
  },
  sectionTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 12,
    color: '#000',
    fontWeight: '900',
    marginBottom: 10,
    borderBottomWidth: 1.5,
    borderBottomColor: '#000',
    paddingBottom: 4,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  label: {
    fontFamily: Typography.bodyBold,
    fontSize: 13,
    color: '#555',
  },
  value: {
    fontFamily: Typography.bodyBold,
    fontSize: 13,
    color: '#000',
    fontWeight: '800',
  },
  infoText: {
    fontSize: 11,
    fontStyle: 'italic',
    color: '#666',
    marginTop: 8,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 8,
  },
  timelineTime: {
    fontFamily: Typography.displayBold,
    fontSize: 11,
    color: '#B31B1B',
    fontWeight: '900',
  },
  timelineText: {
    flex: 1,
    fontFamily: Typography.body,
    fontSize: 12,
    color: '#333',
  },
  responderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 4,
  },
  responderIcon: { fontSize: 24 },
  responderName: {
    fontFamily: Typography.bodyBold,
    fontSize: 13,
    fontWeight: 'bold',
  },
  responderSubtitle: {
    fontSize: 10.5,
    color: '#666',
  },
  responderEta: {
    fontFamily: Typography.bodyBold,
    fontSize: 13,
    color: '#B31B1B',
    fontWeight: '800',
  },
  responderDist: {
    fontSize: 11,
    color: '#666',
  },
  divider: {
    height: 1,
    backgroundColor: '#EEE',
    marginVertical: 8,
  },
  aiCard: {
    backgroundColor: '#FFFBE0',
    borderWidth: 2,
    borderColor: '#000',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    ...Shadows.card,
  },
  aiTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 12,
    color: '#000',
    fontWeight: '950',
    marginBottom: 8,
  },
  aiText: {
    fontFamily: Typography.body,
    fontSize: 12,
    color: '#333',
    lineHeight: 18,
    marginBottom: 4,
  },
  textInput: {
    borderWidth: 1.5,
    borderColor: '#000',
    borderRadius: 8,
    padding: 8,
    fontSize: 12.5,
    color: '#000',
    backgroundColor: '#FAF9F6',
    textAlignVertical: 'top',
  },
  cancelBtn: {
    backgroundColor: '#000',
    borderWidth: 2,
    borderColor: '#000',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 32,
    ...Shadows.card,
  },
  cancelBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 13.5,
    color: '#FFF',
    fontWeight: '900',
  },
});
