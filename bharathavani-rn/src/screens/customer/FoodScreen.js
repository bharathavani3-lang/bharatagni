// ─────────────────────────────────────────────
//  BharatAgni – Highway Food & Dhaba Screen (Customer)
// ─────────────────────────────────────────────

import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Linking, Image
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing, Shadows } from '../../theme';
import { AppHeader } from '../../components';

export default function FoodScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [dhabas, setDhabas] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await new Promise(r => setTimeout(r, 600)); // simulate fetching
      setDhabas(MOCK_DHABAS);
      setLoading(false);
    })();
  }, []);

  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: Colors.offWhite }}>
      <AppHeader
        title="Restaurant & Food"
        onBack={() => navigation.goBack()}
        gradColors={Colors.gradSaffron}
      />
      
      {loading ? (
        <ActivityIndicator size="large" color={Colors.saffron} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={dhabas}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={
            <Text style={styles.nearbyLabel}>Dhabas certified for safety, hygiene & clean washrooms</Text>
          }
          renderItem={({ item }) => (
            <View style={styles.foodCard}>
              <View style={styles.headerRow}>
                <View style={styles.avatar}>
                  <Image source={require('../../assets/restaurant_icon.png')} style={{ width: 28, height: 28 }} resizeMode="contain" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={styles.meta}>{item.meta}</Text>
                </View>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>⭐ {item.rating}</Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.footerRow}>
                <Text style={styles.distanceText}>📍 {item.distance} · {item.eta} mins en-route</Text>
                <TouchableOpacity 
                  style={styles.actionBtn} 
                  onPress={() => navigation.navigate('BookingConfirm', { type: 'food', name: item.name, cost: 250 })}
                >
                  <Text style={styles.actionBtnText}>BOOK TABLE</Text>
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

const MOCK_DHABAS = [
  { id: 'f1', name: 'Shiva International Highway Dhaba', meta: 'Pure Veg · North Indian · Safe Parking · AC Hall', rating: '4.8', distance: '1.4 km', eta: '5' },
  { id: 'f2', name: 'NH-44 Food Plaza & Refreshments', meta: 'Fast Food · South Indian · Clean Washrooms · Charging Hub', rating: '4.6', distance: '4.2 km', eta: '9' },
  { id: 'f3', name: 'Sardarji Family Dhaba', meta: 'Dhaba Style · Tandoori Spec. · Family Section', rating: '4.7', distance: '8.5 km', eta: '15' },
];

const styles = StyleSheet.create({
  nearbyLabel: { paddingHorizontal: Spacing.lg, paddingVertical: 8, fontSize: 12, color: Colors.muted, fontFamily: Typography.bodyMedium },
  foodCard: { backgroundColor: Colors.white, borderRadius: 16, padding: Spacing.md, marginHorizontal: Spacing.md, marginBottom: 10, ...Shadows.card },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#FFF3E0', alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: Typography.displayBold, fontSize: 14, color: Colors.dark, fontWeight: '800' },
  meta: { fontFamily: Typography.body, fontSize: 11, color: Colors.muted, marginTop: 2, lineHeight: 15 },
  badge: { backgroundColor: '#FFF3E0', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { fontFamily: Typography.bodyBold, fontSize: 10, color: Colors.saffron, fontWeight: '700' },
  divider: { height: 1, backgroundColor: '#EEE', marginVertical: Spacing.md },
  footerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  distanceText: { fontFamily: Typography.bodyMedium, fontSize: 11, color: Colors.muted },
  actionBtn: { backgroundColor: Colors.saffron, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10 },
  actionBtnText: { fontFamily: Typography.displayBold, fontSize: 10.5, color: Colors.white, fontWeight: 'bold' }
});
