// ─────────────────────────────────────────────
//  BharatAgni – Dynamic Service Directory (Customer)
// ─────────────────────────────────────────────

import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Linking
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Shadows } from '../../theme';
import { AppHeader } from '../../components';

const MOCK_DATA = {
  fuel: [
    { id: 'f1', name: 'HP Express Highway Depot', meta: 'Petrol · Diesel · CNG · EV Charging · 24h Food Plaza', distance: '1.8 km', eta: '4', phone: '+919999911111' },
    { id: 'f2', name: 'Indian Oil Highway Station', meta: 'Petrol · Diesel · Nitrogen Air · Clean Washrooms', distance: '4.5 km', eta: '8', phone: '+919999922222' },
    { id: 'f3', name: 'Bharat Petroleum Oasis', meta: 'Petrol · Diesel · Heavy Vehicle Bay · AC Rest Area', distance: '9.2 km', eta: '16', phone: '+919999933333' },
  ],
  pharmacy: [
    { id: 'p1', name: 'Apollo Pharmacy 24/7', meta: 'Emergency Medicines · First Aid Kits · Oxygen Cylinders', distance: '2.3 km', eta: '5', phone: '104' },
    { id: 'p2', name: 'MedPlus Highway Dispensary', meta: '24-hour delivery · Critical care support · General meds', distance: '5.1 km', eta: '9', phone: '104' },
    { id: 'p3', name: 'Government Medical Outpost', meta: 'Free emergency supplies · Anti-venom · Ambulance link', distance: '8.7 km', eta: '15', phone: '104' },
  ],
  atm: [
    { id: 'a1', name: 'SBI 24h Secure ATM', meta: 'Cash Dispenser · Guarded 24/7 · Cash Deposit', distance: '0.8 km', eta: '2', phone: '1800112211' },
    { id: 'a2', name: 'HDFC Bank Highway ATM', meta: 'Guarded cabin · Multi-card cash withdrawal', distance: '3.6 km', eta: '7', phone: '18602676161' },
    { id: 'a3', name: 'ICICI Bank Express ATM', meta: 'Active cash dispenser · Safe parking zone', distance: '7.4 km', eta: '12', phone: '18001038181' },
  ],
  fire: [
    { id: 'fd1', name: 'NH-44 Sector 5 Fire Station', meta: '4 Response Engines · Hazmat Unit · Search & Rescue Crew', distance: '3.9 km', eta: '6', phone: '101' },
    { id: 'fd2', name: 'Highway Emergency Fire Tender', meta: 'Rapid deployment unit · Foam & water extinguisher', distance: '6.2 km', eta: '10', phone: '101' },
  ],
  security: [
    { id: 's1', name: 'NH-44 Highway Patrol Unit 4', meta: 'Active Police Cruiser · 2 Officers · Emergency Assist', distance: '2.1 km', eta: '4', phone: '100' },
    { id: 's2', name: 'Civilian Highway Vigilance Post', meta: 'Vetted guards · SOS Communication Node · Guarded stop', distance: '5.4 km', eta: '9', phone: '100' },
  ],
};

const HEADERS = {
  fuel: { title: '⛽ Fuel Stations', color: Colors.gradSaffron },
  pharmacy: { title: '💊 24/7 Pharmacy', color: Colors.gradGreen },
  atm: { title: '💰 Highway ATMs', color: Colors.gradBlue },
  fire: { title: '🚒 Fire Outposts', color: Colors.gradRed },
  security: { title: '🛡️ Highway Security', color: Colors.gradDark },
};

export default function DirectoryScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const { serviceType } = route?.params || { serviceType: 'fuel' };
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await new Promise(r => setTimeout(r, 600)); // simulate fetching
      setItems(MOCK_DATA[serviceType] || []);
      setLoading(false);
    })();
  }, [serviceType]);

  const config = HEADERS[serviceType] || { title: 'Services Directory', color: Colors.gradSaffron };

  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: '#FFC700' }}>
      <AppHeader
        title={config.title}
        onBack={() => navigation.goBack()}
        gradColors={config.color}
      />
      
      {loading ? (
        <ActivityIndicator size="large" color="#000" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={
            <Text style={styles.nearbyLabel}>Nearest vetted {serviceType} nodes on your highway route</Text>
          }
          renderItem={({ item }) => (
            <View style={styles.brutalistCard}>
              <View style={styles.brutalistCardHeader}>
                <Text style={styles.brutalistCardHeaderTitle}>{item.name.toUpperCase()}</Text>
              </View>
              <View style={styles.brutalistCardBody}>
                <Text style={styles.meta}>{item.meta}</Text>
                
                <View style={styles.infoRow}>
                  <Text style={styles.distanceText}>📍 {item.distance} · approx {item.eta} mins away</Text>
                </View>

                <View style={styles.actionRow}>
                  <TouchableOpacity style={styles.callBtn} onPress={() => Linking.openURL(`tel:${item.phone}`)}>
                    <Text style={styles.callBtnText}>📞 CALL SUPPORT</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.callBtn, { backgroundColor: '#FFFFFF' }]} 
                    onPress={() => Linking.openURL(`https://maps.google.com/?q=${item.name}`)}
                  >
                    <Text style={[styles.callBtnText, { color: '#000000' }]}>📍 DIRECTIONS</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}
          contentContainerStyle={{ paddingVertical: 12, paddingHorizontal: 16, paddingBottom: 40 }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  nearbyLabel: { 
    fontSize: 11, 
    color: '#000000', 
    fontFamily: Typography.displayBold,
    fontWeight: 'bold',
    marginBottom: 12,
    marginHorizontal: 4,
    textTransform: 'uppercase',
  },
  brutalistCard: {
    marginBottom: 14,
    ...Shadows.card,
  },
  brutalistCardHeader: {
    backgroundColor: '#FFFBE0',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  brutalistCardHeaderTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 10.5,
    color: '#000000',
    fontWeight: '950',
    letterSpacing: 0.5,
  },
  brutalistCardBody: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderTopWidth: 0,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    padding: 14,
  },
  meta: { 
    fontFamily: Typography.body, 
    fontSize: 12, 
    color: '#333333', 
    lineHeight: 16,
  },
  infoRow: {
    marginTop: 8,
    marginBottom: 4,
  },
  distanceText: { 
    fontFamily: Typography.displayBold, 
    fontSize: 9.5, 
    color: '#555555',
    fontWeight: 'bold',
  },
  actionRow: { 
    flexDirection: 'row', 
    gap: 8,
    marginTop: 10,
  },
  callBtn: { 
    flex: 1, 
    backgroundColor: '#E6DDBA', 
    paddingVertical: 10, 
    borderRadius: 4, 
    borderWidth: 1.5,
    borderColor: '#000000',
    alignItems: 'center', 
    justifyContent: 'center',
  },
  callBtnText: { 
    fontFamily: Typography.displayBold, 
    fontSize: 10.5, 
    color: '#000000', 
    fontWeight: '900',
  }
});
