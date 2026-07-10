// ─────────────────────────────────────────────
//  BharatAgni – Services Menu Screen (Customer)
// ─────────────────────────────────────────────

import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Shadows } from '../../theme';
import { AppHeader } from '../../components';

const ALL_SERVICES = [
  { id: 'sos', label: 'Emergency SOS', icon: '🚨', screen: 'SOS' },
  { id: 'agni', label: 'AI Assistant', icon: '🤖', screen: 'AgniAI' },
  { id: 'ambulance', label: 'Ambulance Services', icon: '🚑', screen: 'Hospital' },
  { id: 'mob_hosp', label: 'Mobile Hospital', icon: '🏥', screen: 'Hospital' },
  { id: 'hospitals', label: 'Hospitals', icon: '🏢', screen: 'Hospital' },
  { id: 'police', label: 'Police Assistance', icon: '👮', screen: 'PoliceComplaint' },
  { id: 'fire', label: 'Fire & Rescue', icon: '🚒', screen: 'Directory' },
  { id: 'breakdown', label: 'Vehicle Breakdown', icon: '⚙️', screen: 'Garage' },
  { id: 'towing', label: 'Towing Services', icon: '🛞', screen: 'Garage' },
  { id: 'mechanic', label: 'Mechanics & Garages', icon: '🔧', screen: 'Garage' },
  { id: 'fuel', label: 'Fuel Delivery', icon: '⛽', screen: 'Garage' },
  { id: 'ev', label: 'EV Charging Stations', icon: '⚡', screen: 'Garage' },
  { id: 'food', label: 'Restaurants & Food', icon: '🍴', screen: 'Food' },
  { id: 'stay', label: 'Accommodation & Stops', icon: '🏨', screen: 'Stay' },
  { id: 'pharmacy', label: 'Pharmacy', icon: '💊', screen: 'Hospital' },
  { id: 'tyre', label: 'Tyre Repair', icon: '🛞', screen: 'Garage' },
  { id: 'battery', label: 'Battery Jump Start', icon: '🔋', screen: 'Garage' },
  { id: 'recovery', label: 'Vehicle Recovery', icon: '🚜', screen: 'Garage' },
  { id: 'roadside', label: 'Roadside Assistance', icon: '🛣️', screen: 'Garage' },
  { id: 'highway', label: 'Highway Information', icon: 'ℹ️', screen: 'Directory' },
  { id: 'nearby', label: 'Nearby Services', icon: '📍', screen: 'Directory' },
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
            <Text style={styles.icon}>{item.icon}</Text>
            <Text style={styles.label}>{item.label}</Text>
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
