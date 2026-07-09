// ─────────────────────────────────────────────
//  BharatAgni – Police Registration Screen (Neo-brutalist UI)
// ─────────────────────────────────────────────

import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, Alert, StatusBar, KeyboardAvoidingView,
  Platform, ActivityIndicator
} from 'react-native';
import { launchCamera } from 'react-native-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing, Shadows, Radius } from '../../theme';
import { useAuth } from '../../hooks/useAuth';

export default function PoliceRegistrationScreen() {
  const insets = useSafeAreaInsets();
  const { user, completePartnerRegistration, signOut } = useAuth();
  const [loading, setLoading] = useState(false);

  // Form Fields
  const [badgeId, setBadgeId] = useState('');
  const [stationNode, setStationNode] = useState('');
  const [district, setDistrict] = useState('');
  const [officerRank, setOfficerRank] = useState('Sub-Inspector');
  const [selfiePhoto, setSelfiePhoto] = useState(null);

  const handlePickSelfie = async () => {
    Alert.alert('Biometric Verification', 'Take a selfie for badge & face identification verification', [
      {
        text: 'Open Camera',
        onPress: async () => {
          const result = await launchCamera({ mediaType: 'photo', quality: 0.8 });
          if (result.assets) {
            setSelfiePhoto(result.assets[0]);
            Alert.alert('Success', 'Selfie biometric data captured successfully.');
          }
        }
      },
      { text: 'Cancel', style: 'cancel' }
    ]);
  };

  const handleSubmit = async () => {
    if (!badgeId || !stationNode || !district) {
      Alert.alert('Required Info', 'Please provide Badge ID, Police Station Node, and District Jurisdiction.');
      return;
    }
    if (!selfiePhoto) {
      Alert.alert('Biometric Missing', 'Please upload/take a selfie photo for verification clearance.');
      return;
    }

    setLoading(true);
    try {
      const policeProfile = {
        role: 'police',
        badgeId,
        stationNode,
        district,
        officerRank,
        isRegistered: true,
        displayName: `Officer ${user.displayName || 'Special Agent'}`,
        selfieUri: selfiePhoto.uri,
      };
      await completePartnerRegistration(policeProfile);
      Alert.alert('Authorized', 'Police Officer profile registered and verified.');
    } catch (e) {
      Alert.alert('Registration Error', 'Failed to save police credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

      <View style={{ flex: 1, paddingTop: insets.top }}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.logoText}>BHARATAGNI POLICE</Text>
          <TouchableOpacity style={styles.closeBtn} onPress={signOut}>
            <Text style={{ fontSize: 18, color: '#000000', fontWeight: 'bold' }}>✕ SIGN OUT</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.titleBlock}>
            <Text style={styles.pageTitle}>OFFICER ONBOARDING</Text>
            <Text style={styles.pageSubtitle}>
              Please verify your credentials and station mapping to access the Online Highway Law Enforcement Terminal.
            </Text>
          </View>

          {/* Verification Credentials */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>👮 OFFICIAL CREDENTIALS</Text>

            <View style={styles.inputWrap}>
              <Text style={styles.inputLabel}>OFFICIAL BADGE ID</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. POL-88219-DL"
                placeholderTextColor="#BCAAA4"
                value={badgeId}
                onChangeText={setBadgeId}
                autoCapitalize="characters"
              />
            </View>

            <View style={styles.inputWrap}>
              <Text style={styles.inputLabel}>RANK / DESIGNATION</Text>
              <View style={styles.fakeDropdown}>
                <Text style={{ color: '#000000', fontWeight: 'bold' }}>{officerRank}</Text>
                <Text style={{ color: '#666666' }}>▼</Text>
              </View>
            </View>
          </View>

          {/* Station Jurisdiction Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>📍 JURISDICTION & STATION</Text>

            <View style={styles.inputWrap}>
              <Text style={styles.inputLabel}>POLICE STATION NODE</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. NH-44 Highway Patrol Node B"
                placeholderTextColor="#BCAAA4"
                value={stationNode}
                onChangeText={setStationNode}
              />
            </View>

            <View style={styles.inputWrap}>
              <Text style={styles.inputLabel}>DISTRICT JURISDICTION</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. Shamshabad Highway District"
                placeholderTextColor="#BCAAA4"
                value={district}
                onChangeText={setDistrict}
              />
            </View>
          </View>

          {/* Biometric Scan */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>📸 BIOMETRIC SELFIE CHECK</Text>
            <Text style={{ fontFamily: Typography.body, fontSize: 11, color: '#7D4F28', marginBottom: 12 }}>
              A high-resolution facial selfie check is cross-referenced with the Central Police Database.
            </Text>

            {selfiePhoto ? (
              <TouchableOpacity style={styles.dashedUploadBox} onPress={handlePickSelfie}>
                <Text style={{ fontSize: 32, marginBottom: 4 }}>✅</Text>
                <Text style={styles.uploadBoxSub}>FACE SCANNED & RECORDED</Text>
                <Text style={styles.uploadBoxText}>Tap to re-capture biometric check</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.dashedUploadBox} onPress={handlePickSelfie}>
                <Text style={{ fontSize: 24, marginBottom: 4 }}>📸</Text>
                <Text style={styles.uploadBoxSub}>INITIATE BIOMETRIC SELFIE SCAN</Text>
                <Text style={styles.uploadBoxText}>Required for operational security clearance</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* platform warning agreement */}
          <View style={[styles.card, { backgroundColor: '#FFEFA6' }]}>
            <Text style={styles.cardTitle}>⚠️ RESPONSIBILITY AGREEMENT</Text>
            <Text style={{ fontFamily: Typography.body, fontSize: 12, color: '#000', lineHeight: 16 }}>
              All dispatched actions, patrol telemetry, and logs recorded on this terminal are subject to highway safety audits and judicial records. Ensure proper compliance.
            </Text>
          </View>

          {/* Complete Onboarding Button */}
          <TouchableOpacity style={styles.validateBtn} onPress={handleSubmit} disabled={loading}>
            {loading ? <ActivityIndicator color="#FFC700" /> : <Text style={styles.validateBtnText}>AUTHORIZE TERMINAL & ENTER ➔</Text>}
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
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
  logoText: {
    fontFamily: Typography.displayBold,
    fontSize: Typography.sizes.base,
    color: '#000000',
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  closeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  titleBlock: {
    marginTop: Spacing.md,
    marginBottom: Spacing.md,
  },
  pageTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 20,
    color: '#000000',
    fontWeight: '900',
  },
  pageSubtitle: {
    fontFamily: Typography.body,
    fontSize: Typography.sizes.base,
    color: '#000000',
    lineHeight: 18,
    marginTop: 4,
  },
  card: {
    backgroundColor: '#FFFBE0',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  cardTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 10.5,
    color: '#000000',
    fontWeight: '900',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  inputWrap: {
    marginBottom: 12,
  },
  inputLabel: {
    fontFamily: Typography.bodyBold,
    fontSize: 9.5,
    color: '#8D5524',
    marginBottom: 4,
    fontWeight: 'bold',
  },
  textInput: {
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    color: '#000000',
    fontFamily: Typography.body,
    fontSize: 13,
  },
  fakeDropdown: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
  },
  dashedUploadBox: {
    height: 120,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: '#000000',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  uploadBoxSub: {
    fontFamily: Typography.displayBold,
    fontSize: 11,
    color: '#000000',
    fontWeight: '900',
    marginTop: 4,
  },
  uploadBoxText: {
    fontFamily: Typography.body,
    fontSize: 9,
    color: '#888888',
    marginTop: 2,
  },
  validateBtn: {
    backgroundColor: '#000000',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: Radius.full,
    paddingVertical: 14,
    alignItems: 'center',
    marginVertical: Spacing.md,
    ...Shadows.card,
  },
  validateBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 11.5,
    color: '#FFC700',
    fontWeight: '900',
  },
});
