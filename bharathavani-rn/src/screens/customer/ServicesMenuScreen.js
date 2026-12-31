// ─────────────────────────────────────────────
//  BharatAgni – Services Menu Screen (Customer)
// ─────────────────────────────────────────────

import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, StatusBar, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Shadows } from '../../theme';
import { AppHeader } from '../../components';

const GARAGE_ICON = require('../../assets/garage_icon.png');
const RESTAURANT_ICON = require('../../assets/restaurant_icon.png');
const HOTEL_ICON = require('../../assets/hotel_icon.png');
const HOSPITAL_ICON = require('../../assets/hospital_icon.png');
const FUEL_ICON = require('../../assets/fuel_icon.png');
const PHARMACY_ICON = require('../../assets/pharmacy_icon.png');
const SECURITY_ICON = require('../../assets/security_icon.png');
const HELPLINE_ICON = require('../../assets/helpline_icon.png');

const ALL_SERVICES = [
  { id: 'sos', label: 'Emergency SOS', icon: '🚨', iconImg: HELPLINE_ICON, screen: 'EmergencyDashboard' },
  { id: 'ambulance', label: 'Ambulance Services', icon: '🚑', iconImg: HOSPITAL_ICON, screen: 'Hospital' },
  { id: 'mob_hosp', label: 'Mobile Hospital', icon: '🏥', iconImg: HOSPITAL_ICON, screen: 'Hospital', comingSoon: true },
  { id: 'hospitals', label: 'Hospitals', icon: '🏢', iconImg: HOSPITAL_ICON, screen: 'Hospital' },
  { id: 'breakdown', label: 'Vehicle Breakdown Assistance', icon: '⚙️', iconImg: GARAGE_ICON, screen: 'Garage' },
  { id: 'towing', label: 'Towing Services', icon: '🛞', iconImg: GARAGE_ICON, screen: 'Garage' },
  { id: 'mechanic', label: 'Mechanics & Garages', icon: '🔧', iconImg: GARAGE_ICON, screen: 'Garage' },
  { id: 'fuel', label: 'Fuel Delivery', icon: '⛽', iconImg: FUEL_ICON, screen: 'Garage' },
  { id: 'ev', label: 'EV Charging Stations', icon: '⚡', iconImg: FUEL_ICON, screen: 'Garage' },
  { id: 'food', label: 'Restaurants & Food Courts', icon: '🍴', iconImg: RESTAURANT_ICON, screen: 'Food' },
  { id: 'stay', label: 'Accommodation & Rest Stops', icon: '🏨', iconImg: HOTEL_ICON, screen: 'Stay' },
  { id: 'pharmacy', label: 'Pharmacy', icon: '💊', iconImg: PHARMACY_ICON, screen: 'Hospital' },
  { id: 'safety', label: 'Safety Shield', icon: '🛡️', iconImg: SECURITY_ICON, screen: 'Directory' },
  { id: 'tyre', label: 'Tyre Repair', icon: '🛞', iconImg: GARAGE_ICON, screen: 'Garage' },
  { id: 'battery', label: 'Battery Jump Start', icon: '🔋', iconImg: GARAGE_ICON, screen: 'Garage' },
  { id: 'recovery', label: 'Vehicle Recovery', icon: '🚜', iconImg: GARAGE_ICON, screen: 'Garage' },
  { id: 'roadside', label: 'Roadside Assistance', icon: '🛣️', iconImg: GARAGE_ICON, screen: 'Garage' },
];

export default function ServicesMenuScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredServices = ALL_SERVICES.filter(service =>
    service.label.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleServicePress = (service) => {
    if (service.screen) {
      navigation.navigate(service.screen);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <AppHeader
        title="💼 Services Menu"
        onBack={() => navigation.goBack()}
        gradColors={Colors.gradSaffron}
      />

      {/* Search Input */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search services..."
          placeholderTextColor={Colors.muted}
          value={searchQuery}
          onChangeText={setSearchQuery}
          clearButtonMode="while-editing"
        />
      </View>

      {/* Services List */}
      <FlatList
        data={filteredServices}
        keyExtractor={(item) => item.id}
        numColumns={2}
        contentContainerStyle={styles.listContent}
        columnWrapperStyle={styles.columnWrapper}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.card, Shadows.card]}
            onPress={() => handleServicePress(item)}
            activeOpacity={0.7}
          >
            {item.iconImg ? (
              <View style={{ width: 58, height: 58, borderRadius: 14, backgroundColor: '#FFFBE0', borderWidth: 1.5, borderColor: '#000000', overflow: 'hidden', marginBottom: 8, shadowColor: '#000000', shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0, elevation: 3 }}>
                <Image source={item.iconImg} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
              </View>
            ) : (
              <Text style={styles.icon}>{item.icon}</Text>
            )}
            <Text style={styles.label}>{item.label}</Text>
            {item.comingSoon && (
              <View style={{ backgroundColor: '#000000', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, marginTop: 6 }}>
                <Text style={{ fontSize: 9, fontWeight: '900', color: '#FFC700', letterSpacing: 0.5 }}>COMING SOON</Text>
              </View>
            )}
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No services match your search query</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.yellow },
  searchContainer: {
    padding: 16,
    backgroundColor: Colors.yellow,
  },
  searchInput: {
    height: 48,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 8,
    paddingHorizontal: 16,
    fontSize: 14,
    fontFamily: Typography.body,
    color: '#000000',
    ...Shadows.card,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  columnWrapper: {
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  card: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    fontSize: 32,
    marginBottom: 8,
  },
  label: {
    fontFamily: Typography.bodyBold,
    fontSize: 12.5,
    color: '#000000',
    textAlign: 'center',
    fontWeight: '800',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 40,
  },
  emptyText: {
    fontFamily: Typography.body,
    fontSize: 14,
    color: Colors.muted,
  },
});
