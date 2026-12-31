// ─────────────────────────────────────────────
//  BharatAgni – Mobile Hospital Screen (Coming Soon)
// ─────────────────────────────────────────────

import React from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Linking, Image, StatusBar
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing, Shadows, Radius } from '../../theme';

export default function HospitalScreen({ navigation }) {
  const insets = useSafeAreaInsets();

  const handleCall = (phone) => {
    Linking.openURL(`tel:${phone}`);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>MOBILE HOSPITAL</Text>
        <View style={styles.headerBadge}>
          <Text style={styles.headerBadgeText}>SOON</Text>
        </View>
      </View>

      {/* Main Content */}
      <View style={styles.content}>
        <View style={styles.card}>
          <View style={styles.iconCircle}>
            <Image
              source={require('../../assets/hospital_icon.png')}
              style={styles.iconImg}
              resizeMode="contain"
            />
          </View>

          <View style={styles.comingSoonPill}>
            <Text style={styles.comingSoonPillText}>● COMING SOON</Text>
          </View>

          <Text style={styles.title}>Mobile Hospital</Text>
          <Text style={styles.subtitle}>
            24/7 critical care vans, mobile ICU units, and on-route medical response are launching soon on BharatAgni.
          </Text>

          <View style={styles.divider} />

          <Text style={styles.emergencyLabel}>NEED IMMEDIATE MEDICAL HELP?</Text>
          <View style={styles.btnRow}>
            <TouchableOpacity style={styles.callBtn} onPress={() => handleCall('102')}>
              <Text style={styles.callBtnText}>📞 CALL 102</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.callBtn, styles.callBtnAlt]} onPress={() => handleCall('112')}>
              <Text style={[styles.callBtnText, { color: '#000000' }]}>🚨 CALL 112</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.backHomeBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backHomeBtnText}>← BACK TO HOME</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFC700',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: '#FFFBE0',
    borderBottomWidth: 1.5,
    borderBottomColor: '#000000',
  },
  backBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrow: {
    fontSize: 20,
    color: '#000000',
    fontWeight: 'bold',
  },
  headerTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 13.5,
    color: '#000000',
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  headerBadge: {
    backgroundColor: '#000000',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  headerBadgeText: {
    color: '#FFC700',
    fontFamily: Typography.displayBold,
    fontSize: 9,
    fontWeight: '900',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  card: {
    backgroundColor: '#FFFBE0',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    alignItems: 'center',
    ...Shadows.card,
  },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 24,
    backgroundColor: '#FFFBE0',
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  iconImg: {
    width: '100%',
    height: '100%',
  },
  comingSoonPill: {
    backgroundColor: '#000000',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: Radius.full,
    marginBottom: Spacing.sm,
  },
  comingSoonPillText: {
    fontFamily: Typography.displayBold,
    fontSize: 10.5,
    color: '#FFC700',
    fontWeight: '900',
    letterSpacing: 1,
  },
  title: {
    fontFamily: Typography.displayBold,
    fontSize: 22,
    color: '#000000',
    fontWeight: '900',
    marginTop: 4,
  },
  subtitle: {
    fontFamily: Typography.body,
    fontSize: 13,
    color: '#333333',
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 8,
  },
  divider: {
    width: '100%',
    height: 1.5,
    backgroundColor: '#000000',
    marginVertical: Spacing.lg,
    opacity: 0.2,
  },
  emergencyLabel: {
    fontFamily: Typography.displayBold,
    fontSize: 10,
    color: '#B31B1B',
    fontWeight: '900',
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  callBtn: {
    flex: 1,
    backgroundColor: '#B31B1B',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.sm,
    paddingVertical: 12,
    alignItems: 'center',
  },
  callBtnAlt: {
    backgroundColor: '#FFC700',
  },
  callBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '900',
  },
  backHomeBtn: {
    width: '100%',
    backgroundColor: '#000000',
    borderRadius: Radius.full,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  backHomeBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 11.5,
    color: '#FFC700',
    fontWeight: '900',
    letterSpacing: 0.5,
  },
});
