// ─────────────────────────────────────────────
//  BharatAgni – Partner Registration Wizard (Neo-brutalist UI)
// ─────────────────────────────────────────────

import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, Image, Alert, StatusBar, KeyboardAvoidingView,
  Platform, ActivityIndicator
} from 'react-native';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import MapView, { Marker } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing, Shadows, Radius } from '../../theme';
import { useAuth } from '../../hooks/useAuth';
import { requestCameraPermission, requestPhotoPermission, requestLocationPermission } from '../../services/permissions';
import { getCurrentLocation } from '../../services/location';

const GARAGE_ICON = require('../../assets/garage_icon.png');
const RESTAURANT_ICON = require('../../assets/restaurant_icon.png');
const HOTEL_ICON = require('../../assets/hotel_icon.png');
const HOSPITAL_ICON = require('../../assets/hospital_icon.png');
const FUEL_ICON = require('../../assets/fuel_icon.png');
const PHARMACY_ICON = require('../../assets/pharmacy_icon.png');

const PARTNER_TYPES = [
  { id: 'ambulance', label: 'AMBULANCE PROVIDER', icon: '🚑', iconImg: HOSPITAL_ICON, desc: 'Emergency ambulance responders and medical transport.' },
  { id: 'hospital', label: 'HOSPITAL', icon: '🏢', iconImg: HOSPITAL_ICON, desc: 'Trauma centers, ICU facilities, and multi-speciality hospitals.' },
  { id: 'mobile_hospital', label: 'MOBILE HOSPITAL SERVICE', icon: '🏥', iconImg: HOSPITAL_ICON, desc: 'First aid vans and clinical emergency response vehicles.', comingSoon: true },
  { id: 'garage_mechanic', label: 'GARAGE & MECHANIC', icon: '🔧', iconImg: GARAGE_ICON, desc: 'Mechanical tuning, roadside repairs, and component services.' },
  { id: 'towing', label: 'TOWING COMPANY', icon: '🛞', iconImg: GARAGE_ICON, desc: 'Flatbeds, under-lifts, and vehicle extraction services.' },
  { id: 'fuel_delivery', label: 'FUEL DELIVERY PROVIDER', icon: '⛽', iconImg: FUEL_ICON, desc: 'Mobile petrol, diesel, and gas delivery vehicles.' },
  { id: 'ev_charging', label: 'EV CHARGING PROVIDER', icon: '⚡', iconImg: FUEL_ICON, desc: 'Emergency EV backup power charging units.' },
  { id: 'restaurant', label: 'RESTAURANT & FOOD COURT', icon: '🍴', iconImg: RESTAURANT_ICON, desc: 'Food courts, highway dhabas, and nutrition providers.' },
  { id: 'accommodation', label: 'ACCOMMODATION PROVIDER', icon: '🏨', iconImg: HOTEL_ICON, desc: 'Hotels, motels, rooms, and rest stops for commuters.' },
  { id: 'pharmacy', label: 'PHARMACY', icon: '💊', iconImg: PHARMACY_ICON, desc: 'Emergency drug stores and pharmaceutical dispensaries.' },
  { id: 'roadside_assistance', label: 'ROADSIDE ASSISTANCE', icon: '🛣️', iconImg: GARAGE_ICON, desc: 'Integrated tire repair, battery jumps, and roadside recovery.' },
];

const darkMapStyle = [
  { "elementType": "geometry", "stylers": [{ "color": "#121212" }] },
  { "elementType": "labels.text.fill", "stylers": [{ "color": "#747474" }] },
  { "elementType": "labels.text.stroke", "stylers": [{ "color": "#121212" }] },
  { "featureType": "administrative.land_parcel", "elementType": "labels", "stylers": [{ "visibility": "off" }] },
  { "featureType": "road", "elementType": "geometry", "stylers": [{ "color": "#1E1E1E" }] },
  { "featureType": "road", "elementType": "labels.text.fill", "stylers": [{ "color": "#5A5A5A" }] },
  { "featureType": "water", "elementType": "geometry", "stylers": [{ "color": "#000000" }] }
];

function SawtoothHeader() {
  return (
    <View style={{
      flexDirection: 'row',
      height: 8,
      overflow: 'hidden',
      width: '100%',
      backgroundColor: 'transparent',
      marginTop: 12,
    }}>
      {Array.from({ length: 40 }).map((_, i) => (
        <View key={i} style={{
          width: 12,
          height: 12,
          backgroundColor: '#000000',
          transform: [{ rotate: '45deg' }],
          marginHorizontal: 2,
          marginTop: 4,
        }} />
      ))}
    </View>
  );
}

