// ─────────────────────────────────────────────
//  BharatAgni – Active Investigation Screen (Neo-brutalist UI)
// ─────────────────────────────────────────────

import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, Alert, StatusBar, KeyboardAvoidingView,
  Platform, ActivityIndicator
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing, Shadows, Radius } from '../../theme';

export default function ActiveInvestigationScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const { incident } = route?.params || {};

  const [status, setStatus] = useState(incident?.status || 'INVESTIGATING');
  const [notes, setNotes] = useState('');
  const [gpsLocation, setGpsLocation] = useState({ latitude: 28.8159, longitude: 77.2090 });
  const [loading, setLoading] = useState(false);

  const handleUpdateStatus = (newStatus) => {
    setStatus(newStatus);
    Alert.alert('Status Updated', `Case telemetry set to: ${newStatus}`);
  };

  const handleResolveCase = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      Alert.alert('Case Resolved', 'Investigation log closed. Dispatched unit marked as available.', [
        { text: 'RETURN TO HOME', onPress: () => navigation.navigate('PoliceDashboard') }
      ]);
    }, 800);
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

      <View style={{ flex: 1, paddingTop: insets.top }}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backArrowBtn} onPress={() => navigation.goBack()}>
            <Text style={{ fontSize: 20, color: '#000000', fontWeight: 'bold' }}>←</Text>
          </TouchableOpacity>
          <Text style={styles.logoText}>CASE TELEMETRY</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{status}</Text>
          </View>
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          
          {/* Metadata Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>📂 CASE SUMMARY: {incident?.id || 'REF-992'}</Text>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>INCIDENT TYPE:</Text>
              <Text style={styles.infoValue}>{incident?.type || 'HIGHWAY SAFETY ALARM'}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>CIVILIAN REPORTER:</Text>
              <Text style={styles.infoValue}>{incident?.citizen || 'Anonymous'}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>COORDINATES ADDR:</Text>
              <Text style={styles.infoValue}>{incident?.location || 'NH-44 Hyderabad–Nagpur Highway'}</Text>
            </View>
            {incident?.details && (
              <View style={{ marginTop: 8, padding: 8, backgroundColor: '#FFFEEA', borderRadius: 4, borderWidth: 1, borderColor: '#000' }}>
                <Text style={{ fontFamily: Typography.body, fontSize: 11, color: '#333' }}>"{incident.details}"</Text>
              </View>
            )}
          </View>

          {/* Map view */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>📍 ROUTE TELEMETRY MAP</Text>
            <View style={styles.mapVisualContainer}>
              <MapView
                style={styles.map}
                initialRegion={{
                  latitude: gpsLocation.latitude,
                  longitude: gpsLocation.longitude,
                  latitudeDelta: 0.012,
                  longitudeDelta: 0.012,
                }}
              >
                {/* Officer Position */}
                <Marker coordinate={gpsLocation} title="Patrol Unit (You)" pinColor="blue" />
                {/* Incident Position (Offset slightly) */}
                <Marker 
                  coordinate={{ latitude: gpsLocation.latitude + 0.003, longitude: gpsLocation.longitude + 0.002 }} 
                  title="Incident Anchor" 
                  pinColor="red" 
                />
              </MapView>
            </View>
          </View>

          {/* Status Controls */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>⚡ PATROL RESPONSE STATE</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {['DISPATCHED', 'ON SCENE', 'INVESTIGATING'].map(st => {
                const isSelected = status === st;
                return (
                  <TouchableOpacity
                    key={st}
                    style={[styles.statusBtn, isSelected && styles.statusBtnSelected]}
                    onPress={() => handleUpdateStatus(st)}
                  >
                    <Text style={[styles.statusBtnText, isSelected && { color: '#FFF' }]}>{st}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Officer Investigation Log Notes */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>✏️ INVESTIGATION LOG & NOTES</Text>
            <TextInput
              style={styles.logInput}
              placeholder="Enter incident logs, witness details, vehicle descriptions..."
              placeholderTextColor="#A1887F"
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={4}
            />
          </View>

          {/* Resolve Case Action */}
          <TouchableOpacity style={styles.resolveBtn} onPress={handleResolveCase} disabled={loading}>
            {loading ? <ActivityIndicator color="#00FF66" /> : <Text style={styles.resolveBtnText}>RESOLVE & CLOSE CASE ✓</Text>}
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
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
  backArrowBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    fontFamily: Typography.displayBold,
    fontSize: Typography.sizes.base,
    color: '#000000',
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  badge: {
    backgroundColor: '#000000',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  badgeText: {
    color: '#FFC700',
    fontFamily: Typography.displayBold,
    fontSize: 9,
    fontWeight: 'bold',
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
    marginTop: Spacing.md,
    ...Shadows.card,
  },
  cardTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 10.5,
    color: '#000000',
    fontWeight: '900',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  infoLabel: {
    fontFamily: Typography.bodyBold,
    fontSize: 11,
    color: '#CC4A00',
    width: 130,
    fontWeight: 'bold',
  },
  infoValue: {
    fontFamily: Typography.body,
    fontSize: 11,
    color: '#000',
    flex: 1,
  },
  mapVisualContainer: {
    height: 160,
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.md,
    overflow: 'hidden',
  },
  map: {
    width: '100%',
    height: '100%',
  },
  statusBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: '#000',
    borderRadius: Radius.sm,
    backgroundColor: '#FFF',
    paddingVertical: 8,
    alignItems: 'center',
  },
  statusBtnSelected: {
    backgroundColor: '#000',
  },
  statusBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 8.5,
    color: '#000',
    fontWeight: 'bold',
  },
  logInput: {
    borderWidth: 1.5,
    borderColor: '#000',
    borderRadius: Radius.sm,
    backgroundColor: '#FFF',
    padding: 10,
    height: 80,
    textAlignVertical: 'top',
    fontSize: 12,
    fontFamily: Typography.body,
  },
  resolveBtn: {
    backgroundColor: '#000000',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: Radius.full,
    paddingVertical: 14,
    alignItems: 'center',
    marginVertical: Spacing.md,
    ...Shadows.card,
  },
  resolveBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 11.5,
    color: '#00FF66',
    fontWeight: '900',
  },
});
