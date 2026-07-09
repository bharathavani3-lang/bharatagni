// ─────────────────────────────────────────────
//  BharatAgni – Partner Profile & Settings Screen (Neo-brutalist UI)
// ─────────────────────────────────────────────

import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, Switch, StatusBar, Image, ActivityIndicator
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing, Shadows, Radius } from '../../theme';
import { useAuth } from '../../hooks/useAuth';

export default function PartnerProfileScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user, setUser, signOut } = useAuth();
  
  // States
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isOnline, setIsOnline] = useState(true);

  // Edit States
  const [businessName, setBusinessName] = useState(user?.businessName || 'VANGUARD EMERGENCY SOLUTIONS');
  const [ownerName, setOwnerName] = useState(user?.ownerName || 'Ravi Prakash');
  const [mobileNumber, setMobileNumber] = useState(user?.mobileNumber || '+91 98785 43210');
  const [whatsappNumber, setWhatsappNumber] = useState(user?.whatsappNumber || 'ops@vanguard.in');
  const [fullAddress, setFullAddress] = useState(user?.fullAddress || 'Sector 12, Dwarka, New Delhi - 110075');
  const [pinCode, setPinCode] = useState(user?.pinCode || '110075');
  const [bio, setBio] = useState(
    user?.bio || 
    'Specializing in rapid-response fire suppression and urban disaster management since 2012. Vanguard maintains a fleet of 15 heavy-duty firefighting units and 8 advanced life support ambulances strategically stationed across the NCR region.'
  );

  const handleResetOnboarding = () => {
    Alert.alert(
      'Reset Onboarding Wizard',
      'This will reset your partner profile and return you to the onboarding registration screens. Proceed?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset Profile',
          style: 'destructive',
          onPress: () => {
            setUser(prev => ({
              ...prev,
              isRegistered: false,
              businessName: '',
              ownerName: '',
              mobileNumber: '',
              whatsappNumber: '',
              fullAddress: '',
              pinCode: '',
              garageDetails: null,
              hospitalDetails: null,
              restaurantDetails: null,
              accommodationDetails: null,
            }));
            Alert.alert('Onboarding Reset', 'Profile has been reset.');
          }
        }
      ]
    );
  };

  const handleSaveChanges = () => {
    if (!businessName || !mobileNumber || !fullAddress) {
      Alert.alert('Error', 'Mandatory details cannot be left blank.');
      return;
    }
    
    setLoading(true);
    setTimeout(() => {
      setUser({
        ...user,
        businessName,
        ownerName,
        mobileNumber,
        whatsappNumber,
        fullAddress,
        pinCode,
        bio,
      });
      setIsEditing(false);
      setLoading(false);
      Alert.alert('Success', 'Operations profile updated successfully.');
    }, 600);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.profileHeaderIcon}>
          <Text style={{ fontSize: 18, color: '#000000' }}>👤</Text>
        </View>
        <Text style={styles.logoText}>BHARATAGNI</Text>
        <TouchableOpacity style={styles.bellWrapper} onPress={() => Alert.alert('Alerts', 'No warnings in your sector.')}>
          <Text style={{ fontSize: 20 }}>🔔</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Title Block */}
        <View style={styles.titleBlock}>
          <Text style={styles.pageTitle}>PARTNER PROFILE</Text>
          <Text style={styles.pageSubtitle}>UID: BA-NDLS-2024-0891</Text>
        </View>

        {/* Deployment Readiness Switch */}
        <View style={styles.readinessBar}>
          <Text style={styles.readinessLabel}>DEPLOYMENT READINESS</Text>
          <Switch
            value={isOnline}
            onValueChange={setIsOnline}
            trackColor={{ false: '#777', true: '#FFC700' }}
            thumbColor={isOnline ? '#000000' : '#FFFBE0'}
          />
        </View>

        {/* Card 1: Business Profile */}
        <View style={[styles.card, styles.profileCard]}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>🏢 BUSINESS PROFILE</Text>
            <TouchableOpacity onPress={() => {
              if (isEditing) {
                handleSaveChanges();
              } else {
                setIsEditing(true);
              }
            }}>
              {loading ? (
                <ActivityIndicator size="small" color="#000" />
              ) : (
                <Text style={styles.editBtnText}>{isEditing ? 'SAVE ✓' : 'EDIT ✏️'}</Text>
              )}
            </TouchableOpacity>
          </View>

          {isEditing ? (
            <View style={styles.form}>
              <View style={styles.inputWrap}>
                <Text style={styles.inputLabel}>ORGANIZATION NAME</Text>
                <TextInput style={styles.textInput} value={businessName} onChangeText={setBusinessName} />
              </View>
              <View style={styles.inputWrap}>
                <Text style={styles.inputLabel}>PRIMARY CONTACT</Text>
                <TextInput style={styles.textInput} value={mobileNumber} onChangeText={setMobileNumber} />
              </View>
              <View style={styles.inputWrap}>
                <Text style={styles.inputLabel}>HEADQUARTERS</Text>
                <TextInput style={styles.textInput} value={fullAddress} onChangeText={setFullAddress} />
              </View>
              <View style={styles.inputWrap}>
                <Text style={styles.inputLabel}>OPERATIONAL BIO</Text>
                <TextInput style={[styles.textInput, { height: 80 }]} value={bio} onChangeText={setBio} multiline />
              </View>
            </View>
          ) : (
            <View style={styles.detailsList}>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>ORGANIZATION NAME</Text>
                <Text style={styles.detailValueBold}>{businessName}</Text>
              </View>
              
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>REGISTRATION NUMBER</Text>
                <Text style={styles.detailValueBold}>REG-7728-X90</Text>
              </View>

              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>HEADQUARTERS</Text>
                <Text style={styles.detailValue}>{fullAddress}</Text>
              </View>

              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>PRIMARY CONTACT</Text>
                <Text style={styles.detailValue}>{mobileNumber} | {whatsappNumber}</Text>
              </View>

              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>OPERATIONAL BIO</Text>
                <Text style={styles.detailValue}>{bio}</Text>
              </View>
            </View>
          )}
        </View>

        {/* Card 2: Operating Hours */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>🕒 OPERATING HOURS</Text>
          <View style={styles.hoursList}>
            <View style={styles.hoursRow}>
              <Text style={styles.hoursDay}>Monday - Friday</Text>
              <Text style={styles.hoursVal}>24 HOURS</Text>
            </View>
            <View style={styles.hoursRow}>
              <Text style={styles.hoursDay}>Saturday</Text>
              <Text style={styles.hoursVal}>24 HOURS</Text>
            </View>
            <View style={styles.hoursRow}>
              <Text style={styles.hoursDay}>Sunday</Text>
              <Text style={styles.hoursVal}>EMERGENCY ONLY</Text>
            </View>
          </View>

          {/* Quick Note Alert Box */}
          <View style={styles.quickNoteBox}>
            <Text style={styles.quickNoteIcon}>⚠️</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.quickNoteTitle}>QUICK NOTE</Text>
              <Text style={styles.quickNoteText}>
                After-hours deployment requires Tier-1 authorization from Command Center.
              </Text>
            </View>
          </View>
        </View>

        {/* Card 3: Service Capabilities */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>⚙️ SERVICE CAPABILITIES</Text>
          
          <View style={styles.capabilitiesGrid}>
            
            <View style={styles.gridRow}>
              <View style={styles.capabilityBadge}>
                <Text style={{ fontSize: 18 }}>🧯</Text>
                <Text style={styles.capabilityText}>FIRE SUPPRESSION</Text>
              </View>
              <View style={styles.capabilityBadge}>
                <Text style={{ fontSize: 18 }}>🏥</Text>
                <Text style={styles.capabilityText}>LIFE SUPPORT</Text>
              </View>
            </View>

            <View style={styles.gridRow}>
              <View style={styles.capabilityBadge}>
                <Text style={{ fontSize: 18 }}>💧</Text>
                <Text style={styles.capabilityText}>FLOOD RESCUE</Text>
              </View>
              <View style={styles.capabilityBadge}>
                <Text style={{ fontSize: 18 }}>🚫</Text>
                <Text style={styles.capabilityText}>HAZMAT RECOVERY</Text>
              </View>
            </View>

            <View style={styles.gridRow}>
              <View style={styles.capabilityBadge}>
                <Text style={{ fontSize: 18 }}>🔍</Text>
                <Text style={styles.capabilityText}>SEARCH & RESCUE</Text>
              </View>
              <View style={styles.capabilityBadge}>
                <Text style={{ fontSize: 18 }}>⏱️</Text>
                <Text style={styles.capabilityText}>COORDINATION</Text>
              </View>
            </View>

          </View>
        </View>

        {/* Card 4: Verification & Documents */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>🛡️ VERIFICATION & DOCUMENTS</Text>
          
          <View style={styles.documentItem}>
            <Text style={{ fontSize: 18 }}>📄</Text>
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text style={styles.documentName}>GST Certificate</Text>
              <Text style={styles.documentMeta}>VERIFIED: JAN 2024</Text>
            </View>
            <TouchableOpacity style={styles.viewDocBtn} onPress={() => Alert.alert('Document View', 'Opening PDF certificate...')}>
              <Text style={styles.viewDocBtnIcon}>👁️</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.documentItem}>
            <Text style={{ fontSize: 18 }}>📄</Text>
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text style={styles.documentName}>Trade License</Text>
              <Text style={styles.documentMeta}>EXPIRES: DEC 2025</Text>
            </View>
            <TouchableOpacity style={styles.viewDocBtn} onPress={() => Alert.alert('Document View', 'Opening PDF license...')}>
              <Text style={styles.viewDocBtnIcon}>👁️</Text>
            </TouchableOpacity>
          </View>

          {/* Upload new doc */}
          <TouchableOpacity 
            style={styles.uploadDocBtn}
            onPress={() => Alert.alert('Upload Document', 'Upload document modal triggered.')}
          >
            <Text style={styles.uploadDocText}>+ UPLOAD NEW DOCUMENT</Text>
          </TouchableOpacity>
        </View>

        {/* Developer Reset Onboarding Control */}
        <View style={styles.developerCard}>
          <TouchableOpacity style={styles.devResetBtn} onPress={handleResetOnboarding}>
            <Text style={styles.devResetText}>⚡ Reset Profile for Testing Flow</Text>
          </TouchableOpacity>
        </View>

        {/* Update Operational Capacity button */}
        <TouchableOpacity 
          style={styles.updateCapacityBtn} 
          onPress={() => {
            if (isEditing) {
              handleSaveChanges();
            } else {
              Alert.alert('Status Updated', 'Operational dispatch capacities updated live in the command network.');
            }
          }}
        >
          <Text style={styles.updateCapacityText}>UPDATE OPERATIONAL CAPACITY</Text>
        </TouchableOpacity>

        {/* Sign Out */}
        <TouchableOpacity style={styles.signOutBtn} onPress={signOut}>
          <Text style={styles.signOutText}>SIGN OUT OPERATIONS CONSOLE</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFC700', // Bright yellow primary background
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: '#FFC700',
    borderBottomWidth: 1.5,
    borderBottomColor: '#000000',
  },
  profileHeaderIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#000000',
    backgroundColor: '#FFFBE0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    fontFamily: Typography.displayBold,
    fontSize: Typography.sizes.lg,
    color: '#000000',
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  bellWrapper: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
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
    fontFamily: Typography.displayBold,
    fontSize: 10,
    color: '#000000',
    fontWeight: 'bold',
    letterSpacing: 0.5,
    marginTop: 2,
  },
  readinessBar: {
    backgroundColor: '#1E1E1E', // black readiness capsule
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.md,
  },
  readinessLabel: {
    fontFamily: Typography.displayBold,
    fontSize: 10,
    color: '#FFC700', // yellow text
    fontWeight: 'bold',
    letterSpacing: 0.5,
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
  profileCard: {
    backgroundColor: '#FFFBE0',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1.5,
    borderBottomColor: '#000000',
    paddingBottom: Spacing.sm,
    marginBottom: Spacing.md,
  },
  cardTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 11,
    color: '#000000',
    fontWeight: '950',
    letterSpacing: 0.5,
  },
  editBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 11,
    color: '#000000',
    fontWeight: '900',
  },
  detailsList: {
    gap: 12,
  },
  detailItem: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
    paddingBottom: Spacing.sm,
  },
  detailLabel: {
    fontFamily: Typography.displayBold,
    fontSize: 8.5,
    color: '#666666',
    fontWeight: 'bold',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  detailValueBold: {
    fontFamily: Typography.bodyBold,
    fontSize: 14,
    color: '#000000',
    fontWeight: '800',
  },
  detailValue: {
    fontFamily: Typography.body,
    fontSize: 12.5,
    color: '#222222',
    lineHeight: 18,
  },
  form: {
    gap: 12,
  },
  inputWrap: {
    marginBottom: 4,
  },
  inputLabel: {
    fontFamily: Typography.displayBold,
    fontSize: 9,
    color: '#555555',
    fontWeight: 'bold',
    marginBottom: 4,
  },
  textInput: {
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.sm,
    paddingHorizontal: 10,
    height: 42,
    fontSize: 13,
    backgroundColor: '#FFFFFF',
    color: '#000000',
  },
  hoursList: {
    gap: 10,
    marginTop: Spacing.md,
    marginBottom: Spacing.md,
  },
  hoursRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
    paddingBottom: 6,
  },
  hoursDay: {
    fontFamily: Typography.body,
    fontSize: 13,
    color: '#000000',
  },
  hoursVal: {
    fontFamily: Typography.displayBold,
    fontSize: 11.5,
    color: '#000000',
    fontWeight: '900',
  },
  quickNoteBox: {
    backgroundColor: '#1E1E1E', // black alert box
    borderRadius: Radius.md,
    padding: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  quickNoteIcon: {
    fontSize: 16,
  },
  quickNoteTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 9,
    color: '#FFC700',
    fontWeight: '900',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  quickNoteText: {
    fontFamily: Typography.body,
    fontSize: 10.5,
    color: '#FFFFFF',
    lineHeight: 14,
  },
  capabilitiesGrid: {
    marginTop: Spacing.md,
    gap: Spacing.sm,
  },
  gridRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  capabilityBadge: {
    flex: 1,
    backgroundColor: '#FFEFA6',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.md,
    padding: Spacing.md,
    alignItems: 'center',
    gap: 6,
  },
  capabilityText: {
    fontFamily: Typography.displayBold,
    fontSize: 8.5,
    color: '#000000',
    fontWeight: '900',
    textAlign: 'center',
  },
  documentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.md,
    padding: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  documentName: {
    fontFamily: Typography.bodyBold,
    fontSize: 12.5,
    color: '#000000',
    fontWeight: 'bold',
  },
  documentMeta: {
    fontFamily: Typography.displayBold,
    fontSize: 8,
    color: '#666666',
    fontWeight: 'bold',
    marginTop: 2,
  },
  viewDocBtn: {
    width: 32,
    height: 32,
    backgroundColor: '#000000',
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewDocBtnIcon: {
    fontSize: 16,
    color: '#FFFFFF',
  },
  uploadDocBtn: {
    borderWidth: 1.5,
    borderColor: '#000000',
    borderStyle: 'dashed',
    borderRadius: Radius.md,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: Spacing.xs,
  },
  uploadDocText: {
    fontFamily: Typography.displayBold,
    fontSize: 10,
    color: '#000000',
    fontWeight: 'bold',
  },
  developerCard: {
    marginBottom: Spacing.md,
  },
  devResetBtn: {
    backgroundColor: '#FFFBE0',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.md,
    paddingVertical: 12,
    alignItems: 'center',
    borderStyle: 'dashed',
  },
  devResetText: {
    fontFamily: Typography.displayBold,
    fontSize: 11,
    color: '#B31B1B',
    fontWeight: 'bold',
  },
  updateCapacityBtn: {
    backgroundColor: '#000000',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: Radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  updateCapacityText: {
    fontFamily: Typography.displayBold,
    fontSize: 11.5,
    color: '#FFC700', // yellow text
    fontWeight: '900',
  },
  signOutBtn: {
    backgroundColor: '#FFEFA6',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  signOutText: {
    fontFamily: Typography.displayBold,
    fontSize: 10.5,
    color: '#000000',
    fontWeight: '900',
  },
});
