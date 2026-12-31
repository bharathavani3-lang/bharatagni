// ─────────────────────────────────────────────
//  BharatAgni – Garage Selection Screen (Real Supabase Partners)
// ─────────────────────────────────────────────

import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing, Shadows, Radius } from '../../theme';
import { AppHeader, PartnerCard } from '../../components';
import { fetchRegisteredPartners } from '../../services/partners';
import { checkIsOnline } from '../../services/regionAndOffline';

export default function GarageScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isOffline, setIsOffline] = useState(false);

  const loadPartners = async () => {
    setLoading(true);
    setError(null);
    const online = await checkIsOnline();
    setIsOffline(!online);
    try {
      const list = await fetchRegisteredPartners([
        'garage', 'garage_mechanic', 'towing', 'roadside_assistance',
      ]);
      setPartners(list);
    } catch (e) {
      setError(online ? (e.message || 'Unable to load garage partners.') : 'No internet — showing saved garages.');
      setPartners([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPartners();
  }, []);

  const handleBook = (partner) => {
    navigation.navigate('BookingConfirm', {
      type: 'garage',
      partnerId: partner.uid,
      name: partner.name,
      partnerPhone: partner.phone || '',
      cost: partner.baseRate || 0,
    });
  };

  const handleOfflineQuickBook = () => {
    navigation.navigate('BookingConfirm', {
      type: 'garage',
      partnerId: null,
      name: 'Roadside Garage & Towing Request',
      partnerPhone: '',
      cost: 0,
      offlinePreferred: true,
    });
  };

  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: Colors.offWhite }}>
      <AppHeader
        title="Garage & Mechanics"
        onBack={() => navigation.goBack()}
        gradColors={Colors.gradSaffron}
      />
      <FlatList
        data={partners}
        keyExtractor={(item) => item.uid}
        refreshing={loading}
        onRefresh={loadPartners}
        ListHeaderComponent={
          <View style={{ paddingHorizontal: Spacing.lg, paddingTop: 10 }}>
            {isOffline && (
              <View style={styles.offlineBanner}>
                <Text style={styles.offlineBannerTitle}>OFFLINE MODE — BOOKING ENABLED</Text>
                <Text style={styles.offlineBannerSub}>
                  You can still book a garage service without internet. Your GPS request is saved locally and auto-sends when back online.
                </Text>
                <TouchableOpacity style={styles.offlineBookBtn} onPress={handleOfflineQuickBook}>
                  <Text style={styles.offlineBookText}>BOOK GARAGE SERVICE OFFLINE</Text>
                </TouchableOpacity>
              </View>
            )}
            <Text style={styles.nearbyLabel}>
              {partners.length > 0
                ? `${partners.length} ${isOffline ? 'saved' : 'verified'} garage partner${partners.length === 1 ? '' : 's'}`
                : isOffline
                  ? 'Saved garage partners (offline)'
                  : 'Real registered garage & towing partners'}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <PartnerCard
            name={item.name}
            meta={item.meta}
            rating={item.rating || 0}
            eta={null}
            cost={item.baseRate}
            avatarIcon={require('../../assets/garage_icon.png')}
            avatarColor="#FFFBE0"
            onBook={() => handleBook(item)}
          />
        )}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator size="large" color={Colors.saffron} style={{ marginTop: 48 }} />
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>
                {isOffline ? 'Book Roadside Garage Offline' : error ? 'Unable to load partners' : 'No garage partners registered yet'}
              </Text>
              <Text style={styles.emptySub}>
                {isOffline
                  ? 'Even without internet, you can submit a GPS-tagged garage request. It queues locally and auto-syncs once online.'
                  : error || 'Only real signed-up and registered garage partners appear here. You can still place a general garage request.'}
              </Text>
              <TouchableOpacity style={styles.offlineBookBtn} onPress={handleOfflineQuickBook}>
                <Text style={styles.offlineBookText}>BOOK GARAGE SERVICE NOW</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.retryBtn} onPress={loadPartners}>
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
  offlineBanner: { backgroundColor: '#FFF7ED', borderWidth: 2, borderColor: '#EA580C', borderRadius: Radius.md, padding: 14, marginBottom: 10 },
  offlineBannerTitle: { fontFamily: Typography.displayBold, fontSize: 12, fontWeight: '900', color: '#9A3412', marginBottom: 4 },
  offlineBannerSub: { fontFamily: Typography.body, fontSize: 11.5, color: '#7C2D12', lineHeight: 16, marginBottom: 10 },
  offlineBookBtn: { marginTop: 6, backgroundColor: '#000', paddingHorizontal: 18, paddingVertical: 11, borderRadius: Radius.sm, alignItems: 'center', width: '100%' },
  offlineBookText: { fontFamily: Typography.displayBold, fontSize: 11.5, fontWeight: '900', color: '#FFC700', letterSpacing: 0.4 },
  nearbyLabel: { paddingVertical: 8, fontSize: 12, color: Colors.muted, fontFamily: Typography.bodyMedium },
  emptyCard: { margin: Spacing.lg, backgroundColor: '#FFFBE0', borderWidth: 2, borderColor: '#000', borderRadius: Radius.lg, padding: Spacing.xl, alignItems: 'center', ...Shadows.card },
  emptyTitle: { fontFamily: Typography.displayBold, fontSize: 15, fontWeight: '900', color: '#000', textAlign: 'center' },
  emptySub: { fontFamily: Typography.body, fontSize: 12, color: '#444', textAlign: 'center', marginTop: 6, marginBottom: 10, lineHeight: 17 },
  retryBtn: { marginTop: 10, borderWidth: 1.5, borderColor: '#000', backgroundColor: '#FFF', paddingHorizontal: 18, paddingVertical: 8, borderRadius: Radius.sm },
  retryText: { fontFamily: Typography.displayBold, fontSize: 11, fontWeight: '900', color: '#000' },
});
