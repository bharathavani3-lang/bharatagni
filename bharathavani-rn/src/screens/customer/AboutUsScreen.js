// ─────────────────────────────────────────────
//  BharatAgni – About Us Screen (Customer)
// ─────────────────────────────────────────────

import React from 'react';
import { View, Text, StyleSheet, ScrollView, StatusBar, TouchableOpacity, Linking } from 'react-native';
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
        
        {/* Core Info */}
        <View style={styles.card}>
          <Text style={styles.title}>BHARATAGNI</Text>
          <Text style={styles.subtitle}>AI-Powered Highway Emergency Platform</Text>
          <View style={styles.divider} />
          
          <Text style={styles.description}>
            BharatAgni is an AI-powered Highway Emergency Service platform built to transform road safety and emergency response across India.
          </Text>
          <Text style={styles.description}>
            The platform connects travelers with emergency services through one intelligent ecosystem, including:
          </Text>
          <View style={styles.servicesGrid}>
            {[
              'Ambulance Services', 'Hospitals', 'Mobile Hospitals',
              'Garages & Mechanics',
              'Towing Services', 'Fuel Delivery', 'EV Charging Stations',
              'Restaurants', 'Accommodation', 'Pharmacies', 'Roadside Assistance'
            ].map((svc, i) => (
              <Text key={i} style={styles.serviceItem}>• {svc}</Text>
            ))}
          </View>
          <Text style={styles.description}>
            BharatAgni aims to provide rapid assistance, real-time location tracking, intelligent AI support, and seamless coordination between emergency responders and service providers, helping save lives and reduce response times on highways.
          </Text>
        </View>

        {/* Vision & Mission */}
        <View style={styles.card}>
          <Text style={styles.cardHeaderTitle}>🌟 Our Vision</Text>
          <Text style={styles.description}>
            To become India's most trusted AI-powered highway emergency ecosystem, ensuring that every traveler receives immediate, reliable, and intelligent assistance anytime, anywhere.
          </Text>

          <View style={styles.divider} />

          <Text style={styles.cardHeaderTitle}>🎯 Our Mission</Text>
          {[
            'Improve highway safety across India.',
            'Deliver faster emergency response.',
            'Connect verified service providers through a unified platform.',
            'Use Artificial Intelligence to assist users during emergencies.',
            'Build a reliable digital infrastructure for safer travel.'
          ].map((mission, i) => (
            <Text key={i} style={styles.bulletItem}>✔ {mission}</Text>
          ))}
        </View>

        {/* Founder & CEO */}
        <View style={[styles.card, styles.founderCard]}>
          <Text style={styles.cardHeaderTitle}>FOUNDER & CEO</Text>
          <Text style={styles.founderName}>Prathapaneni Roopchandu Chowdary</Text>
          <Text style={styles.founderTitle}>Founder & Chief Executive Officer (CEO)</Text>
          <Text style={styles.founderBio}>
            Under the visionary leadership of Mr. Prathapaneni Roopchandu Chowdary, BharatAgni has transformed from a highway safety initiative into India's most reliable emergency routing engine, leveraging geohash telemetry to save lives and assist thousands of highway commuters daily.
          </Text>
        </View>

        {/* Version & Legals */}
        <View style={styles.card}>
          <Text style={styles.cardHeaderTitle}>APP DETAILS</Text>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>App Version</Text>
            <Text style={styles.metaValue}>v1.0.0 (Release)</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Privacy Policy</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Legal', { doc: 'privacy' })}>
              <Text style={styles.metaLink}>View Policy</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Terms & Conditions</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Legal', { doc: 'terms' })}>
              <Text style={styles.metaLink}>View Terms</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Account & Data Deletion</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Legal', { doc: 'deletion' })}>
              <Text style={styles.metaLink}>View Details</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Contact Information</Text>
            <Text style={styles.metaValue}>bharathavani3@gmail.com</Text>
          </View>

          <View style={styles.divider} />
          
          <Text style={styles.copyright}>Copyright © BharatAgni. All Rights Reserved.</Text>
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
    fontSize: 13,
    color: '#000000',
    lineHeight: 19.5,
    marginBottom: 10,
  },
  servicesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
    paddingLeft: 8,
  },
  serviceItem: {
    width: '50%',
    fontFamily: Typography.bodyBold,
    fontSize: 11.5,
    color: '#333333',
    lineHeight: 18,
    marginBottom: 4,
  },
  bulletItem: {
    fontFamily: Typography.bodyBold,
    fontSize: 12.5,
    color: '#000000',
    lineHeight: 20,
    marginBottom: 6,
    paddingLeft: 4,
  },
  cardHeaderTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 12.5,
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
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  metaLabel: {
    fontFamily: Typography.body,
    fontSize: 12.5,
    color: Colors.muted,
  },
  metaValue: {
    fontFamily: Typography.bodyBold,
    fontSize: 12.5,
    color: '#000000',
  },
  metaLink: {
    fontFamily: Typography.bodyBold,
    fontSize: 12.5,
    color: Colors.saffron,
    textDecorationLine: 'underline',
  },
  copyright: {
    fontFamily: Typography.body,
    fontSize: 11,
    color: Colors.muted,
    textAlign: 'center',
    marginTop: 4,
  },
});
