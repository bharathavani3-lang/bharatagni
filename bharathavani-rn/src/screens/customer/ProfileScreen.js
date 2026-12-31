// ─────────────────────────────────────────────
//  BharatAgni – Profile Screen (Customer)
// ─────────────────────────────────────────────

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, StatusBar, NativeModules, Platform, PermissionsAndroid, Image, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LinearGradient from 'react-native-linear-gradient';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../services/supabase';
import {
  checkAllAppPermissions,
  requestLocationPermission,
  requestCameraPermission,
  requestPhotoPermission,
} from '../../services/permissions';
import { Colors, Typography, Shadows } from '../../theme';

export default function ProfileScreen({ navigation }) {
  const { user, signOut } = useAuth();
  const [darkMode, setDarkMode] = React.useState(false);
  const [voiceTrigger, setVoiceTrigger] = React.useState(false);
  const [stats, setStats] = React.useState({ bookings: 0, completed: 0, sosCount: 0 });
  const [perms, setPerms] = React.useState({ location: false, camera: false, photos: false });

  React.useEffect(() => {
    (async () => {
      try {
        const val = await AsyncStorage.getItem('@voice_trigger_enabled');
        setVoiceTrigger(val === 'true');
      } catch (e) {}
      try {
        const status = await checkAllAppPermissions();
        setPerms(status);
      } catch (e) {}
      if (user?.uid) {
        try {
          const { data } = await supabase
            .from('services')
            .select('service_type, status')
            .eq('customer_id', user.uid);
          const rows = data || [];
          setStats({
            bookings: rows.length,
            completed: rows.filter(r => r.status === 'completed').length,
            sosCount: rows.filter(r => String(r.service_type || '').toLowerCase().includes('sos')).length,
          });
        } catch (e) {}
      }
    })();
  }, [user?.uid]);

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'This will permanently remove your BharatAgni profile, location data, and locally saved offline data, and sign you out. Financial ledger records required by law may be retained. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete My Account',
          style: 'destructive',
          onPress: async () => {
            try {
              if (user?.uid) {
                await supabase.from('partner_locations').delete().eq('id', user.uid);
                await supabase.from('users').delete().eq('id', user.uid);
              }
              await AsyncStorage.clear();
              await signOut();
              Alert.alert(
                'Account Deleted',
                'Your profile and device data have been removed. To confirm full auth-credential erasure, email bharathavani3@gmail.com from your registered address.'
              );
            } catch (e) {
              Alert.alert('Delete Failed', e?.message || 'Could not complete deletion right now. Email bharathavani3@gmail.com.');
            }
          },
        },
      ]
    );
  };

  const handlePermissionToggle = async (type) => {
    let granted = false;
    if (type === 'location') granted = await requestLocationPermission();
    else if (type === 'camera') granted = await requestCameraPermission();
    else if (type === 'photos') granted = await requestPhotoPermission();
    const updated = await checkAllAppPermissions();
    setPerms(updated);
    if (!granted && !updated[type]) {
      alert(`Please enable ${type} access in device settings to use this feature.`);
    }
  };

  const toggleVoiceTrigger = async () => {
    const newVal = !voiceTrigger;
    if (newVal) {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
          {
            title: 'Microphone Permission',
            message: 'BharatAgni needs microphone access to listen for "help help" command in background.',
            buttonPositive: 'Allow',
          }
        );
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          alert('Microphone permission denied. Cannot enable background voice SOS.');
          return;
        }
      }
      try {
        if (NativeModules.SOSVoiceTrigger) {
          await NativeModules.SOSVoiceTrigger.startListening();
        }
        await AsyncStorage.setItem('@voice_trigger_enabled', 'true');
        setVoiceTrigger(true);
      } catch (e) {
        alert('Failed to start voice trigger service.');
      }
    } else {
      try {
        if (NativeModules.SOSVoiceTrigger) {
          await NativeModules.SOSVoiceTrigger.stopListening();
        }
        await AsyncStorage.setItem('@voice_trigger_enabled', 'false');
        setVoiceTrigger(false);
      } catch (e) {
        alert('Failed to stop voice trigger service.');
      }
    }
  };

  return (
    <ScrollView style={styles.container} bounces={false} showsVerticalScrollIndicator={false}>
      <StatusBar barStyle="light-content" />
      
      {/* Header */}
      <LinearGradient colors={['#CC4A00', '#FF6000', '#FF9800']} style={styles.header}>
        <View style={styles.avatarContainer}>
          <Text style={styles.avatarEmoji}>👤</Text>
        </View>
        <Text style={styles.userName}>{user?.name || 'BharatAgni User'}</Text>
        <Text style={styles.emailText}>{user?.email || 'No Email'}</Text>
        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>
            {user?.role?.toUpperCase() || 'CUSTOMER'} • {user?.verificationStatus?.toUpperCase() || 'PENDING'}
          </Text>
        </View>
      </LinearGradient>

      <View style={styles.content}>
        {/* Statistics (Real Supabase Counts) */}
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{stats.completed}</Text>
            <Text style={styles.statLbl}>Completed</Text>
          </View>
          <View style={[styles.statBox, styles.statBorder]}>
            <Text style={styles.statVal}>{stats.bookings}</Text>
            <Text style={styles.statLbl}>Bookings</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{stats.sosCount}</Text>
            <Text style={styles.statLbl}>SOS Alerts</Text>
          </View>
        </View>

        {/* App Permissions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>App Permissions</Text>
          <SettingItem
            icon="📍"
            label="Location Access"
            value={perms.location ? 'Allowed ✓' : 'Tap to Allow'}
            onPress={() => handlePermissionToggle('location')}
          />
          <SettingItem
            icon="📷"
            label="Camera Access"
            value={perms.camera ? 'Allowed ✓' : 'Tap to Allow'}
            onPress={() => handlePermissionToggle('camera')}
          />
          <SettingItem
            icon="🖼️"
            label="Photo Library Access"
            value={perms.photos ? 'Allowed ✓' : 'Tap to Allow'}
            onPress={() => handlePermissionToggle('photos')}
          />
        </View>

        {/* Account Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account Settings</Text>
          
          <SettingItem icon="🌓" label="Dark Mode" value={darkMode} onToggle={() => setDarkMode(!darkMode)} isSwitch />
          <SettingItem icon="🎙️" label="Voice Trigger SOS ('Help! Help!')" value={voiceTrigger} onToggle={toggleVoiceTrigger} isSwitch />
          <SettingItem icon="🪪" label="Digital ID Cards" onPress={() => navigation.navigate('DigitalID')} />
          <SettingItem icon="🛡️" label="Accident Insurance" onPress={() => navigation.navigate('AccidentInsurance')} />
          <SettingItem icon="🛡️" label="Identity Verification" value={user?.verificationStatus} onPress={() => navigation.navigate('KYC')} />
          <SettingItem icon="🌍" label="Language" value="English (IN)" />
          <SettingItem icon="ℹ️" label="About Us" onPress={() => navigation.navigate('AboutUs')} />
          <SettingItem icon="📜" label="Privacy Policy" onPress={() => navigation.navigate('Legal', { doc: 'privacy' })} />
          <SettingItem icon="📄" label="Terms & Conditions" onPress={() => navigation.navigate('Legal', { doc: 'terms' })} />
          <SettingItem icon="🗑️" label="Delete Account & Data" onPress={handleDeleteAccount} />
        </View>

        {/* Services Ecosystem */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Services Ecosystem</Text>
          
          <SettingItem icon="💼" label="All Services" onPress={() => navigation.navigate('Services')} />
          <SettingItem icon={require('../../assets/garage_icon.png')} label="Garage & Repair" onPress={() => navigation.navigate('Garage')} />
          <SettingItem icon={require('../../assets/hospital_icon.png')} label="Mobile Hospital" value="Coming Soon" onPress={() => navigation.navigate('Hospital')} />
          <SettingItem icon={require('../../assets/restaurant_icon.png')} label="Restaurants" onPress={() => navigation.navigate('Food')} />
          <SettingItem icon={require('../../assets/hotel_icon.png')} label="Stay & Accommodation" onPress={() => navigation.navigate('Stay')} />
          <SettingItem icon={require('../../assets/helpline_icon.png')} label="Emergency Helplines" onPress={() => navigation.navigate('Directory')} />
        </View>

        {/* Support & Assistant */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Support & Assistant</Text>
          
          <SettingItem icon="🤖" label="AI Assistant (Agni AI)" onPress={() => navigation.navigate('AgniAI')} />
          <SettingItem icon="🎧" label="Customer Support" onPress={() => navigation.navigate('Support')} />
          <SettingItem icon="🤝" label="Switch to Partner (KYC)" onPress={() => navigation.navigate('PartnerRegistration')} />
        </View>

        {/* Profile Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Personal Information</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>User ID</Text>
            <Text style={styles.infoValue} numberOfLines={1}>{user?.uid || '—'}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Phone</Text>
            <Text style={styles.infoValue}>{user?.phone || '—'}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Joined</Text>
            <Text style={styles.infoValue}>
              {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-IN') : '—'}
            </Text>
          </View>
        </View>

        <TouchableOpacity 
          style={styles.signOutBtn}
          onPress={signOut}
        >
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>

        <Text style={styles.version}>BharatAgni v1.0.0</Text>
        <View style={{ height: 40 }} />
      </View>
    </ScrollView>
  );
}

function SettingItem({ icon, label, value, onToggle, onPress, isSwitch }) {
  const isImageIcon = typeof icon === 'number' || (icon && icon.uri);
  return (
    <TouchableOpacity style={styles.settingItem} onPress={onPress || onToggle} activeOpacity={0.7}>
      <View style={[styles.settingIconWrap, isImageIcon && { width: 42, height: 42, borderRadius: 12, overflow: 'hidden', borderWidth: 1.5, borderColor: '#000000', backgroundColor: '#FFFBE0' }]}>
        {isImageIcon ? (
          <Image source={icon} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
        ) : (
          <Text style={{ fontSize: 16 }}>{icon}</Text>
        )}
      </View>
      <Text style={styles.settingLabel}>{label}</Text>
      {isSwitch ? (
        <View style={[styles.switch, value && { backgroundColor: Colors.saffron, borderColor: Colors.saffron }]}>
          <View style={[styles.switchKnob, value && { transform: [{ translateX: 18 }] }]} />
        </View>
      ) : (
        <Text style={styles.settingVal}>{value || '→'}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.offWhite },
  header: { 
    paddingTop: 60, paddingBottom: 40, 
    alignItems: 'center', justifyContent: 'center',
    borderBottomLeftRadius: 32, borderBottomRightRadius: 32,
    ...Shadows.saffron,
  },
  avatarContainer: {
    width: 96, height: 96, borderRadius: 48,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 16, borderWidth: 3, borderColor: 'rgba(255,255,255,0.6)',
  },
  avatarEmoji: { fontSize: 48 },
  userName:  { fontFamily: Typography.displayBold, fontSize: 22, color: Colors.white, fontWeight: '900' },
  emailText: { fontFamily: Typography.body, fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  roleBadge: {
    backgroundColor: 'rgba(0,0,0,0.15)',
    paddingHorizontal: 14, paddingVertical: 5,
    borderRadius: 20, marginTop: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
  },
  roleText: { fontFamily: Typography.bodyBold, fontSize: 10, color: Colors.white, letterSpacing: 1.2 },
  
  content: { padding: 20, width: '100%', maxWidth: 680, alignSelf: 'center' },
  
  statsRow: {
    flexDirection: 'row', backgroundColor: Colors.white,
    borderRadius: 20, paddingVertical: 18,
    marginTop: -45, ...Shadows.card,
  },
  statBox:    { flex: 1, alignItems: 'center' },
  statBorder: { borderLeftWidth: 1, borderRightWidth: 1, borderColor: '#F0F0F0' },
  statVal:    { fontFamily: Typography.displayBold, fontSize: 18, color: Colors.saffron, fontWeight: '800' },
  statLbl:    { fontFamily: Typography.body, fontSize: 11, color: Colors.muted, marginTop: 2 },

  section: { marginBottom: 28 },
  sectionTitle: {
    fontFamily: Typography.displayBold, fontSize: 15,
    color: Colors.dark, marginBottom: 14, fontWeight: '800',
  },
  
  settingItem: {
    flexDirection: 'row', alignItems: 'center', 
    backgroundColor: Colors.white, padding: 14,
    borderRadius: 16, marginBottom: 10, ...Shadows.card,
  },
  settingIconWrap: { width: 36, height: 36, borderRadius: 10, backgroundColor: Colors.offWhite, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  settingLabel:    { flex: 1, fontFamily: Typography.bodyBold, fontSize: 13.5, color: Colors.dark },
  settingVal:      { fontFamily: Typography.body, fontSize: 13, color: Colors.muted },
  
  switch: { width: 42, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#DDD', backgroundColor: '#EEE', padding: 2 },
  switchKnob: { width: 16, height: 16, borderRadius: 8, backgroundColor: Colors.white, ...Shadows.card },

  infoRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 12, borderBottomWidth: 1.5, borderBottomColor: '#F0F0F0',
  },
  infoLabel: { fontFamily: Typography.body, fontSize: 13, color: Colors.muted },
  infoValue: { fontFamily: Typography.bodyBold, fontSize: 13, color: Colors.dark, flex: 1, textAlign: 'right', marginLeft: 20 },

  signOutBtn: {
    backgroundColor: '#FFF5F5', borderRadius: 18,
    paddingVertical: 16, alignItems: 'center',
    borderWidth: 1.5, borderColor: '#FFE0E0', marginTop: 10,
  },
  signOutText: { fontFamily: Typography.bodyBold, fontSize: 15, color: '#FF4D4F' },
  version: { textAlign: 'center', marginTop: 32, fontFamily: Typography.body, fontSize: 11, color: Colors.muted },
});
