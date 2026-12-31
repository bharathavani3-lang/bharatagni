// ─────────────────────────────────────────────
//  BharatAgni – Highway Stay & Accommodations (Real Supabase Partners)
// ─────────────────────────────────────────────

import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Linking, Image
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing, Shadows, Radius } from '../../theme';
import { AppHeader } from '../../components';
import { fetchRegisteredPartners } from '../../services/partners';

export default function StayScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [stays, setStays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadStays = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchRegisteredPartners(['accommodation', 'hotel']);
      setStays(list);
    } catch (e) {
      setError(e.message || 'Unable to load accommodations.');
      setStays([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStays();
  }, []);

  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: Colors.offWhite }}>
      <AppHeader
        title="Rest Stops & Stay"
        onBack={() => navigation.goBack()}
        gradColors={Colors.gradDark}
      />

      <FlatList
        data={stays}
        keyExtractor={(item) => item.uid}
        refreshing={loading}
        onRefresh={loadStays}
        ListHeaderComponent={
          <Text style={styles.nearbyLabel}>
            {stays.length > 0
              ? `${stays.length} registered stay partner${stays.length === 1 ? '' : 's'}`
              : 'Real registered highway stays & accommodations'}
          </Text>
        }
        renderItem={({ item }) => (
          <View style={styles.stayCard}>
            <View style={styles.headerRow}>
              <View style={styles.avatar}>
                <Image
                  source={item.locationPhoto ? { uri: item.locationPhoto } : require('../../assets/hotel_icon.png')}
                  style={{ width: '100%', height: '100%' }}
                  resizeMode="cover"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.meta}>{item.address || item.meta}</Text>
              </View>
              {item.price > 0 ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>₹{item.price}/night</Text>
                </View>
              ) : null}
            </View>

            <View style={styles.divider} />

            <View style={styles.footerRow}>
              {item.phone ? (
                <TouchableOpacity onPress={() => Linking.openURL(`tel:${item.phone}`)}>
                  <Text style={styles.distanceText}>📞 {item.phone}</Text>
                </TouchableOpacity>
              ) : (
                <Text style={styles.distanceText}>Verified Partner</Text>
              )}
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: Colors.dark }]}
                onPress={() => navigation.navigate('BookingConfirm', {
                  type: 'accommodation',
                  partnerId: item.uid,
                  name: item.name,
                  cost: item.price || 0,
                })}
              >
                <Text style={styles.actionBtnText}>REQUEST STAY</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator size="large" color={Colors.dark} style={{ marginTop: 48 }} />
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>
                {error ? 'Unable to load stays' : 'No accommodations registered yet'}
              </Text>
              <Text style={styles.emptySub}>
                {error || 'Only real signed-up hotel and stay partners appear here. Pull down to refresh.'}
              </Text>
              <TouchableOpacity style={styles.retryBtn} onPress={loadStays}>
                <Text style={styles.retryText}>RETRY</Text>
              </TouchableOpacity>
            </View>
          )
        }
        contentContainerStyle={{ paddingVertical: 8, paddingBottom: 40, flexGrow: 1 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  nearbyLabel: { paddingHorizontal: Spacing.lg, paddingVertical: 8, fontSize: 12, color: Colors.muted, fontFamily: Typography.bodyMedium },
  stayCard: { backgroundColor: Colors.white, borderRadius: 16, padding: Spacing.md, marginHorizontal: Spacing.md, marginBottom: 10, borderWidth: 1.5, borderColor: '#000', ...Shadows.card },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 52, height: 52, borderRadius: 14, backgroundColor: '#FFFBE0', borderWidth: 1.5, borderColor: '#000000', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: Typography.displayBold, fontSize: 14, color: Colors.dark, fontWeight: '800' },
  meta: { fontFamily: Typography.body, fontSize: 11, color: Colors.muted, marginTop: 2, lineHeight: 15 },
  badge: { backgroundColor: '#E0F2F1', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { fontFamily: Typography.bodyBold, fontSize: 10, color: Colors.green2, fontWeight: '700' },
  divider: { height: 1, backgroundColor: '#EEE', marginVertical: Spacing.md },
  footerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  distanceText: { fontFamily: Typography.bodyMedium, fontSize: 11.5, color: Colors.dark },
  actionBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10 },
  actionBtnText: { fontFamily: Typography.displayBold, fontSize: 10.5, color: Colors.white, fontWeight: 'bold' },
  emptyCard: { margin: Spacing.lg, backgroundColor: '#FFFBE0', borderWidth: 2, borderColor: '#000', borderRadius: Radius.lg, padding: Spacing.xl, alignItems: 'center', ...Shadows.card },
  emptyTitle: { fontFamily: Typography.displayBold, fontSize: 15, fontWeight: '900', color: '#000', textAlign: 'center' },
  emptySub: { fontFamily: Typography.body, fontSize: 12, color: '#444', textAlign: 'center', marginTop: 6, lineHeight: 17 },
  retryBtn: { marginTop: 14, backgroundColor: '#000', paddingHorizontal: 18, paddingVertical: 9, borderRadius: Radius.sm },
  retryText: { fontFamily: Typography.displayBold, fontSize: 11, fontWeight: '900', color: '#FFC700' },
});
