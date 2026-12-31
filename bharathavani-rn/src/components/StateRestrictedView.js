// ─────────────────────────────────────────────
//  BharatAgni – State Availability Restriction Screen
//  Shown when user is located in Andhra Pradesh
// ─────────────────────────────────────────────

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking, StatusBar, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Typography, Spacing, Radius } from '../theme';

export default function StateRestrictedView({ onRetry, checking = false }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFC700" />
      <View style={styles.card}>
        <Image source={require('../assets/logo.jpg')} style={styles.logo} resizeMode="contain" />
        <View style={styles.badge}>
          <Text style={styles.badgeText}>REGION UNAVAILABLE</Text>
        </View>
        <Text style={styles.title}>This service is not available in this state</Text>
        <Text style={styles.subtitle}>
          BharatAgni services are currently not operating in Andhra Pradesh. Please try again when you are in a supported state.
        </Text>

        {onRetry && (
          <TouchableOpacity style={styles.retryBtn} onPress={onRetry} disabled={checking}>
            <Text style={styles.retryText}>{checking ? 'CHECKING LOCATION…' : 'RE-CHECK LOCATION'}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFC700',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFBE0',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 22,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
  },
  logo: {
    width: 110,
    height: 110,
    marginBottom: 14,
    borderRadius: 16,
  },
  badge: {
    backgroundColor: '#B31B1B',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: Radius.full,
    marginBottom: 12,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  title: {
    fontFamily: Typography.displayBold,
    fontSize: 21,
    fontWeight: '900',
    color: '#000000',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontFamily: Typography.body,
    fontSize: 13.5,
    color: '#333333',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  emergencyBox: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
  },
  emergencyTitle: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#555555',
    textAlign: 'center',
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  callRow: {
    flexDirection: 'row',
    gap: 10,
  },
  callBtn: {
    flex: 1,
    backgroundColor: '#000000',
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  callBtnRed: {
    backgroundColor: '#B31B1B',
  },
  callTextWhite: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 12.5,
  },
  callText: {
    color: '#FFC700',
    fontWeight: '900',
    fontSize: 12.5,
  },
  retryBtn: {
    width: '100%',
    borderWidth: 2,
    borderColor: '#000000',
    backgroundColor: '#FFC700',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  retryText: {
    color: '#000000',
    fontWeight: '900',
    fontSize: 12.5,
    letterSpacing: 0.5,
  },
});
