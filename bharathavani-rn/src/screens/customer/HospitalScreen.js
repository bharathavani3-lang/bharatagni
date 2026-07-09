// ─────────────────────────────────────────────
//  BharatAgni – Hospital & Medical Screen (Customer)
// ─────────────────────────────────────────────

import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Linking, Image
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing, Shadows } from '../../theme';
import { AppHeader } from '../../components';

export default function HospitalScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await new Promise(r => setTimeout(r, 600)); // simulate fetching
      setHospitals(MOCK_HOSPITALS);
      setLoading(false);
    })();
  }, []);

  const handleCall = (phone) => {
    Linking.openURL(`tel:${phone}`);
  };

  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: Colors.offWhite }}>
      <AppHeader
        title="🏥 Mobile Hospital"
        onBack={() => navigation.goBack()}
        gradColors={Colors.gradRed}
      />
      
      {loading ? (
        <ActivityIndicator size="large" color={Colors.red} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={hospitals}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={
            <Text style={styles.nearbyLabel}>Nearest medical responders & trauma care on your route</Text>
          }
          renderItem={({ item }) => (
            <View style={styles.hospitalCard}>
              <View style={styles.headerRow}>
                <View style={styles.avatar}>
                  <Image source={require('../../assets/hospital_icon.png')} style={{ width: 28, height: 28 }} resizeMode="contain" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={styles.meta}>{item.meta}</Text>
                </View>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{item.distance}</Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.actionRow}>
                <TouchableOpacity style={styles.callBtn} onPress={() => handleCall(item.phone)}>
                  <Text style={styles.callBtnText}>📞 CALL ICU</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.callBtn, { backgroundColor: '#FFFBE0', borderColor: '#B31B1B', borderWidth: 1.5 }]} 
                  onPress={() => navigation.navigate('BookingConfirm', { type: 'hospital', name: item.name, cost: 500 })}
                >
                  <Text style={[styles.callBtnText, { color: '#B31B1B' }]}>🚑 DISPATCH</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.callBtn, { backgroundColor: '#E3F2FD' }]} 
                  onPress={() => Linking.openURL(`https://maps.google.com/?q=${item.name}`)}
                >
                  <Text style={[styles.callBtnText, { color: '#1976D2' }]}>📍 MAP</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          contentContainerStyle={{ paddingVertical: 8, paddingBottom: 40 }}
        />
      )}
    </View>
  );
}

const MOCK_HOSPITALS = [
  { id: 'h1', name: 'NH-44 Apollo Trauma Center', meta: '24/7 ICU · Cardiac Ambulance · Emergency Surgery', distance: '3.2 km', phone: '102' },
  { id: 'h2', name: 'Highway Care Clinic & First Aid', meta: 'General Physician · Trauma Support · Ambulance', distance: '5.8 km', phone: '112' },
  { id: 'h3', name: 'Apex Multi-speciality Hospital', meta: 'Full ICU · CT Scan · 6 Certified Trauma Ambulances', distance: '12.4 km', phone: '99999888' },
];

const styles = StyleSheet.create({
  nearbyLabel: { paddingHorizontal: Spacing.lg, paddingVertical: 8, fontSize: 12, color: Colors.muted, fontFamily: Typography.bodyMedium },
  hospitalCard: { backgroundColor: Colors.white, borderRadius: 16, padding: Spacing.md, marginHorizontal: Spacing.md, marginBottom: 10, ...Shadows.card },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#FFEBEE', alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: Typography.displayBold, fontSize: 14, color: Colors.dark, fontWeight: '800' },
  meta: { fontFamily: Typography.body, fontSize: 11, color: Colors.muted, marginTop: 2, lineHeight: 15 },
  badge: { backgroundColor: '#FFEBEE', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { fontFamily: Typography.bodyBold, fontSize: 10, color: Colors.red, fontWeight: '700' },
  divider: { height: 1, backgroundColor: '#EEE', marginVertical: Spacing.md },
  actionRow: { flexDirection: 'row', gap: 8 },
  callBtn: { flex: 1, backgroundColor: '#FFEBEE', paddingVertical: 10, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  callBtnText: { fontFamily: Typography.displayBold, fontSize: 11, color: Colors.red, fontWeight: 'bold' }
});
