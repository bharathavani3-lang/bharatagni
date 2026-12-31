// ─────────────────────────────────────────────
//  BharatAgni – Dynamic Service Directory (Real Partners + Official IN Helplines)
// ─────────────────────────────────────────────

import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Linking
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Shadows, Spacing, Radius } from '../../theme';
import { AppHeader } from '../../components';
import { fetchRegisteredPartners } from '../../services/partners';

const OFFICIAL_HELPLINES = [
  { id: 'hl-112', name: 'National Emergency Response', meta: 'All-in-one India emergency dispatch (24×7)', phone: '112' },
  { id: 'hl-108', name: 'Emergency Ambulance (108)', meta: 'Free emergency medical transport across India', phone: '108' },
  { id: 'hl-102', name: 'Ambulance Helpline (102)', meta: 'National medical & maternal ambulance line', phone: '102' },
  { id: 'hl-104', name: 'Health Helpline (104)', meta: '24×7 medical advice & pharmacy guidance', phone: '104' },
  { id: 'hl-1033', name: 'National Highway Helpline', meta: 'NHAI 24×7 roadside assistance across highways', phone: '1033' },
  { id: 'hl-1091', name: 'Women Helpline', meta: '24×7 national safety helpline', phone: '1091' },
];

const TYPE_MAP = {
  fuel: ['fuel', 'fuel_delivery', 'ev_charging', 'ev_charge', 'mobile_fuel_ev'],
  pharmacy: ['pharmacy'],
  atm: ['atm'],
  security: ['security', 'roadside_assistance'],
};

const HEADERS = {
  fuel: { title: 'Fuel & EV Hubs', color: Colors.gradSaffron },
  pharmacy: { title: '24/7 Pharmacy', color: Colors.gradGreen },
  atm: { title: 'Highway ATMs', color: Colors.gradBlue },
  security: { title: 'Safety Shield', color: Colors.gradDark },
  helplines: { title: 'Official Helplines', color: Colors.gradRed },
};

export default function DirectoryScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const serviceType = route?.params?.serviceType || 'helplines';
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const headerInfo = HEADERS[serviceType] || HEADERS.helplines;

  const loadDirectory = async () => {
    setLoading(true);
    setError(null);
    if (serviceType === 'helplines') {
      setItems(OFFICIAL_HELPLINES);
      setLoading(false);
      return;
    }
    try {
      const types = TYPE_MAP[serviceType] || [];
      const partners = await fetchRegisteredPartners(types);
      setItems(partners);
    } catch (e) {
      setError(e.message || 'Unable to load directory.');
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDirectory();
  }, [serviceType]);

  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: Colors.offWhite }}>
      <AppHeader
        title={headerInfo.title}
        onBack={() => navigation.goBack()}
        gradColors={headerInfo.color}
      />

      <FlatList
        data={items}
        keyExtractor={(item) => item.id || item.uid}
        refreshing={loading}
        onRefresh={loadDirectory}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.meta}>{item.address || item.meta}</Text>
            </View>
            {item.phone ? (
              <TouchableOpacity
                style={styles.callBtn}
                onPress={() => Linking.openURL(`tel:${item.phone}`)}
              >
                <Text style={styles.callBtnText}>📞 {item.phone}</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        )}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator size="large" color={Colors.saffron} style={{ marginTop: 48 }} />
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>
                {error ? 'Unable to load directory' : 'No partners registered in this category yet'}
              </Text>
              <Text style={styles.emptySub}>
                {error || 'Only real signed-up partners appear here. For emergencies, call 112 or 1033.'}
              </Text>
              <TouchableOpacity style={styles.retryBtn} onPress={() => Linking.openURL('tel:112')}>
                <Text style={styles.retryText}>CALL 112</Text>
              </TouchableOpacity>
            </View>
          )
        }
        contentContainerStyle={{ padding: Spacing.md, gap: 10, flexGrow: 1 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.white,
    borderWidth: 1.5,
    borderColor: '#000',
    borderRadius: Radius.md,
    padding: Spacing.md,
    ...Shadows.card,
  },
  name: { fontFamily: Typography.displayBold, fontSize: 13.5, fontWeight: '800', color: '#000' },
  meta: { fontFamily: Typography.body, fontSize: 11, color: '#555', marginTop: 2, lineHeight: 15 },
  callBtn: {
    backgroundColor: '#000',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.sm,
  },
  callBtnText: { fontFamily: Typography.displayBold, fontSize: 11, color: '#FFC700', fontWeight: '900' },
  emptyCard: { marginTop: 20, backgroundColor: '#FFFBE0', borderWidth: 2, borderColor: '#000', borderRadius: Radius.lg, padding: Spacing.xl, alignItems: 'center', ...Shadows.card },
  emptyTitle: { fontFamily: Typography.displayBold, fontSize: 14.5, fontWeight: '900', color: '#000', textAlign: 'center' },
  emptySub: { fontFamily: Typography.body, fontSize: 12, color: '#444', textAlign: 'center', marginTop: 6, lineHeight: 17 },
  retryBtn: { marginTop: 14, backgroundColor: '#B31B1B', paddingHorizontal: 20, paddingVertical: 10, borderRadius: Radius.sm },
  retryText: { fontFamily: Typography.displayBold, fontSize: 11.5, fontWeight: '900', color: '#FFFFFF' },
});
