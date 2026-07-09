// ─────────────────────────────────────────────
//  BharatAgni – Highway Stay & Rest Accommodations Screen (Customer)
// ─────────────────────────────────────────────

import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Linking, Image
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing, Shadows } from '../../theme';
import { AppHeader } from '../../components';

export default function StayScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [stays, setStays] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await new Promise(r => setTimeout(r, 600)); // simulate fetching
      setStays(MOCK_STAYS);
      setLoading(false);
    })();
  }, []);

  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: Colors.offWhite }}>
      <AppHeader
        title="Rest Stops & Stay"
        onBack={() => navigation.goBack()}
        gradColors={Colors.gradDark}
      />
      
      {loading ? (
        <ActivityIndicator size="large" color={Colors.dark} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={stays}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={
            <Text style={styles.nearbyLabel}>Secure, vetted highway accommodations with CCTV and secure parking</Text>
          }
          renderItem={({ item }) => (
            <View style={styles.stayCard}>
              <View style={styles.headerRow}>
                <View style={styles.avatar}>
                  <Image source={require('../../assets/hotel_icon.png')} style={{ width: 28, height: 28 }} resizeMode="contain" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={styles.meta}>{item.meta}</Text>
                </View>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>₹{item.price}/night</Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.footerRow}>
                <Text style={styles.distanceText}>📍 {item.distance} · Verified Stay Node</Text>
                <TouchableOpacity 
                  style={[styles.actionBtn, { backgroundColor: Colors.dark }]} 
                  onPress={() => navigation.navigate('BookingConfirm', { type: 'stay', name: item.name, cost: item.price })}
                >
                  <Text style={styles.actionBtnText}>BOOK ROOM</Text>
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

const MOCK_STAYS = [
  { id: 's1', name: 'NH-44 Highway Transit Inn', meta: 'CCTV Security · Clean Bedding · Verified Staff · 24h Hot Water', price: 1450, distance: '2.8 km' },
  { id: 's2', name: 'SafeStay Plaza & Rest Stop', meta: 'Secure Gated Parking · AC Rooms · Breakfast Included', price: 1800, distance: '6.4 km' },
  { id: 's3', name: 'Highway Rest Hub Motel', meta: 'Budget Rooms · Truck Stop Adjacent · Lounge Area', price: 950, distance: '11.5 km' },
];

const styles = StyleSheet.create({
  nearbyLabel: { paddingHorizontal: Spacing.lg, paddingVertical: 8, fontSize: 12, color: Colors.muted, fontFamily: Typography.bodyMedium },
  stayCard: { backgroundColor: Colors.white, borderRadius: 16, padding: Spacing.md, marginHorizontal: Spacing.md, marginBottom: 10, ...Shadows.card },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#E0F2F1', alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: Typography.displayBold, fontSize: 14, color: Colors.dark, fontWeight: '800' },
  meta: { fontFamily: Typography.body, fontSize: 11, color: Colors.muted, marginTop: 2, lineHeight: 15 },
  badge: { backgroundColor: '#E0F2F1', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { fontFamily: Typography.bodyBold, fontSize: 10, color: Colors.green2, fontWeight: '700' },
  divider: { height: 1, backgroundColor: '#EEE', marginVertical: Spacing.md },
  footerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  distanceText: { fontFamily: Typography.bodyMedium, fontSize: 11, color: Colors.muted },
  actionBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10 },
  actionBtnText: { fontFamily: Typography.displayBold, fontSize: 10.5, color: Colors.white, fontWeight: 'bold' }
});
