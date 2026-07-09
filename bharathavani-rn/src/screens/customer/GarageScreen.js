// ─────────────────────────────────────────────
//  BharatAgni – Garage Selection Screen (Customer)
// ─────────────────────────────────────────────

import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, ActivityIndicator
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing } from '../../theme';
import { AppHeader, PartnerCard } from '../../components';
import { createBooking } from '../../services/booking';
import { useAuth } from '../../hooks/useAuth';

export default function GarageScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await new Promise(r => setTimeout(r, 600)); // simulate fetching
      setPartners(MOCK_MECHANICS);
      setLoading(false);
    })();
  }, []);

  const handleBook = (partner) => {
    navigation.navigate('BookingConfirm', { type: 'garage', name: partner.name, cost: partner.baseRate });
  };

  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: Colors.offWhite }}>
      <AppHeader
        title="🔧 Garage & Mechanics"
        onBack={() => navigation.goBack()}
        gradColors={Colors.gradSaffron}
      />
      <FlatList
        data={partners}
        keyExtractor={(item) => item.uid}
        refreshing={loading}
        onRefresh={() => {}}
        ListHeaderComponent={
          <Text style={styles.nearbyLabel}>Nearby mechanics on your highway</Text>
        }
        renderItem={({ item }) => (
          <PartnerCard
            name={item.name}
            meta={item.meta}
            rating={item.rating}
            eta={item.eta}
            cost={item.baseRate}
            avatarIcon={require('../../assets/garage_icon.png')}
            avatarColor="#FFE0B2"
            onBook={() => handleBook(item)}
          />
        )}
        contentContainerStyle={{ paddingVertical: 8, paddingBottom: 40 }}
      />
      {booking && (
        <View style={styles.bookingOverlay}>
          <ActivityIndicator size="large" color={Colors.white} />
          <Text style={{ color: Colors.white, marginTop: 12, fontFamily: Typography.body }}>Creating Booking…</Text>
        </View>
      )}
    </View>
  );
}

const MOCK_MECHANICS = [
  { uid: 'm1', name: 'Raju Auto Works', meta: 'Tyres · Battery · Engine Fix', rating: 4.6, baseRate: 250, eta: 8 },
  { uid: 'm2', name: 'Highway Sahayata', meta: 'Multi-brand · Towing · AC', rating: 4.8, baseRate: 400, eta: 14 },
  { uid: 'm3', name: 'National Towing & Crane', meta: 'Flatbed · Heavy Tow · 24×7', rating: 4.2, baseRate: 700, eta: 22 },
  { uid: 'm4', name: 'NH8 Rapid Repair', meta: 'Tire Change · Battery jump', rating: 4.4, baseRate: 300, eta: 11 },
];

const styles = StyleSheet.create({
  nearbyLabel: { paddingHorizontal: Spacing.lg, paddingVertical: 8, fontSize: 12, color: Colors.muted, fontFamily: Typography.bodyMedium },
  bookingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', zIndex: 99 }
});
