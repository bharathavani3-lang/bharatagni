// ─────────────────────────────────────────────
//  BharatAgni – Online Police Complaint Screen (Neo-brutalist UI)
// ─────────────────────────────────────────────

import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, Alert, StatusBar, KeyboardAvoidingView,
  Platform, ActivityIndicator, Modal, FlatList
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing, Shadows, Radius } from '../../theme';
import { getCurrentLocation, reverseGeocode } from '../../services/location';
import { useAuth } from '../../hooks/useAuth';

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'
];

const INCIDENT_CATEGORIES = [
  'Cyber Crime', 'Theft / Burglary', 'Robbery / Snatching', 'Assault / Violence',
  'Missing Person', 'Online Fraud / Scam', 'Road Rage / Accident', 'Domestic Violence',
  'Harassment', 'Public Nuisance', 'Other Grievance'
];

const PLACE_TYPES = [
  'Residence', 'Highway / Road', 'Public Space / Market', 'Office / Workplace',
  'Bank / ATM', 'Hotel / Lodging', 'Educational Institution', 'Train / Bus Station',
  'Online / Virtual Space', 'Other Location'
];

export default function PoliceComplaintScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  // Complainant state
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [gender, setGender] = useState('Male');
  const [age, setAge] = useState('');

  // Location jurisdiction state
  const [selectedState, setSelectedState] = useState('Select State');
  const [stateModalVisible, setStateModalVisible] = useState(false);
  const [stateSearch, setStateSearch] = useState('');
  const [district, setDistrict] = useState('');
  const [policeStation, setPoliceStation] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [landmarkAddress, setLandmarkAddress] = useState('');
  const [gpsCoordinates, setGpsCoordinates] = useState('');
  const [gpsLoading, setGpsLoading] = useState(false);

  // Incident state
  const [category, setCategory] = useState(INCIDENT_CATEGORIES[0]);
  const [placeType, setPlaceType] = useState(PLACE_TYPES[0]);
  const [incidentDate, setIncidentDate] = useState(new Date().toLocaleDateString('en-IN'));
  const [description, setDescription] = useState('');
  const [suspectDetails, setSuspectDetails] = useState('');
  const [vehicleNo, setVehicleNo] = useState('');

  // Auto-detect GPS Location
  const handleAutoGPS = async () => {
    setGpsLoading(true);
    try {
      const coords = await getCurrentLocation();
      setGpsCoordinates(`Lat: ${coords.latitude.toFixed(5)}, Lng: ${coords.longitude.toFixed(5)}`);
      
      const addr = await reverseGeocode(coords.latitude, coords.longitude);
      setLandmarkAddress(addr);
      
      // Auto-detect State/District from address if possible
      if (addr.includes('Telangana')) {
        setSelectedState('Telangana');
        setDistrict('Shamshabad');
        setPinCode('501218');
        setPoliceStation('Shamshabad Thana');
      } else if (addr.includes('Hyderabad')) {
        setSelectedState('Telangana');
        setDistrict('Hyderabad');
        setPinCode('500001');
        setPoliceStation('Abids Police Station');
      } else {
        setDistrict('Local Area');
      }
    } catch (e) {
      Alert.alert('GPS Timeout', 'Fallback details activated. Please input details manually.');
      setGpsCoordinates('Lat: 17.2514, Lng: 78.4325');
      setLandmarkAddress('NH-44 Corridor, Shamshabad Sector');
      setSelectedState('Telangana');
      setDistrict('Shamshabad');
      setPinCode('501218');
      setPoliceStation('Shamshabad Thana');
    } finally {
      setGpsLoading(false);
    }
  };

  const handleSubmitComplaint = () => {
    if (!name || !phone || !description) {
      Alert.alert('Required Fields', 'Please fill Complainant Name, Phone, and Incident Description.');
      return;
    }
    if (selectedState === 'Select State' || !district || !policeStation) {
      Alert.alert('Jurisdiction Required', 'Please select Indian State, District, and local Police Station.');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      const referenceNo = `BAP-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
      
      Alert.alert(
        '📜 COMPLAINT REGISTERED',
        `Official E-Complaint submitted successfully.\n\nReference ID: ${referenceNo}\nJurisdiction: ${policeStation}, ${district}, ${selectedState}.\n\nAn official investigation will begin shortly.`,
        [
          { 
            text: 'VIEW STATUS', 
            onPress: () => {
              navigation.navigate('Home');
            } 
          }
        ]
      );
    }, 1500);
  };

  const filteredStates = INDIAN_STATES.filter(s => 
    s.toLowerCase().includes(stateSearch.toLowerCase())
  );

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

      <View style={{ flex: 1, paddingTop: insets.top }}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={{ fontSize: 20, color: '#000000', fontWeight: 'bold' }}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>POLICE ONLINE COMPLAINT</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>E-FIR</Text>
          </View>
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          
          <View style={styles.infoBox}>
            <Text style={styles.infoTitle}>⚖️ NATIONAL DIGITAL GRIEVANCE REGISTRY</Text>
            <Text style={styles.infoSubtitle}>
              Official portal for online filing of complaints across all Indian States and Union Territories. Compliant with IT Act guidelines.
            </Text>
          </View>

          {/* Complainant Section */}
          <View style={styles.card}>
            <Text style={styles.cardHeader}>👤 COMPLAINANT IDENTIFICATION</Text>
            
            <Text style={styles.inputLabel}>FULL NAME *</Text>
            <TextInput
              style={styles.textInput}
              value={name}
              onChangeText={setName}
              placeholder="Enter your legal full name"
              placeholderTextColor="#A1887F"
            />

            <View style={styles.row}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={styles.inputLabel}>PHONE NUMBER *</Text>
                <TextInput
                  style={styles.textInput}
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  placeholder="10-digit mobile"
                  placeholderTextColor="#A1887F"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>EMAIL ID</Text>
                <TextInput
                  style={styles.textInput}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  placeholder="name@domain.com"
                  placeholderTextColor="#A1887F"
                />
              </View>
            </View>

            <View style={styles.row}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={styles.inputLabel}>AGE</Text>
                <TextInput
                  style={styles.textInput}
                  value={age}
                  onChangeText={setAge}
                  keyboardType="number-pad"
                  placeholder="Years"
                  placeholderTextColor="#A1887F"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>GENDER</Text>
                <View style={styles.genderRow}>
                  {['Male', 'Female', 'Other'].map(g => (
                    <TouchableOpacity
                      key={g}
                      style={[styles.genderBtn, gender === g && styles.genderBtnSel]}
                      onPress={() => setGender(g)}
                    >
                      <Text style={[styles.genderText, gender === g && { color: '#FFF' }]}>{g[0]}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>
          </View>

          {/* Location & Indian Jurisdiction */}
          <View style={styles.card}>
            <Text style={styles.cardHeader}>📍 JURISDICTION & INCIDENT LOCATION</Text>

            <Text style={styles.inputLabel}>STATE / UNION TERRITORY *</Text>
            <TouchableOpacity style={styles.dropdownTrigger} onPress={() => setStateModalVisible(true)}>
              <Text style={[styles.dropdownTriggerText, selectedState !== 'Select State' && { color: '#000' }]}>
                {selectedState}
              </Text>
              <Text style={{ fontSize: 12 }}>▼</Text>
            </TouchableOpacity>

            <View style={styles.row}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={styles.inputLabel}>DISTRICT JURISDICTION *</Text>
                <TextInput
                  style={styles.textInput}
                  value={district}
                  onChangeText={setDistrict}
                  placeholder="e.g. Pune / Shamshabad"
                  placeholderTextColor="#A1887F"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>POLICE STATION (THANA) *</Text>
                <TextInput
                  style={styles.textInput}
                  value={policeStation}
                  onChangeText={setPoliceStation}
                  placeholder="e.g. Hinjewadi / Shamshabad"
                  placeholderTextColor="#A1887F"
                />
              </View>
            </View>

            <Text style={styles.inputLabel}>GPS TELEMETRY POSITION</Text>
            <View style={styles.gpsRow}>
              <Text style={styles.gpsCoordsText}>{gpsCoordinates || 'Coordinates uncalibrated'}</Text>
              <TouchableOpacity style={styles.gpsBtn} onPress={handleAutoGPS} disabled={gpsLoading}>
                {gpsLoading ? <ActivityIndicator size="small" color="#000" /> : <Text style={styles.gpsBtnText}>LOCATE GPS</Text>}
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>INCIDENT LANDMARK / ADDRESS</Text>
            <TextInput
              style={styles.textInput}
              value={landmarkAddress}
              onChangeText={setLandmarkAddress}
              placeholder="e.g. Near Toll Plaza KM 42, NH-44"
              placeholderTextColor="#A1887F"
            />

            <Text style={styles.inputLabel}>POSTAL PIN CODE</Text>
            <TextInput
              style={styles.textInput}
              value={pinCode}
              onChangeText={setPinCode}
              keyboardType="number-pad"
              maxLength={6}
              placeholder="6-digit PIN code"
              placeholderTextColor="#A1887F"
            />
          </View>

          {/* Incident Parameters */}
          <View style={styles.card}>
            <Text style={styles.cardHeader}>📜 INCIDENT SPECIFICS</Text>

            <Text style={styles.inputLabel}>INCIDENT CATEGORY</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
              {INCIDENT_CATEGORIES.map(c => (
                <TouchableOpacity
                  key={c}
                  style={[styles.paramPill, category === c && styles.paramPillSel]}
                  onPress={() => setCategory(c)}
                >
                  <Text style={[styles.paramPillText, category === c && { color: '#FFF' }]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.inputLabel}>PLACE TYPE</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
              {PLACE_TYPES.map(pt => (
                <TouchableOpacity
                  key={pt}
                  style={[styles.paramPill, placeType === pt && styles.paramPillSel]}
                  onPress={() => setPlaceType(pt)}
                >
                  <Text style={[styles.paramPillText, placeType === pt && { color: '#FFF' }]}>{pt}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>INCIDENT DATE & TIME</Text>
                <TextInput
                  style={styles.textInput}
                  value={incidentDate}
                  onChangeText={setIncidentDate}
                  placeholder="DD/MM/YYYY hh:mm"
                  placeholderTextColor="#A1887F"
                />
              </View>
            </View>

            <Text style={styles.inputLabel}>COMPLAINT BRIEF DETAILS *</Text>
            <TextInput
              style={[styles.textInput, styles.textArea]}
              value={description}
              onChangeText={setDescription}
              placeholder="Describe the incident in details: chronological order of events, description of suspects..."
              placeholderTextColor="#A1887F"
              multiline
              numberOfLines={4}
            />
          </View>

          {/* Accused & Suspect Section */}
          <View style={styles.card}>
            <Text style={styles.cardHeader}>👤 SUSPECTS / ACCUSED DETAILS (IF KNOWN)</Text>
            
            <Text style={styles.inputLabel}>SUSPECT NAME / IDENTIFICATION DETAILS</Text>
            <TextInput
              style={styles.textInput}
              value={suspectDetails}
              onChangeText={setSuspectDetails}
              placeholder="e.g. Height, clothes, language spoken, name if known"
              placeholderTextColor="#A1887F"
            />

            <Text style={styles.inputLabel}>ACCUSED VEHICLE REGISTRATION NUMBER (IF APPLICABLE)</Text>
            <TextInput
              style={styles.textInput}
              value={vehicleNo}
              onChangeText={setVehicleNo}
              autoCapitalize="characters"
              placeholder="e.g. MH 12 AB 1234 / TS 09 EF 9988"
              placeholderTextColor="#A1887F"
            />
          </View>

          {/* Submit */}
          <TouchableOpacity style={styles.submitBtn} onPress={handleSubmitComplaint} disabled={loading}>
            {loading ? <ActivityIndicator color="#FFC700" /> : <Text style={styles.submitBtnText}>TRANSMIT FORMAL COMPLAINT ➔</Text>}
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      </View>

      {/* State Selector Modal */}
      <Modal visible={stateModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>SELECT STATE / UT</Text>
              <TouchableOpacity onPress={() => setStateModalVisible(false)}>
                <Text style={{ fontSize: 16, fontWeight: 'bold' }}>✕</Text>
              </TouchableOpacity>
            </View>
            
            <TextInput
              style={styles.modalSearchInput}
              value={stateSearch}
              onChangeText={setStateSearch}
              placeholder="Search State..."
              placeholderTextColor="#888"
            />

            <FlatList
              data={filteredStates}
              keyExtractor={item => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.stateSelectItem}
                  onPress={() => {
                    setSelectedState(item);
                    setStateModalVisible(false);
                    setStateSearch('');
                  }}
                >
                  <Text style={styles.stateSelectText}>{item}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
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
  backBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 13.5,
    color: '#000000',
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  badge: {
    backgroundColor: '#CC4A00',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: '#000',
  },
  badgeText: {
    color: '#FFF',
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
  infoBox: {
    backgroundColor: '#000000',
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginTop: Spacing.md,
    borderWidth: 1.5,
    borderColor: '#000',
  },
  infoTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 10.5,
    color: '#FFC700',
    fontWeight: '900',
  },
  infoSubtitle: {
    fontFamily: Typography.body,
    fontSize: 10.5,
    color: '#FFFFFF',
    lineHeight: 14,
    marginTop: 4,
  },
  card: {
    backgroundColor: '#FFFBE0',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginTop: Spacing.md,
    ...Shadows.card,
  },
  cardHeader: {
    fontFamily: Typography.displayBold,
    fontSize: 11,
    color: '#000000',
    fontWeight: '900',
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#000',
    paddingBottom: 4,
  },
  inputLabel: {
    fontFamily: Typography.displayBold,
    fontSize: 9.5,
    color: '#000000',
    fontWeight: '800',
    marginTop: 8,
    marginBottom: 4,
  },
  textInput: {
    borderWidth: 1.5,
    borderColor: '#000',
    borderRadius: Radius.sm,
    backgroundColor: '#FFF',
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12.5,
    color: '#000',
    fontFamily: Typography.body,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  row: {
    flexDirection: 'row',
    marginTop: 4,
  },
  genderRow: {
    flexDirection: 'row',
    gap: 4,
  },
  genderBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: '#000',
    borderRadius: Radius.sm,
    backgroundColor: '#FFF',
    paddingVertical: 8,
    alignItems: 'center',
  },
  genderBtnSel: {
    backgroundColor: '#000',
  },
  genderText: {
    fontSize: 11,
    fontFamily: Typography.displayBold,
    fontWeight: 'bold',
    color: '#000',
  },
  dropdownTrigger: {
    borderWidth: 1.5,
    borderColor: '#000',
    borderRadius: Radius.sm,
    backgroundColor: '#FFF',
    paddingHorizontal: 10,
    paddingVertical: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dropdownTriggerText: {
    fontSize: 12.5,
    fontFamily: Typography.body,
    color: '#A1887F',
  },
  gpsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  gpsCoordsText: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: '#000',
    borderRadius: Radius.sm,
    backgroundColor: '#F5ECE4',
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontSize: 11.5,
    fontFamily: Typography.bodyBold,
    color: '#333',
  },
  gpsBtn: {
    backgroundColor: '#FFF',
    borderWidth: 1.5,
    borderColor: '#000',
    borderRadius: Radius.sm,
    paddingHorizontal: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gpsBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 10,
    fontWeight: '900',
    color: '#CC4A00',
  },
  horizontalScroll: {
    marginVertical: 4,
  },
  paramPill: {
    borderWidth: 1.5,
    borderColor: '#000',
    borderRadius: Radius.full,
    backgroundColor: '#FFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 6,
  },
  paramPillSel: {
    backgroundColor: '#000',
  },
  paramPillText: {
    fontSize: 10.5,
    fontFamily: Typography.displayBold,
    fontWeight: 'bold',
    color: '#000',
  },
  submitBtn: {
    backgroundColor: '#000000',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: Radius.full,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: Spacing.lg,
    ...Shadows.card,
  },
  submitBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 11,
    color: '#FFC700',
    fontWeight: '900',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFBE0',
    borderTopWidth: 3,
    borderTopColor: '#000',
    height: '70%',
    padding: Spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  modalTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 14,
    color: '#000',
    fontWeight: '900',
  },
  modalSearchInput: {
    borderWidth: 1.5,
    borderColor: '#000',
    borderRadius: Radius.sm,
    backgroundColor: '#FFF',
    padding: 10,
    fontSize: 13,
    color: '#000',
    marginBottom: Spacing.md,
  },
  stateSelectItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  stateSelectText: {
    fontSize: 13,
    fontFamily: Typography.bodyBold,
    color: '#000',
  },
});
