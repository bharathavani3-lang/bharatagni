// ─────────────────────────────────────────────
//  BharatAgni – About Us Screen (Customer)
// ─────────────────────────────────────────────

import React from 'react';
import { View, Text, StyleSheet, ScrollView, StatusBar, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Shadows } from '../../theme';
import { AppHeader } from '../../components';

export default function AboutUsScreen({ navigation }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <AppHeader
        title="ℹ️ About Us"
        onBack={() => navigation.goBack()}
        gradColors={Colors.gradSaffron}
      />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <Text style={styles.title}>BHARATAGNI</Text>
          <Text style={styles.subtitle}>Highway Emergency Coordination System</Text>
          <View style={styles.divider} />
          
          <Text style={styles.description}>
            BharatAgni is a state-of-the-art highway rescue and emergency assistance network. Our mission is to ensure rapid response, safety, and operational tracking for travelers stranded on national highways. 
          </Text>
          <Text style={styles.description}>
            We connect stranded travelers with nearest verified service nodes including mobile fuel stations, EV charging services, ambulance operators, vehicle mechanics (garages), accommodation nodes, and law enforcement support.
          </Text>
        </View>

        <View style={[styles.card, styles.founderCard]}>
          <Text style={styles.cardHeaderTitle}>FOUNDER & CEO</Text>
          <Text style={styles.founderName}>Prathapaneni Roopchandu Chowdary</Text>
          <Text style={styles.founderTitle}>Lead Architect & Chief Executive Officer</Text>
          <Text style={styles.founderBio}>
            Under the visionary leadership of Mr. Prathapaneni Roopchandu Chowdary, BharatAgni has transformed from a highway safety initiative into India's most reliable emergency routing engine, leveraging geohash telemetry to save lives and assist thousands of highway commuters daily.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardHeaderTitle}>OUR CORE VALUES</Text>
          <Text style={styles.valueItem}>● **RADICAL RESPONSIVENESS**: Every second matters. We ensure alert routing to local responders within 30 seconds.</Text>
          <Text style={styles.valueItem}>● **COMMUNITY TRUST**: Every partner in our ecosystem is vetted, verified, and background-checked.</Text>
          <Text style={styles.valueItem}>● **FAIL-SAFE Telemetry**: Solid communication protocols and local-first architecture for remote locations.</Text>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.yellow },
  scroll: { flex: 1 },
  scrollContent: { padding: 16 },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    ...Shadows.card,
  },
  founderCard: {
    backgroundColor: '#FFFBE0',
  },
  title: {
    fontFamily: Typography.displayBold,
    fontSize: 24,
    color: '#000000',
    fontWeight: '900',
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: Typography.bodyBold,
    fontSize: 12,
    color: Colors.muted,
    textAlign: 'center',
    marginTop: 4,
    textTransform: 'uppercase',
  },
  divider: {
    height: 2,
    backgroundColor: '#000000',
    marginVertical: 14,
  },
  description: {
    fontFamily: Typography.body,
    fontSize: 13.5,
    color: '#000000',
    lineHeight: 20,
    marginBottom: 10,
  },
  cardHeaderTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 12,
    color: '#000000',
    fontWeight: '900',
    letterSpacing: 0.5,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  founderName: {
    fontFamily: Typography.displayBold,
    fontSize: 16.5,
    color: '#000000',
    fontWeight: '900',
  },
  founderTitle: {
    fontFamily: Typography.bodyBold,
    fontSize: 11.5,
    color: Colors.muted,
    marginTop: 2,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  founderBio: {
    fontFamily: Typography.body,
    fontSize: 13,
    color: '#000000',
    lineHeight: 18.5,
  },
  valueItem: {
    fontFamily: Typography.body,
    fontSize: 13,
    color: '#000000',
    lineHeight: 19,
    marginBottom: 8,
  },
});