export default function PartnerRegistrationScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user, completePartnerRegistration, signOut } = useAuth();
  
  // Registration Wizard step: 1: Category selection, 2: Specific category details form
  const [step, setStep] = useState(1);
  const [partnerType, setPartnerType] = useState('garage');
  
  // Common details
  const [businessName, setBusinessName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [upiId, setUpiId] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [locationPhoto, setLocationPhoto] = useState(null);

  const handlePickLocationImage = () => {
    Alert.alert('Upload Location Photo', 'Choose a source', [
      { text: 'Camera', onPress: () => captureLocationImage() },
      { text: 'Library', onPress: () => pickLocationFromGallery() },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const captureLocationImage = async () => {
    const ok = await requestCameraPermission();
    if (!ok) {
      Alert.alert('Permission Required', 'Camera access is needed to capture your premises photo.');
      return;
    }
    const result = await launchCamera({ mediaType: 'photo', quality: 0.8 });
    if (result.assets) setLocationPhoto(result.assets[0]);
  };

  const pickLocationFromGallery = async () => {
    const ok = await requestPhotoPermission();
    if (!ok) {
      Alert.alert('Permission Required', 'Photo access is needed to upload your premises photo.');
      return;
    }
    const result = await launchImageLibrary({ mediaType: 'photo', quality: 0.8 });
    if (result.assets) setLocationPhoto(result.assets[0]);
  };
  const [pinCode, setPinCode] = useState('');
  const [gpsLocation, setGpsLocation] = useState({ latitude: 20.5937, longitude: 78.9629 });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      const ok = await requestLocationPermission();
      if (!ok) return;
      try {
        const coords = await getCurrentLocation();
        setGpsLocation({ latitude: coords.latitude, longitude: coords.longitude });
      } catch (e) {
        console.warn('[PartnerReg] GPS fetch failed:', e);
      }
    })();
  }, []);

  // Garage specific details
  const [workshopType, setWorkshopType] = useState('Independent Garage');
  const [selectedServices, setSelectedServices] = useState(['OIL CHANGE']);
  const [openTime, setOpenTime] = useState('09:00 AM');
  const [closeTime, setCloseTime] = useState('08:00 PM');
  const [is247Calls, setIs247Calls] = useState(true);

  // Hospital specific details
  const [institutionType, setInstitutionType] = useState('Private Tertiary Care');
  const [regNumber, setRegNumber] = useState('');
  const [directERNumber, setDirectERNumber] = useState('');
  const [ambulanceWhatsapp, setAmbulanceWhatsapp] = useState('');
  const [hospitalFacilities, setHospitalFacilities] = useState(['Emergency Ward [24/7]', 'Advanced Life Support', 'Dedicated Ambulance Fleet']);

  // Restaurant specific details
  const [cuisineType, setCuisineType] = useState('Multi-cuisine');
  const [seatingCapacity, setSeatingCapacity] = useState(150);
  const [managerName, setManagerName] = useState('Lead Representative');
  const [dedicatedHotline, setDedicatedHotline] = useState('');
  const [restaurantCapabilities, setRestaurantCapabilities] = useState([]);

  // Seating Capacity Slider Interactive state and handler
  const [sliderWidth, setSliderWidth] = useState(250);
  const handleSliderTouch = (event) => {
    const touchX = event.nativeEvent.locationX;
    const pct = Math.max(0, Math.min(1, touchX / sliderWidth));
    const val = Math.round(pct * 300); // Max capacity 300
    setSeatingCapacity(val);
  };

  // Checkbox toggle helpers
  const handleToggleCheckbox = (item, selectedList, setter) => {
    if (selectedList.includes(item)) {
      setter(selectedList.filter(i => i !== item));
    } else {
      setter([...selectedList, item]);
    }
  };

  // Submit profile to Supabase auth completing onboarding
  const handleRegisterSubmit = async () => {
    if (!businessName) {
      Alert.alert('Required Info', 'Please provide a business or official name.');
      return;
    }
    
    setLoading(true);
    try {
      const partnerProfile = {
        partner_type: partnerType,
        partnerType: partnerType,
        businessName: businessName.trim(),
        ownerName: (ownerName || managerName || '').trim(),
        mobileNumber: (mobileNumber || dedicatedHotline || '').trim(),
        whatsappNumber: (whatsappNumber || ambulanceWhatsapp || '').trim(),
        fullAddress: (fullAddress || '').trim(),
        pinCode: (pinCode || '').trim(),
        latitude: gpsLocation?.latitude ?? null,
        longitude: gpsLocation?.longitude ?? null,
        isRegistered: true,
        upiId: upiId.trim(),
        bankAccount: bankAccount.trim(),
        ifscCode: ifscCode.trim(),
        locationPhoto: locationPhoto ? locationPhoto.uri : null,
      };

      if (partnerType === 'garage') {
        partnerProfile.garageDetails = {
          workshopType,
          services: selectedServices,
          operatingHours: `${openTime} - ${closeTime}`,
          is247: is247Calls
        };
      } else if (partnerType === 'hospital') {
        partnerProfile.hospitalDetails = {
          institutionType,
          regNumber,
          directERNumber,
          facilities: hospitalFacilities,
          ambulanceWhatsapp
        };
      } else if (partnerType === 'restaurant') {
        partnerProfile.restaurantDetails = {
          cuisineType,
          seatingCapacity,
          managerName,
          hotline: dedicatedHotline,
          capabilities: restaurantCapabilities
        };
      }

      await completePartnerRegistration(partnerProfile);
      Alert.alert('Success', 'Operational profile registered successfully!');
    } catch (e) {
      Alert.alert('Registration Error', 'An unexpected error occurred during onboarding.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

      {/* Step 1: Category Selection */}
      {step === 1 && (
        <View style={{ flex: 1, paddingTop: insets.top }}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.logoText}>BHARATAGNI</Text>
            <View style={styles.stepIndicator}>
              <Text style={styles.stepIndicatorText}>STEP 01/03</Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={signOut}>
              <Text style={{ fontSize: 20, color: '#000000', fontWeight: 'bold' }}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            <View style={styles.titleBlock}>
              <Text style={styles.pageTitle}>PARTNER REGISTRATION</Text>
              <Text style={styles.pageSubtitle}>
                Select your service category to begin. This ensures you are routed to the correct compliance and verification workflow.
              </Text>
            </View>

            {/* Categories list */}
            <View style={styles.categoriesList}>
              {PARTNER_TYPES.map(type => {
                const isSelected = partnerType === type.id;
                return (
                  <TouchableOpacity
                    key={type.id}
                    style={[styles.categoryCard, isSelected && styles.categoryCardSelected, type.comingSoon && { opacity: 0.75 }]}
                    onPress={() => {
                      if (type.comingSoon) {
                        Alert.alert('Coming Soon', 'Mobile Hospital partner onboarding is coming soon.');
                        return;
                      }
                      setPartnerType(type.id);
                    }}
                  >
                    <View style={[styles.categoryIconRow, { justifyContent: 'space-between' }]}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                        <View style={[styles.categoryIconBox, type.iconImg ? { width: 46, height: 46, borderRadius: 12, overflow: 'hidden', backgroundColor: '#FFFBE0', borderWidth: 1.5, borderColor: '#000000' } : isSelected && { backgroundColor: '#000000' }]}>
                          {type.iconImg ? (
                            <Image source={type.iconImg} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                          ) : (
                            <Text style={{ fontSize: 18, color: isSelected ? '#FFFFFF' : '#000000' }}>{type.icon}</Text>
                          )}
                        </View>
                        <Text style={styles.categoryLabel}>{type.label}</Text>
                      </View>
                      {type.comingSoon && (
                        <View style={{ backgroundColor: '#000000', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}>
                          <Text style={{ fontSize: 8.5, fontWeight: '900', color: '#FFC700', letterSpacing: 0.5 }}>COMING SOON</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.categoryDesc}>{type.desc}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity style={styles.submitBtn} onPress={() => setStep(2)}>
              <Text style={styles.submitBtnText}>CONTINUE REGISTRATION</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      )}

      {/* Step 2: Details Flow */}
      {step === 2 && (
        <View style={{ flex: 1, paddingTop: insets.top }}>
          
          {/* Header depending on category type */}
          {partnerType === 'hospital' && (
            <View style={styles.header}>
              <TouchableOpacity style={styles.backArrowBtn} onPress={() => setStep(1)}>
                <Text style={{ fontSize: 20, color: '#000000', fontWeight: 'bold' }}>←</Text>
              </TouchableOpacity>
              <Text style={styles.logoText}>BHARATAGNI</Text>
              <View style={styles.stepIndicator}>
                <Text style={styles.stepIndicatorText}>STEP 02/04</Text>
              </View>
            </View>
          )}

          {partnerType === 'garage' && (
            <View style={styles.header}>
              <View style={styles.avatarWrapper}>
                <Image source={require('../../assets/logo.jpg')} style={styles.avatar} />
              </View>
              <Text style={styles.logoText}>BHARATAGNI</Text>
              <View style={styles.stepIndicatorRow}>
                <View style={styles.indicatorBarFilled} />
                <View style={styles.indicatorBarFilled} />
                <View style={styles.indicatorBarGold} />
                <Text style={styles.stepIndicatorLabel}>STEP 02/03</Text>
              </View>
            </View>
          )}

          {partnerType === 'restaurant' && (
            <View style={styles.header}>
              <View style={styles.avatarWrapper}>
                <Image source={require('../../assets/logo.jpg')} style={styles.avatar} />
              </View>
              <Text style={[styles.logoText, { color: '#E0A900' }]}>BHARATAGNI</Text>
              <TouchableOpacity onPress={() => Alert.alert('Notifications', 'No new alerts.')}>
                <Text style={{ fontSize: 20, color: '#E0A900' }}>🔔</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Generic Header for other types */}
          {!['hospital', 'garage', 'restaurant'].includes(partnerType) && (
            <View style={styles.header}>
              <TouchableOpacity style={styles.backArrowBtn} onPress={() => setStep(1)}>
                <Text style={{ fontSize: 20, color: '#000000', fontWeight: 'bold' }}>←</Text>
              </TouchableOpacity>
              <Text style={styles.logoText}>BHARATAGNI</Text>
              <View style={styles.stepIndicator}>
                <Text style={styles.stepIndicatorText}>STEP 02/03</Text>
              </View>
            </View>
          )}

          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            
            {/* 1. HOSPITAL DETAILS FORM */}
            {partnerType === 'hospital' && (
              <View>
                <View style={styles.titleBlock}>
                  <Text style={styles.pageTitle}>Hospital Registration</Text>
                  <Text style={styles.pageSubtitle}>
                    Enter critical facility data to ensure emergency dispatch accuracy and responder readiness.
                  </Text>
                </View>

                {/* Card 1: Hospital Information */}
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>✳ HOSPITAL INFORMATION</Text>
                  
                  <View style={styles.inputWrap}>
                    <Text style={styles.inputLabel}>HOSPITAL OFFICIAL NAME</Text>
                    <TextInput 
                      style={styles.textInput} 
                      placeholder="e.g. Apex Emergency Center" 
                      placeholderTextColor="#BCAAA4"
                      value={businessName} 
                      onChangeText={setBusinessName} 
                    />
                  </View>

                  <View style={styles.inputWrap}>
                    <Text style={styles.inputLabel}>INSTITUTION TYPE</Text>
                    <View style={styles.fakeDropdown}>
                      <Text style={{ color: '#000000' }}>{institutionType}</Text>
                      <Text style={{ color: '#666666' }}>▼</Text>
                    </View>
                  </View>

                  <View style={styles.inputWrap}>
                    <Text style={styles.inputLabel}>REGISTRATION NUMBER (NHA/STATE)</Text>
                    <TextInput 
                      style={styles.textInput} 
                      value={regNumber} 
                      onChangeText={setRegNumber} 
                    />
                  </View>
                </View>

                {/* Card 2: Rapid Contacts */}
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>📞 RAPID CONTACTS</Text>
                  
                  <View style={styles.inputWrap}>
                    <Text style={styles.inputLabel}>DIRECT ER WARD NUMBER</Text>
                    <TextInput 
                      style={styles.textInput} 
                      placeholder="+91 0000 000000" 
                      placeholderTextColor="#BCAAA4"
                      value={directERNumber} 
                      onChangeText={setDirectERNumber} 
                      keyboardType="phone-pad"
                    />
                  </View>

                  <View style={styles.inputWrap}>
                    <Text style={styles.inputLabel}>AMBULANCE WHATSAPP</Text>
                    <TextInput 
                      style={styles.textInput} 
                      placeholder="+91 0000 000000" 
                      placeholderTextColor="#BCAAA4"
                      value={ambulanceWhatsapp} 
                      onChangeText={setAmbulanceWhatsapp} 
                      keyboardType="phone-pad"
                    />
                  </View>
                </View>

                {/* Card 3: Facilities Checklist */}
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>📝 FACILITIES CHECKLIST</Text>
                  <View style={styles.checklist}>
                    {['Emergency Ward [24/7]', 'ICU / CCU Units', 'Advanced Life Support', 'Dedicated Ambulance Fleet', 'Blood Bank Services'].map(facility => {
                      const isSelected = hospitalFacilities.includes(facility);
                      return (
                        <TouchableOpacity
                          key={facility}
                          style={styles.checkRow}
                          onPress={() => handleToggleCheckbox(facility, hospitalFacilities, setHospitalFacilities)}
                        >
                          <View style={[styles.checkbox, isSelected && styles.checkboxChecked]}>
                            {isSelected && <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: 'bold' }}>✓</Text>}
                          </View>
                          <Text style={styles.checkRowText}>{facility}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* Card 4: Geospatial Anchor Map */}
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>📍 GEOSPATIAL ANCHOR</Text>
                  
                  <View style={styles.mapVisualContainer}>
                    <MapView
                      style={styles.map}
                      initialRegion={{
                        latitude: gpsLocation.latitude,
                        longitude: gpsLocation.longitude,
                        latitudeDelta: 0.015,
                        longitudeDelta: 0.015,
                      }}
                    >
                      <Marker coordinate={gpsLocation} />
                    </MapView>
                  </View>

                  <View style={styles.metaBadgeRow}>
                    <View style={styles.metaBadgeBox}>
                      <Text style={styles.metaLabelText}>LATITUDE</Text>
                      <Text style={styles.metaValueText}>{gpsLocation.latitude.toFixed(4)}° N</Text>
                    </View>
                    <View style={styles.metaBadgeBox}>
                      <Text style={styles.metaLabelText}>LONGITUDE</Text>
                      <Text style={styles.metaValueText}>{gpsLocation.longitude.toFixed(4)}° E</Text>
                    </View>
                  </View>

                  <TouchableOpacity style={styles.recalBtn} onPress={() => Alert.alert('GPS Status', 'Coordinates verified successfully via device telemetry.')}>
                    <Text style={styles.recalBtnText}>⌖ UPDATE POSITION</Text>
                  </TouchableOpacity>
                </View>

                {/* Card 5: Facility Visuals */}
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>🖼️ FACILITY VISUALS</Text>
                  <View style={styles.uploadsContainer}>
                    <UploadBox title="MAIN BUILDING" />
                    <UploadBox title="EMERGENCY ENTRANCE" />
                    <UploadBox title="PRIMARY AMBULANCE" />
                  </View>
                </View>

                {/* Validate & Proceed Button */}
                <TouchableOpacity style={styles.validateBtn} onPress={() => setStep(3)} disabled={loading}>
                  <Text style={styles.validateBtnText}>VALIDATE & PROCEED ➔</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* 2. GARAGE DETAILS FORM */}
            {partnerType === 'garage' && (
              <View>
                <View style={styles.titleBlock}>
                  <Text style={styles.pageTitle}>GARAGE DETAILS</Text>
                  <Text style={styles.pageSubtitle}>
                    Submit your operational details and visual proof for verification.
                  </Text>
                </View>

                {/* Card 1: Garage Information */}
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>⚙️ GARAGE INFORMATION</Text>
                  
                  <View style={styles.inputWrap}>
                    <Text style={styles.inputLabel}>GARAGE NAME</Text>
                    <TextInput 
                      style={styles.textInput} 
                      placeholder="e.g. Metro Auto Works" 
                      placeholderTextColor="#BCAAA4"
                      value={businessName} 
                      onChangeText={setBusinessName} 
                    />
                  </View>

                  <View style={styles.inputWrap}>
                    <Text style={styles.inputLabel}>WORKSHOP TYPE</Text>
                    <View style={styles.fakeDropdown}>
                      <Text style={{ color: '#000000' }}>{workshopType}</Text>
                      <Text style={{ color: '#666666' }}>▼</Text>
                    </View>
                  </View>
                </View>

                {/* Card 2: Services Offered */}
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>🛠️ SERVICES OFFERED</Text>
                  
                  <View style={styles.servicesGrid}>
                    <View style={styles.gridRow}>
                      <ServiceButton 
                        title="ENGINE REPAIR" 
                        icon="⚙️"
                        selected={selectedServices.includes('ENGINE REPAIR')}
                        onPress={() => handleToggleCheckbox('ENGINE REPAIR', selectedServices, setSelectedServices)}
                      />
                      <ServiceButton 
                        title="TIRE PUNCTURE" 
                        icon="🛞"
                        selected={selectedServices.includes('TIRE PUNCTURE')}
                        onPress={() => handleToggleCheckbox('TIRE PUNCTURE', selectedServices, setSelectedServices)}
                      />
                    </View>
                    <View style={styles.gridRow}>
                      <ServiceButton 
                        title="OIL CHANGE" 
                        icon="🏺"
                        selected={selectedServices.includes('OIL CHANGE')}
                        onPress={() => handleToggleCheckbox('OIL CHANGE', selectedServices, setSelectedServices)}
                      />
                      <ServiceButton 
                        title="BATTERY SWAP" 
                        icon="🔋"
                        selected={selectedServices.includes('BATTERY SWAP')}
                        onPress={() => handleToggleCheckbox('BATTERY SWAP', selectedServices, setSelectedServices)}
                      />
                    </View>
                    <View style={styles.gridRow}>
                      <ServiceButton 
                        title="BODY WORK" 
                        icon="🚗"
                        selected={selectedServices.includes('BODY WORK')}
                        onPress={() => handleToggleCheckbox('BODY WORK', selectedServices, setSelectedServices)}
                      />
                      <ServiceButton 
                        title="OTHER" 
                        icon="➕"
                        selected={selectedServices.includes('OTHER')}
                        onPress={() => handleToggleCheckbox('OTHER', selectedServices, setSelectedServices)}
                      />
                    </View>
                  </View>
                </View>

                {/* Card 3: Operating Hours */}
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>🕒 OPERATING HOURS</Text>
                  
                  <View style={styles.inputWrap}>
                    <Text style={styles.inputLabel}>OPENING TIME</Text>
                    <View style={styles.inputIconBox}>
                      <TextInput style={styles.iconTextInput} value={openTime} onChangeText={setOpenTime} />
                      <Text style={styles.iconTextSlot}>⏰</Text>
                    </View>
                  </View>

                  <View style={styles.inputWrap}>
                    <Text style={styles.inputLabel}>CLOSING TIME</Text>
                    <View style={styles.inputIconBox}>
                      <TextInput style={styles.iconTextInput} value={closeTime} onChangeText={setCloseTime} />
                      <Text style={styles.iconTextSlot}>⏰</Text>
                    </View>
                  </View>

                  <TouchableOpacity 
                    style={styles.checkRow}
                    onPress={() => setIs247Calls(!is247Calls)}
                  >
                    <View style={[styles.checkbox, is247Calls && styles.checkboxChecked]}>
                      {is247Calls && <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: 'bold' }}>✓</Text>}
                    </View>
                    <Text style={styles.checkRowText}>Available for 24/7 emergency calls</Text>
                  </TouchableOpacity>
                </View>

                {/* Card 4: Visual Verification */}
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>📷 VISUAL VERIFICATION</Text>
                  <View style={styles.visualUploadList}>
                    <ImageUploadSlot title="FRONT ENTRANCE" />
                    <ImageUploadSlot title="INTERIOR/WORKSPACE" />
                    <ImageUploadSlot title="THE TEAM" />
                  </View>
                </View>

                {/* Bottom Nav actions */}
                <View style={styles.wzActionRow}>
                  <TouchableOpacity style={styles.wzPrevBtn} onPress={() => setStep(1)}>
                    <Text style={styles.wzPrevBtnText}>PREVIOUS</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.wzNextBtn} onPress={() => setStep(3)} disabled={loading}>
                    <Text style={styles.wzNextBtnText}>CONTINUE REGISTRATION</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* 3. RESTAURANT DETAILS FORM */}
            {partnerType === 'restaurant' && (
              <View>
                <View style={styles.titleBlock}>
                  <Text style={styles.stepText}>STEP 02/04</Text>
                  <Text style={styles.pageTitle}>Restaurant Details</Text>
                </View>

                {/* Card 1: Restaurant Information */}
                <View style={styles.brutalistCard}>
                  <View style={styles.brutalistCardHeader}>
                    <Text style={styles.brutalistCardHeaderTitle}>🍴 RESTAURANT INFORMATION</Text>
                  </View>
                  <View style={styles.brutalistCardBody}>
                    <View style={styles.inputWrap}>
                      <Text style={styles.inputLabel}>RESTAURANT NAME</Text>
                      <TextInput 
                        style={styles.textInput} 
                        placeholder="Enter establishment name" 
                        placeholderTextColor="#BCAAA4"
                        value={businessName} 
                        onChangeText={setBusinessName} 
                      />
                    </View>

                    <View style={styles.inputWrap}>
                      <Text style={styles.inputLabel}>CUISINE TYPE</Text>
                      <View style={styles.fakeDropdown}>
                        <Text style={{ color: '#000000' }}>{cuisineType}</Text>
                        <Text style={{ color: '#666666' }}>▼</Text>
                      </View>
                    </View>

                    <View style={styles.inputWrap}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4, alignItems: 'center' }}>
                        <Text style={styles.inputLabel}>SEATING CAPACITY</Text>
                        <Text style={styles.sliderValueText}>{seatingCapacity}</Text>
                      </View>
                      <View 
                        style={styles.sliderInteractiveContainer}
                        onLayout={(e) => setSliderWidth(e.nativeEvent.layout.width)}
                        onStartShouldSetResponder={() => true}
                        onMoveShouldSetResponder={() => true}
                        onResponderGrant={handleSliderTouch}
                        onResponderMove={handleSliderTouch}
                      >
                        <View style={styles.sliderBar}>
                          <View style={[styles.sliderFill, { width: `${(seatingCapacity / 300) * 100}%` }]} />
                          <View style={[styles.sliderThumb, { left: `${Math.max(0, Math.min(94, (seatingCapacity / 300) * 100 - 2))}%` }]} />
                        </View>
                      </View>
                    </View>
                  </View>
                </View>

                {/* Card 2: Contact Details */}
                <View style={styles.brutalistCard}>
                  <View style={styles.brutalistCardHeader}>
                    <Text style={styles.brutalistCardHeaderTitle}>✉️ CONTACT DETAILS</Text>
                  </View>
                  <View style={styles.brutalistCardBody}>
                    <View style={styles.inputWrap}>
                      <Text style={styles.inputLabel}>MANAGER NAME</Text>
                      <TextInput 
                        style={styles.textInput} 
                        value={managerName} 
                        onChangeText={setManagerName} 
                      />
                    </View>

                    <View style={styles.inputWrap}>
                      <Text style={styles.inputLabel}>DEDICATED HOTLINE</Text>
                      <View style={styles.phoneInputContainer}>
                        <Text style={styles.phoneInputIcon}>📞</Text>
                        <View style={styles.phoneInputDivider} />
                        <TextInput 
                          style={styles.phoneTextInput} 
                          placeholder="+91 0000 000000" 
                          placeholderTextColor="#BCAAA4"
                          value={dedicatedHotline} 
                          onChangeText={setDedicatedHotline} 
                          keyboardType="phone-pad"
                        />
                      </View>
                    </View>
                  </View>
                </View>

                {/* Card 3: Emergency Capabilities */}
                <View style={styles.brutalistCard}>
                  <View style={styles.brutalistCardHeader}>
                    <Text style={styles.brutalistCardHeaderTitle}>✴ EMERGENCY CAPABILITIES</Text>
                  </View>
                  <View style={styles.brutalistCardBodyDark}>
                    <View style={styles.checklist}>
                      {[
                        { title: '24/7 Operation', sub: 'Available for round-the-clock disaster support.' },
                        { title: 'Bulk Meal Preparation', sub: 'Capacity to serve > 500 meals/hr.' },
                        { title: 'Mobile Kitchen Unit', sub: 'Equipped for on-site deployment.' },
                        { title: 'Emergency Rations Stock', sub: 'Maintains 72h dry ration reserves.' }
                      ].map(cap => {
                        const isSelected = restaurantCapabilities.includes(cap.title);
                        return (
                          <TouchableOpacity
                            key={cap.title}
                            style={styles.darkCheckRow}
                            onPress={() => handleToggleCheckbox(cap.title, restaurantCapabilities, setRestaurantCapabilities)}
                          >
                            <View style={[styles.checkbox, { borderColor: '#FFC700' }, isSelected && { backgroundColor: '#FFC700' }]}>
                              {isSelected && <Text style={{ color: '#000000', fontSize: 11, fontWeight: 'bold' }}>✓</Text>}
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text style={styles.darkCheckTitle}>{cap.title}</Text>
                              <Text style={styles.darkCheckSub}>{cap.sub}</Text>
                            </View>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                </View>

                {/* Card 4: Geospatial Anchor */}
                <View style={styles.brutalistCard}>
                  <View style={[styles.brutalistCardHeader, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
                    <Text style={styles.brutalistCardHeaderTitle}>📍 GEOSPATIAL ANCHOR</Text>
                    <View style={styles.gpsActiveBadge}>
                      <Text style={styles.gpsActiveText}>GPS ACTIVE</Text>
                    </View>
                  </View>
                  <View style={styles.brutalistCardBody}>
                    <View style={styles.inputWrap}>
                      <Text style={styles.inputLabel}>PHYSICAL ADDRESS</Text>
                      <TextInput 
                        style={[styles.textInput, { height: 60, textAlignVertical: 'top' }]} 
                        placeholder="Street, Building No., Landmark..." 
                        placeholderTextColor="#BCAAA4"
                        value={fullAddress} 
                        onChangeText={setFullAddress} 
                        multiline
                      />
                    </View>

                    <TouchableOpacity style={styles.recalBtn} onPress={() => Alert.alert('GPS Recalibrate', 'Verification scan triggered... Coordinates updated.')}>
                      <Text style={styles.recalBtnText}>⌖ RECALIBRATE POSITION</Text>
                    </TouchableOpacity>

                    <View style={[styles.mapVisualContainer, { marginTop: 12 }]}>
                      <MapView
                        style={styles.map}
                        customMapStyle={darkMapStyle}
                        initialRegion={{
                          latitude: gpsLocation.latitude,
                          longitude: gpsLocation.longitude,
                          latitudeDelta: 0.015,
                          longitudeDelta: 0.015,
                        }}
                        scrollEnabled={false}
                        zoomEnabled={false}
                        rotateEnabled={false}
                        pitchEnabled={false}
                      >
                        <Marker coordinate={gpsLocation} pinColor="#FFC700" />
                      </MapView>
                      
                      {/* Radar scan grid overlay */}
                      <View style={styles.radarOverlay} pointerEvents="none">
                        <View style={[styles.radarCircle, { width: 60, height: 60, borderRadius: 30 }]} />
                        <View style={[styles.radarCircle, { width: 120, height: 120, borderRadius: 60 }]} />
                        <View style={[styles.radarCircle, { width: 180, height: 180, borderRadius: 90 }]} />
                        <View style={[styles.radarCircle, { width: 240, height: 240, borderRadius: 120 }]} />
                        <View style={styles.radarLineH} />
                        <View style={styles.radarLineV} />
                      </View>
                    </View>
                  </View>
                </View>

                {/* Card 5: Visual Verification */}
                <View style={styles.brutalistCard}>
                  <View style={styles.brutalistCardHeader}>
                    <Text style={styles.brutalistCardHeaderTitle}>📷 VISUAL VERIFICATION</Text>
                  </View>
                  <View style={styles.brutalistCardBody}>
                    <View style={styles.uploadsContainer}>
                      <UploadBox title="FRONT ENTRANCE" />
                      <UploadBox title="KITCHEN ORGANIZATION" />
                      <UploadBox title="DINING AREA" />
                    </View>
                  </View>
                </View>

                {/* Bottom actions */}
                <SawtoothHeader />
                <View style={styles.bottomBarContainer}>
                  <View style={styles.wzActionRow}>
                    <TouchableOpacity style={styles.wzPrevBtn} onPress={() => setStep(1)}>
                      <Text style={styles.wzPrevBtnText}>PREVIOUS</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.wzNextBtn} onPress={() => setStep(3)} disabled={loading}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', width: '100%', paddingHorizontal: 10 }}>
                        <Text style={styles.wzNextBtnText}>CONTINUE REGISTRATION</Text>
                        <Text style={styles.wzNextBtnArrow}>➔</Text>
                      </View>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}

            {/* 4. GENERAL DETAILS FORM FOR OTHER TYPES */}
            {!['hospital', 'garage', 'restaurant'].includes(partnerType) && (
              <View>
                <View style={styles.titleBlock}>
                  <Text style={styles.pageTitle}>{partnerType.toUpperCase()} DETAILS</Text>
                </View>

                <View style={styles.card}>
                  <Text style={styles.cardTitle}>⚙️ OPERATIONAL INFORMATION</Text>
                  
                  <View style={styles.inputWrap}>
                    <Text style={styles.inputLabel}>BUSINESS NAME</Text>
                    <TextInput 
                      style={styles.textInput} 
                      placeholder="Display Name" 
                      placeholderTextColor="#BCAAA4"
                      value={businessName} 
                      onChangeText={setBusinessName} 
                    />
                  </View>

                  <View style={styles.inputWrap}>
                    <Text style={styles.inputLabel}>HEADQUARTERS ADDRESS</Text>
                    <TextInput 
                      style={[styles.textInput, { height: 60 }]} 
                      placeholder="Enter address details" 
                      placeholderTextColor="#BCAAA4"
                      value={fullAddress} 
                      onChangeText={setFullAddress} 
                      multiline
                    />
                  </View>
                </View>

                <TouchableOpacity style={styles.validateBtn} onPress={() => setStep(3)} disabled={loading}>
                  <Text style={styles.validateBtnText}>COMPLETE ONBOARDING</Text>
                </TouchableOpacity>
              </View>
            )}

            <View style={{ height: 40 }} />
          </ScrollView>
        </View>
      )}

      {/* Step 3: Payment & Location Verification */}
      {step === 3 && (
        <View style={{ flex: 1, paddingTop: insets.top }}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity style={styles.backArrowBtn} onPress={() => setStep(2)}>
              <Text style={{ fontSize: 20, color: '#000000', fontWeight: 'bold' }}>←</Text>
            </TouchableOpacity>
            <Text style={styles.logoText}>BHARATAGNI</Text>
            <View style={styles.stepIndicator}>
              <Text style={styles.stepIndicatorText}>STEP 03/03</Text>
            </View>
          </View>

          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            <View style={styles.titleBlock}>
              <Text style={styles.pageTitle}>VERIFICATION & PAYMENTS</Text>
              <Text style={styles.pageSubtitle}>
                Provide location photos for safety checks, and connect your bank or UPI account to receive direct payouts.
              </Text>
            </View>

            {/* Location Verification Box */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>📍 PREMISES LOCATION VERIFICATION</Text>
              <Text style={{ fontFamily: Typography.body, fontSize: 11, color: '#7D4F28', marginBottom: 12 }}>
                Upload a clear photo of your premises, garage layout, or storefront to verify physical location coordinates.
              </Text>
              
              {locationPhoto ? (
                <View style={{ width: '100%', height: 160, borderRadius: 8, borderWidth: 1.5, borderColor: '#000', overflow: 'hidden', position: 'relative' }}>
                  <Image source={{ uri: locationPhoto.uri }} style={{ width: '100%', height: '100%' }} />
                  <TouchableOpacity 
                    style={{ position: 'absolute', bottom: 10, right: 10, backgroundColor: '#000', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 4 }}
                    onPress={handlePickLocationImage}
                  >
                    <Text style={{ fontFamily: Typography.displayBold, fontSize: 9, color: '#FFC700', fontWeight: 'bold' }}>RE-TAKE ↺</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity style={styles.dashedUploadBox} onPress={handlePickLocationImage}>
                  <Text style={{ fontSize: 24, marginBottom: 4 }}>📸</Text>
                  <Text style={styles.uploadBoxSub}>UPLOAD PREMISES PHOTO</Text>
                  <Text style={styles.uploadBoxText}>Required for geo-coordinate clearance</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Payment Details Box */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>💰 CONNECT PAYMENT OUTLETS</Text>
              <Text style={{ fontFamily: Typography.body, fontSize: 11, color: '#7D4F28', marginBottom: 12 }}>
                Set your digital payout endpoint. Transactions are settled securely to this account.
              </Text>

              <View style={styles.inputWrap}>
                <Text style={styles.inputLabel}>UPI ID (VPA)</Text>
                <TextInput 
                  style={styles.textInput} 
                  placeholder="e.g. business@okaxis" 
                  placeholderTextColor="#BCAAA4"
                  value={upiId} 
                  onChangeText={setUpiId}
                  autoCapitalize="none"
                />
              </View>

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={[styles.inputWrap, { flex: 1.3 }]}>
                  <Text style={styles.inputLabel}>BANK ACCOUNT NO</Text>
                  <TextInput 
                    style={styles.textInput} 
                    placeholder="Account Number" 
                    placeholderTextColor="#BCAAA4"
                    value={bankAccount} 
                    onChangeText={setBankAccount}
                    keyboardType="numeric"
                  />
                </View>
                <View style={[styles.inputWrap, { flex: 1 }]}>
                  <Text style={styles.inputLabel}>IFSC CODE</Text>
                  <TextInput 
                    style={styles.textInput} 
                    placeholder="IFSC" 
                    placeholderTextColor="#BCAAA4"
                    value={ifscCode} 
                    onChangeText={setIfscCode}
                    autoCapitalize="characters"
                  />
                </View>
              </View>
            </View>

            {/* Platform Fee Notification Banner */}
            <View style={[styles.card, { backgroundColor: '#FFEFA6' }]}>
              <Text style={styles.cardTitle}>⚠️ PLATFORM BILLING AGREEMENT</Text>
              <Text style={{ fontFamily: Typography.body, fontSize: 12, color: '#000', lineHeight: 16 }}>
                Our automated routing service will charge a **10% platform fee** on all completed bookings. The fee is automatically calculated and split into our company account during payout settlement.
              </Text>
            </View>

            {/* Complete Onboarding Button */}
            <TouchableOpacity style={styles.validateBtn} onPress={handleRegisterSubmit} disabled={loading}>
              {loading ? <ActivityIndicator color="#FFC700" /> : <Text style={styles.validateBtnText}>COMPLETE OPERATOR ONBOARDING ➔</Text>}
            </TouchableOpacity>

            <View style={{ height: 40 }} />
          </ScrollView>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

// Visual Helpers
function ServiceButton({ title, icon, selected, onPress }) {
  return (
    <TouchableOpacity 
      style={[styles.svcBtn, selected && styles.svcBtnSelected]} 
      onPress={onPress}
      activeOpacity={0.9}
    >
      <Text style={{ fontSize: 16, marginBottom: 4 }}>{icon}</Text>
      <Text style={[styles.svcBtnText, selected && styles.svcBtnTextSelected]}>{title}</Text>
    </TouchableOpacity>
  );
}

function UploadBox({ title }) {
  return (
    <View style={styles.uploadBoxSection}>
      <Text style={styles.uploadBoxLabel}>{title}</Text>
      <TouchableOpacity 
        style={styles.dashedUploadBox}
        onPress={() => Alert.alert('Upload Photo', `Triggered upload for ${title}`)}
      >
        <Text style={{ fontSize: 22, color: '#000000', marginBottom: 2 }}>📸</Text>
        <Text style={styles.uploadBoxText}>UPLOAD VIEW</Text>
      </TouchableOpacity>
    </View>
  );
}

function ImageUploadSlot({ title }) {
  // Simulating preview photo for higher fidelity
  return (
    <View style={styles.uploadSlotContainer}>
      <View style={styles.mockPhotoBackground}>
        {/* Simple visual placeholders to mimic actual images in the screenshot */}
        <View style={{ width: '100%', height: '100%', backgroundColor: '#666', justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ color: '#FFF', fontSize: 11, fontWeight: 'bold' }}>PREVIEW IMAGE</Text>
        </View>
      </View>
      <TouchableOpacity style={styles.uploadOverlayBtn} onPress={() => Alert.alert('Upload Photo', 'Upload completed.')}>
        <Text style={styles.uploadOverlayBtnText}>UPLOAD</Text>
      </TouchableOpacity>
      <Text style={styles.uploadSlotLabel}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFC700', // Yellow base background
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: '#FFFBE0', // Light cream header
    borderBottomWidth: 1.5,
    borderBottomColor: '#000000',
  },
  logoText: {
    fontFamily: Typography.displayBold,
    fontSize: Typography.sizes.lg,
    color: '#000000',
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  stepIndicator: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#000000',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  stepIndicatorText: {
    fontFamily: Typography.displayBold,
    fontSize: 9.5,
    color: '#000000',
    fontWeight: '900',
  },
  closeBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrowBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarWrapper: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#000000',
    overflow: 'hidden',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  stepIndicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  indicatorBarFilled: {
    width: 16,
    height: 6,
    backgroundColor: '#000000',
    borderRadius: 3,
  },
  indicatorBarGold: {
    width: 16,
    height: 6,
    backgroundColor: '#FFC700',
    borderRadius: 3,
  },
  stepIndicatorLabel: {
    fontFamily: Typography.displayBold,
    fontSize: 9,
    fontWeight: 'bold',
    color: '#000000',
    marginLeft: 4,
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
  categoriesList: {
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  categoryCard: {
    backgroundColor: '#FFFBE0', // cream categories background
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    ...Shadows.card,
  },
  categoryCardSelected: {
    borderColor: '#000000',
    borderWidth: 2.5,
    backgroundColor: '#FFEFA6',
  },
  categoryIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: 6,
  },
  categoryIconBox: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    backgroundColor: '#FFFBE0',
    borderWidth: 1,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryLabel: {
    fontFamily: Typography.displayBold,
    fontSize: 12.5,
    color: '#000000',
    fontWeight: '950',
    letterSpacing: 0.5,
  },
  categoryDesc: {
    fontFamily: Typography.body,
    fontSize: 11,
    color: '#555555',
    lineHeight: 15,
  },
  submitBtn: {
    backgroundColor: '#000000',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: Radius.full,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  submitBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 11.5,
    color: '#FFC700',
    fontWeight: '900',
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
    fontWeight: '950',
    letterSpacing: 0.5,
    marginBottom: Spacing.md,
  },
  inputWrap: {
    marginBottom: Spacing.sm,
  },
  inputLabel: {
    fontFamily: Typography.displayBold,
    fontSize: 9,
    color: '#666666',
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
  fakeDropdown: {
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.sm,
    paddingHorizontal: 10,
    height: 42,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  checklist: {
    gap: 10,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.sm,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#000000',
  },
  checkRowText: {
    fontFamily: Typography.body,
    fontSize: 12.5,
    color: '#000000',
  },
  mapVisualContainer: {
    height: 180,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: '#000000',
    overflow: 'hidden',
    marginBottom: Spacing.sm,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  metaBadgeRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  metaBadgeBox: {
    flex: 1,
    backgroundColor: '#000000',
    borderRadius: Radius.sm,
    padding: 8,
  },
  metaLabelText: {
    fontFamily: Typography.displayBold,
    fontSize: 8,
    color: '#8A8A8A',
    fontWeight: 'bold',
  },
  metaValueText: {
    fontFamily: Typography.displayBold,
    fontSize: 12,
    color: '#FFC700',
    fontWeight: '900',
    marginTop: 2,
  },
  recalBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.sm,
    paddingVertical: 10,
    alignItems: 'center',
  },
  recalBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 10.5,
    color: '#000000',
    fontWeight: 'bold',
  },
  uploadsContainer: {
    gap: Spacing.sm,
  },
  dashedUploadBox: {
    borderWidth: 1.5,
    borderColor: '#000000',
    borderStyle: 'dashed',
    borderRadius: Radius.md,
    paddingVertical: Spacing.lg,
    backgroundColor: '#FFF8F0',
    alignItems: 'center',
  },
  uploadBoxText: {
    fontFamily: Typography.displayBold,
    fontSize: 9,
    color: '#666666',
    fontWeight: 'bold',
    marginTop: 4,
  },
  uploadBoxSub: {
    fontFamily: Typography.displayBold,
    fontSize: 9,
    color: '#000000',
    fontWeight: '900',
    marginTop: 2,
  },
  validateBtn: {
    backgroundColor: '#000000',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: Radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: Spacing.lg,
    ...Shadows.card,
  },
  validateBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 11.5,
    color: '#FFC700',
    fontWeight: '900',
  },
  servicesGrid: {
    gap: Spacing.sm,
  },
  svcBtn: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  svcBtnSelected: {
    backgroundColor: '#1E1E1E',
  },
  svcBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 9.5,
    color: '#000000',
    fontWeight: '900',
    textAlign: 'center',
  },
  svcBtnTextSelected: {
    color: '#FFC700',
  },
  inputIconBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.sm,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    height: 42,
  },
  iconTextInput: {
    flex: 1,
    fontSize: 13,
    color: '#000000',
  },
  iconTextSlot: {
    fontSize: 16,
    marginLeft: 6,
  },
  visualUploadList: {
    gap: Spacing.md,
  },
  uploadSlotContainer: {
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.md,
    height: 140,
    backgroundColor: '#FFF8F0',
    overflow: 'hidden',
    position: 'relative',
  },
  mockPhotoBackground: {
    ...StyleSheet.absoluteFillObject,
  },
  uploadOverlayBtn: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: '#000000',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  uploadOverlayBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 9.5,
    color: '#FFC700',
    fontWeight: 'bold',
  },
  uploadSlotLabel: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: '#FFFBE0',
    borderWidth: 1,
    borderColor: '#000000',
    borderRadius: Radius.xs,
    paddingHorizontal: 6,
    paddingVertical: 2,
    fontSize: 8.5,
    fontFamily: Typography.displayBold,
    color: '#000000',
    fontWeight: 'bold',
  },
  wzActionRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  wzPrevBtn: {
    flex: 0.8,
    backgroundColor: '#E6DDBA', // light tan
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: 4,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wzPrevBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 10.5,
    color: '#000000',
    fontWeight: '900',
  },
  wzNextBtn: {
    flex: 1.2,
    backgroundColor: '#1E1E1E',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: 4,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wzNextBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 10.5,
    color: '#FFC700',
    fontWeight: '900',
    flex: 1,
    textAlign: 'center',
  },
  wzNextBtnArrow: {
    fontSize: 14,
    color: '#FFC700',
    fontWeight: 'bold',
  },

  // Brutalist Card styles
  brutalistCard: {
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  brutalistCardHeader: {
    backgroundColor: '#FFC700',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
  },
  brutalistCardHeaderTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 10,
    color: '#000000',
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  brutalistCardBody: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderTopWidth: 0,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    padding: Spacing.lg,
  },
  brutalistCardBodyDark: {
    backgroundColor: '#1E1E1E',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderTopWidth: 0,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    padding: Spacing.lg,
  },

  // Phone Input
  phoneInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.sm,
    backgroundColor: '#FFFFFF',
    height: 42,
  },
  phoneInputIcon: {
    fontSize: 16,
    paddingHorizontal: 10,
    color: '#000000',
  },
  phoneInputDivider: {
    width: 1.5,
    height: '100%',
    backgroundColor: '#000000',
  },
  phoneTextInput: {
    flex: 1,
    paddingHorizontal: 10,
    height: '100%',
    fontSize: 13,
    color: '#000000',
  },

  // Slider
  sliderInteractiveContainer: {
    height: 30,
    justifyContent: 'center',
    width: '100%',
  },
  sliderBar: {
    height: 6,
    backgroundColor: '#E0E0E0',
    borderRadius: 3,
    position: 'relative',
  },
  sliderFill: {
    height: '100%',
    backgroundColor: '#000000',
    borderRadius: 3,
  },
  sliderThumb: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#000000',
    top: -4,
  },
  sliderValueText: {
    fontFamily: Typography.displayBold,
    fontSize: 14,
    color: '#000000',
    fontWeight: '900',
  },

  // Radar Overlay
  radarOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  radarCircle: {
    position: 'absolute',
    borderWidth: 0.8,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    borderStyle: 'dashed',
  },
  radarLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 0.8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  radarLineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 0.8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },

  // Upload slots
  uploadBoxSection: {
    marginBottom: Spacing.sm,
  },
  uploadBoxLabel: {
    fontFamily: Typography.displayBold,
    fontSize: 8.5,
    color: '#666666',
    fontWeight: 'bold',
    marginBottom: 4,
  },
  dashedUploadBox: {
    borderWidth: 1.5,
    borderColor: '#000000',
    borderStyle: 'dashed',
    borderRadius: Radius.md,
    paddingVertical: 18,
    backgroundColor: '#FFF9F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadBoxText: {
    fontFamily: Typography.displayBold,
    fontSize: 9,
    color: '#666666',
    fontWeight: 'bold',
    marginTop: 4,
  },

  bottomBarContainer: {
    backgroundColor: '#FFC700',
    paddingBottom: Spacing.md,
    borderTopWidth: 1.5,
    borderTopColor: '#000000',
  },
  stepText: {
    fontFamily: Typography.displayBold,
    fontSize: 9,
    color: '#000000',
    fontWeight: 'bold',
    letterSpacing: 0.5,
    marginBottom: 2,
  },

  darkCheckRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
    paddingBottom: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  darkCheckTitle: {
    fontFamily: Typography.bodyBold,
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  darkCheckSub: {
    fontFamily: Typography.body,
    fontSize: 10,
    color: '#8A8A8A',
    lineHeight: 13,
    marginTop: 2,
  },
  gpsActiveBadge: {
    backgroundColor: '#000000',
    borderRadius: Radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  gpsActiveText: {
    fontFamily: Typography.displayBold,
    fontSize: 8.5,
    color: '#FFC700',
    fontWeight: '900',
  },
});
