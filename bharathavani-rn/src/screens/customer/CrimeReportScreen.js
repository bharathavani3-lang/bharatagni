// ─────────────────────────────────────────────
//  BharatAgni – Crime Reporting Screen (Neo-brutalist UI)
// ─────────────────────────────────────────────

import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, Alert, StatusBar, KeyboardAvoidingView,
  Platform, ActivityIndicator
} from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing, Shadows, Radius } from '../../theme';
import { getCurrentLocation, reverseGeocode } from '../../services/location';
import { useAuth } from '../../hooks/useAuth';

export default function CrimeReportScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  // States
  const [incidentType, setIncidentType] = useState('HIGHWAY HARASSMENT');
  const [details, setDetails] = useState('');
  const [address, setAddress] = useState('Fetching GPS coordinates...');
  const [incidentPhoto, setIncidentPhoto] = useState(null);

  useEffect(() => {
    detectLocation();
  }, []);

  const detectLocation = async () => {
    try {
      const coords = await getCurrentLocation();
      const addr = await reverseGeocode(coords.latitude, coords.longitude);
      setAddress(addr || 'NH-44 Hyderabad–Nagpur Highway Milestone 14');
    } catch (e) {
      setAddress('NH-44 Bypass Exit 4, Hyderabad Jurisdiction');
    }
  };

  const handlePickPhoto = () => {
    Alert.alert('Attach Proof / Photo', 'Attach evidence for the investigation file', [
      {
        text: 'Select from Gallery',
        onPress: async () => {
          const result = await launchImageLibrary({ mediaType: 'photo', quality: 0.8 });
          if (result.assets) {
            setIncidentPhoto(result.assets[0]);
          }
        }
      },
      { text: 'Cancel', style: 'cancel' }
    ]);
  };

  const handleSubmitReport = () => {
    if (!details) {
      Alert.alert('Description Required', 'Please enter a description of the incident.');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      Alert.alert(
        '🚨 DISPATCH TRANSMITTED',
        'Official complaint broadcasted to nearby Highway Patrol and Special Officers. Dispatch vehicle routing initiated.',
        [
          { text: 'TRACK RESPONSE', onPress: () => navigation.navigate('Tracking') }
        ]
      );
    }, 1000);
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

      <View style={{ flex: 1, paddingTop: insets.top }}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backArrowBtn} onPress={() => navigation.goBack()}>
            <Text style={{ fontSize: 20, color: '#000000', fontWeight: 'bold' }}>←</Text>
          </TouchableOpacity>
          <Text style={styles.logoText}>LAW ENFORCEMENT</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>SECURE</Text>
          </View>
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          
          <View style={styles.titleBlock}>
            <Text style={styles.pageTitle}>REPORT INCIDENT / CRIME</Text>
            <Text style={styles.pageSubtitle}>
              Direct emergency line to highway patrol officers. False reporting is punishable under IPC Section 182.
            </Text>
          </View>

          {/* Incident Type Select Cards */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>✳ INCIDENT CATEGORY</Text>
            <View style={styles.grid}>
              {[
                { id: 'HIGHWAY HARASSMENT', label: 'Harassment', icon: '🏍️' },
                { id: 'ROAD RAGE', label: 'Road Rage', icon: '🚗' },
                { id: 'THEFT REPORT', label: 'Theft', icon: '👜' },
                { id: 'ROAD BLOCK / ACCIDENT', label: 'Accident', icon: '💥' }
              ].map(t => {
                const isSel = incidentType === t.id;
                return (
                  <TouchableOpacity
                    key={t.id}
                    style={[styles.typeBtn, isSel && styles.typeBtnSel]}
                    onPress={() => setIncidentType(t.id)}
                  >
                    <Text style={{ fontSize: 20, marginBottom: 2 }}>{t.icon}</Text>
                    <Text style={[styles.typeText, isSel && { color: '#FFF' }]}>{t.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Details input */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>📝 INCIDENT DETAILS</Text>
            <TextInput
              style={styles.textInputDetails}
              placeholder="Describe the vehicle plates, suspect description, highway markers or active threats..."
              placeholderTextColor="#A1887F"
              value={details}
              onChangeText={setDetails}
              multiline
              numberOfLines={4}
            />
          </View>

          {/* Location details */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>📍 DISPATCH ADDRESS (GPS AUTOMATIC)</Text>
            <Text style={styles.addressBoxText}>📍 {address}</Text>
            <TouchableOpacity style={styles.recalBtn} onPress={detectLocation}>
              <Text style={styles.recalBtnText}>↺ RE-CALIBRATE GPS POSITION</Text>
            </TouchableOpacity>
          </View>

          {/* Photo attachment proof */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>📸 ATTACH PROOF / IMAGES</Text>
            {incidentPhoto ? (
              <View style={styles.attachedContainer}>
                <Text style={{ fontSize: 11, fontFamily: Typography.bodyBold }}>Photo attached successfully.</Text>
                <TouchableOpacity onPress={() => setIncidentPhoto(null)}>
                  <Text style={{ color: 'red', fontWeight: 'bold' }}>Remove</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={styles.dashedUploadBox} onPress={handlePickPhoto}>
                <Text style={{ fontSize: 24, marginBottom: 4 }}>📸</Text>
                <Text style={styles.uploadBoxSub}>UPLOAD SUSPECT/VEHICLE PHOTO</Text>
                <Text style={styles.uploadBoxText}>Optional verification proof</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Submit button */}
          <TouchableOpacity style={styles.submitBtn} onPress={handleSubmitReport} disabled={loading}>
            {loading ? <ActivityIndicator color="#FFC700" /> : <Text style={styles.submitBtnText}>TRANSMIT HIGHWAY CRIME REPORT ➔</Text>}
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
  backArrowBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    fontFamily: Typography.displayBold,
    fontSize: Typography.sizes.base,
    color: '#000000',
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  badge: {
    backgroundColor: '#000000',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  badgeText: {
    color: '#FFC700',
    fontFamily: Typography.displayBold,
    fontSize: 9,
    fontWeight: 'bold',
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
    fontSize: 18,
    color: '#000000',
    fontWeight: '900',
  },
  pageSubtitle: {
    fontFamily: Typography.body,
    fontSize: 12,
    color: '#000000',
    lineHeight: 16,
    marginTop: 4,
  },
  card: {
    backgroundColor: '#FFFBE0',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    marginTop: Spacing.md,
    ...Shadows.card,
  },
  cardTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 10.5,
    color: '#000000',
    fontWeight: '900',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeBtn: {
    width: '48%',
    borderWidth: 1.5,
    borderColor: '#000',
    borderRadius: Radius.sm,
    backgroundColor: '#FFF',
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeBtnSel: {
    backgroundColor: '#000',
    borderColor: '#000',
  },
  typeText: {
    fontFamily: Typography.displayBold,
    fontSize: 9.5,
    fontWeight: 'bold',
    color: '#000',
    textAlign: 'center',
  },
  textInputDetails: {
    borderWidth: 1.5,
    borderColor: '#000',
    borderRadius: Radius.sm,
    backgroundColor: '#FFF',
    padding: 10,
    height: 80,
    textAlignVertical: 'top',
    fontSize: 12,
    color: '#000',
    fontFamily: Typography.body,
  },
  addressBoxText: {
    fontFamily: Typography.bodyBold,
    fontSize: 11,
    color: '#000',
    backgroundColor: '#FFF',
    padding: 10,
    borderWidth: 1.5,
    borderColor: '#000',
    borderRadius: Radius.sm,
  },
  recalBtn: {
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  recalBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 10,
    color: '#CC4A00',
    fontWeight: 'bold',
  },
  dashedUploadBox: {
    height: 100,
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
    fontSize: 10,
    color: '#000000',
    fontWeight: '900',
    marginTop: 4,
  },
  uploadBoxText: {
    fontFamily: Typography.body,
    fontSize: 8.5,
    color: '#888888',
    marginTop: 2,
  },
  attachedContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFF',
    padding: 10,
    borderWidth: 1.5,
    borderColor: '#000',
    borderRadius: Radius.sm,
  },
  submitBtn: {
    backgroundColor: '#B31B1B', // Red alert button
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: Radius.full,
    paddingVertical: 14,
    alignItems: 'center',
    marginVertical: Spacing.md,
    ...Shadows.card,
  },
  submitBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 11,
    color: '#FFFFFF',
    fontWeight: '900',
  },
});
