// ─────────────────────────────────────────────
//  Bharathavani – Partner Dashboard Screen (Neo-brutalist UI)
// ─────────────────────────────────────────────

import React, { useEffect, useState, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Switch, StatusBar, Alert, RefreshControl, Vibration,
  Modal, Image, Linking
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing, Radius, Shadows } from '../../theme';
import { supabase } from '../../services/supabase';
import { useAuth } from '../../hooks/useAuth';

export default function PartnerDashboard({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  
  // States
  const [isOnline, setIsOnline] = useState(true);
  const [requests, setRequests] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  
  // Simulation States
  const [activeRequest, setActiveRequest] = useState(null);
  const [countdown, setCountdown] = useState(30);
  const [showSimPanel, setShowSimPanel] = useState(true);
  
  const timerRef = useRef(null);

  // Check if offline toggle is allowed
  const partnerCat = user?.partnerType || user?.partner_type || 'garage';
  const showOfflineToggle = !['restaurant', 'accommodation', 'hotel'].includes(partnerCat);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  // Request countdown timer logic (30 seconds)
  useEffect(() => {
    if (activeRequest) {
      setCountdown(30);
      Vibration.vibrate([100, 200, 100, 200]);
      
      timerRef.current = setInterval(() => {
        setCountdown(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            handleRequestTimeout();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [activeRequest]);

  const handleRequestTimeout = () => {
    setActiveRequest(null);
    Alert.alert(
      "🚨 Request Timed Out",
      "Priority Assignment Rules Triggered:\nNo response within 30s. Routing request to next nearest available partner.",
      [{ text: "OK", style: "default" }]
    );
  };

  const getProfile = (job) => {
    if (!job.customer_profile) return {};
    if (typeof job.customer_profile === 'string') {
      try {
        return JSON.parse(job.customer_profile);
      } catch (e) {
        return {};
      }
    }
    return job.customer_profile;
  };

  useEffect(() => {
    if (!user?.uid) return;
    
    // Initial fetch
    fetchRequests();

    // Listen for incoming job dispatch requests
    const channel = supabase
      .channel('public:services')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'services',
        filter: 'status=eq.requested',
      }, (payload) => {
        fetchRequests();
        // Trigger simulated overlay alert for new bookings if online
        if (isOnline || !showOfflineToggle) {
          const newJob = payload.new;
          const details = getProfile(newJob);
          setActiveRequest({
            id: newJob.id,
            customer_name: details.name || 'BharatAgni Citizen',
            customer_phone: details.phone || '+91 99999 88888',
            service_type: newJob.service_type || 'Rescue Assist',
            distance: 3.5,
            location_address: 'National Highway Marker',
            latitude: newJob.latitude,
            longitude: newJob.longitude
          });
        }
      })
      .subscribe();
      
    return () => supabase.removeChannel(channel);
  }, [user?.uid, isOnline]);

  async function fetchRequests() {
    try {
      const { data } = await supabase
        .from('services')
        .select('*')
        .eq('status', 'requested')
        .order('created_at', { ascending: false });
      setRequests(data || []);
    } catch (e) {
      // offline silent catch
    }
  }

  const toggleOnline = async (val) => {
    try {
      setIsOnline(val);
      await supabase.from('partner_locations').upsert({
        id: user.uid,
        is_online: val,
        updated_at: new Date().toISOString(),
      });
    } catch (e) {
      // Graceful fallback for local offline testing
      setIsOnline(val);
    }
  };

  const handleAcceptSimulated = () => {
    const jobData = {
      id: activeRequest.id,
      status: 'accepted',
      customer_name: activeRequest.customer_name,
      customer_phone: activeRequest.customer_phone,
      service_type: activeRequest.service_type,
      latitude: activeRequest.latitude,
      longitude: activeRequest.longitude
    };
    setActiveRequest(null);
    navigation.navigate('ActiveJob', { job: jobData });
  };

  const handleRejectSimulated = () => {
    setActiveRequest(null);
    Alert.alert("Request Rejected", "This dispatch offer has been removed from your operations dashboard.");
  };

  const handleSimulateIncomingRequest = () => {
    const serviceName = {
      garage: 'Tire Puncture Repair',
      hospital: 'Emergency ICU Request',
      restaurant: 'Highway Food Delivery',
      accommodation: 'AC Room Booking',
      fuel: 'Emergency Fuel Delivery',
      ev_charge: 'EV Flat Battery Assist',
      mobile_fuel_ev: 'Emergency Fuel/EV Charging Assist',
      ambulance: 'Emergency Ambulance',
      pharmacy: 'First Aid Medicines',
      towing: 'Flatbed Towing',
      mobile_toilets: 'Public Mobile Restroom'
    }[partnerCat] || 'Highway Emergency Rescue';

    const simulatedRequest = {
      id: 'sim-' + Date.now(),
      customer_name: 'Ravi Kumar',
      customer_phone: '+919876543210',
      service_type: serviceName,
      distance: 2.3,
      location_address: 'NH44 Highway, Exit Marker 42-A',
      latitude: 17.2514,
      longitude: 78.4325
    };

    setActiveRequest(simulatedRequest);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.logoText}>BHARATAGNI</Text>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.bellWrapper} onPress={() => Alert.alert('Notifications', 'System parameters healthy.')}>
            <Text style={{ fontSize: 18 }}>🔔</Text>
          </TouchableOpacity>
          <View style={styles.avatarWrapper}>
            <Image 
              source={require('../../assets/logo.jpg')} 
              style={styles.avatar} 
            />
          </View>
        </View>
      </View>

      {/* Online Status Toggle Bar */}
      <View style={styles.statusToggleBar}>
        <Text style={styles.operatorStatusText}>
          OPERATOR STATUS: {isOnline ? 'ONLINE' : 'OFFLINE'}
        </Text>
        {showOfflineToggle ? (
          <Switch
            value={isOnline}
            onValueChange={toggleOnline}
            trackColor={{ false: '#777', true: '#FFC700' }}
            thumbColor={isOnline ? '#000000' : '#FFFBE0'}
          />
        ) : (
          <View style={styles.alwaysOnlineBadge}>
            <Text style={styles.alwaysOnlineText}>● 24/7 ACTIVE</Text>
          </View>
        )}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={fetchRequests} tintColor="#000" />}
      >
        {/* Title block */}
        <View style={styles.titleBlock}>
          <Text style={styles.pageTitle}>Partner Dashboard</Text>
          <Text style={styles.pageSubtitle}>
            Operations center for emergency response and mission management. Real-time metrics and financial overview.
          </Text>
        </View>

        {/* Buttons Row */}
        <View style={styles.btnRow}>
          <TouchableOpacity 
            style={styles.exportBtn}
            onPress={() => Alert.alert('Report Export', 'Generating metrics spreadsheet to device storage...')}
          >
            <Text style={{ fontSize: 13, marginRight: 6 }}>📥</Text>
            <Text style={styles.exportBtnText}>EXPORT REPORT</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.newMissionBtn}
            onPress={handleSimulateIncomingRequest}
          >
            <View style={styles.plusCircle}><Text style={{ fontSize: 10, color: '#000000', fontWeight: 'bold' }}>+</Text></View>
            <Text style={styles.newMissionText}>NEW MISSION</Text>
          </TouchableOpacity>
        </View>

        {/* Stats Cards Section */}
        <View style={styles.statsContainer}>
          
          {/* Card 1: Requests Received */}
          <View style={styles.darkCard}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardIconOutline}>
                <Text style={{ fontSize: 14 }}>🚌</Text>
              </View>
              <Text style={styles.growthText}>📈 +12%</Text>
            </View>
            <Text style={styles.cardLabel}>REQUESTS RECEIVED</Text>
            <Text style={styles.cardBigNumber}>1,284</Text>
            <View style={styles.cardFooterRow}>
              <Text style={styles.cardFooterMuted}>Avg response: 4.2m</Text>
              <Text style={styles.cardFooterAlert}>High Urgency</Text>
            </View>
          </View>

          {/* Card 2: Completed Jobs */}
          <View style={styles.darkCard}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardIconOutline}>
                <Text style={{ fontSize: 14 }}>🛡️</Text>
              </View>
              <Text style={styles.growthText}>📈 +8.4%</Text>
            </View>
            <Text style={styles.cardLabel}>COMPLETED JOBS</Text>
            <Text style={styles.cardBigNumber}>942</Text>
            <View style={styles.cardFooterRow}>
              <Text style={styles.cardFooterMuted}>Success Rate: 98.2%</Text>
              <Text style={styles.cardFooterAlert}>Target: 95%</Text>
            </View>
          </View>

          {/* Card 3: Total Revenue */}
          <View style={styles.darkCard}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardIconOutline}>
                <Text style={{ fontSize: 14 }}>💳</Text>
              </View>
              <Text style={styles.growthText}>📈 +24.1%</Text>
            </View>
            <Text style={styles.cardLabel}>TOTAL REVENUE</Text>
            <Text style={styles.cardBigNumber}>₹1,42,800</Text>
            <View style={styles.cardFooterRow}>
              <Text style={styles.cardFooterMuted}>Pending: ₹12,400</Text>
              <Text style={styles.cardFooterAlert}>Payout in 2d</Text>
            </View>
          </View>

        </View>

        {/* Revenue Trends Chart Card */}
        <View style={styles.darkCard}>
          <View style={styles.chartHeaderRow}>
            <Text style={styles.chartTitle}>Revenue Trends</Text>
            <View style={styles.dropdownBadge}>
              <Text style={styles.dropdownText}>Last 7 Days  ▼</Text>
            </View>
          </View>
          
          {/* Revenue Chart Visual stub */}
          <View style={styles.revenueStubChart}>
            <View style={[styles.revBar, { height: 35 }]} />
            <View style={[styles.revBar, { height: 50 }]} />
            <View style={[styles.revBar, { height: 20 }]} />
            <View style={[styles.revBar, { height: 65 }]} />
            <View style={[styles.revBar, { height: 80 }]} />
            <View style={[styles.revBar, { height: 95 }]} />
            <View style={[styles.revBar, { height: 75 }]} />
          </View>

          <View style={styles.chartLabelsRow}>
            <Text style={styles.chartLabelText}>MON</Text>
            <Text style={styles.chartLabelText}>TUE</Text>
            <Text style={styles.chartLabelText}>WED</Text>
            <Text style={styles.chartLabelText}>THU</Text>
            <Text style={styles.chartLabelText}>FRI</Text>
            <Text style={styles.chartLabelText}>SAT</Text>
            <Text style={styles.chartLabelText}>SUN</Text>
          </View>
        </View>

        {/* Service Distribution Progress Card */}
        <View style={styles.darkCard}>
          <Text style={styles.chartTitle}>Service Distribution</Text>
          
          <View style={styles.progressRow}>
            <View style={styles.progressLabelRow}>
              <Text style={styles.progressLabel}>Fire & Emergency</Text>
              <Text style={styles.progressPct}>42%</Text>
            </View>
            <View style={styles.progressBg}><View style={[styles.progressFill, { width: '42%' }]} /></View>
          </View>

          <View style={styles.progressRow}>
            <View style={styles.progressLabelRow}>
              <Text style={styles.progressLabel}>Medical Response</Text>
              <Text style={styles.progressPct}>35%</Text>
            </View>
            <View style={styles.progressBg}><View style={[styles.progressFill, { width: '35%' }]} /></View>
          </View>

          <View style={styles.progressRow}>
            <View style={styles.progressLabelRow}>
              <Text style={styles.progressLabel}>Hazardous Clean-up</Text>
              <Text style={styles.progressPct}>18%</Text>
            </View>
            <View style={styles.progressBg}><View style={[styles.progressFill, { width: '18%' }]} /></View>
          </View>

          <View style={styles.progressRow}>
            <View style={styles.progressLabelRow}>
              <Text style={styles.progressLabel}>Search & Rescue</Text>
              <Text style={styles.progressPct}>5%</Text>
            </View>
            <View style={styles.progressBg}><View style={[styles.progressFill, { width: '5%' }]} /></View>
          </View>

          {/* Golden Warning Notice Box */}
          <View style={styles.distributionNotice}>
            <Text style={styles.noticeIcon}>ℹ️</Text>
            <Text style={styles.noticeText}>
              Fire emergencies are up by 15% this month in your sector.
            </Text>
          </View>
        </View>

        {/* Live Operations Card */}
        <View style={styles.darkCard}>
          <View style={styles.liveOperationsHeader}>
            <Text style={styles.chartTitle}>Live Operations</Text>
            <View style={styles.activeBadge}>
              <Text style={styles.activeBadgeText}>3 ACTIVE</Text>
            </View>
          </View>

          {/* Table Headers */}
          <View style={styles.tableHeaderRow}>
            <Text style={[styles.tableHeaderLabel, { width: '30%' }]}>MISSION ID</Text>
            <Text style={[styles.tableHeaderLabel, { width: '45%' }]}>TYPE</Text>
            <Text style={[styles.tableHeaderLabel, { width: '25%', textAlign: 'right' }]}>STATUS</Text>
          </View>

          {/* Row 1 */}
          <View style={styles.tableRow}>
            <Text style={[styles.missionId, { width: '30%' }]}>BA-9821-X</Text>
            <View style={styles.typeCol}>
              <Text style={{ fontSize: 10, marginRight: 4 }}>🚒</Text>
              <Text style={styles.missionType}>Fire Outbreak Sec-4</Text>
            </View>
            <View style={styles.statusCol}>
              <View style={[styles.statusDot, { backgroundColor: '#FFC700' }]} />
              <Text style={styles.statusText}>En-route</Text>
            </View>
          </View>

          {/* Row 2 */}
          <View style={styles.tableRow}>
            <Text style={[styles.missionId, { width: '30%' }]}>BA-8812-Y</Text>
            <View style={styles.typeCol}>
              <Text style={{ fontSize: 10, marginRight: 4 }}>🏥</Text>
              <Text style={styles.missionType}>Ambulance Request</Text>
            </View>
            <View style={styles.statusCol}>
              <View style={[styles.statusDot, { backgroundColor: '#666666' }]} />
              <Text style={styles.statusText}>On-site</Text>
            </View>
          </View>

          {/* Row 3 */}
          <View style={styles.tableRow}>
            <Text style={[styles.missionId, { width: '30%' }]}>BA-9104-Z</Text>
            <View style={styles.typeCol}>
              <Text style={{ fontSize: 10, marginRight: 4 }}>⚠️</Text>
              <Text style={styles.missionType}>Hazmat Inspection</Text>
            </View>
            <View style={styles.statusCol}>
              <View style={[styles.statusDot, { backgroundColor: '#444444' }]} />
              <Text style={styles.statusText}>Scheduled</Text>
            </View>
          </View>
        </View>

        {/* Dispatch Simulator Panel (hidden by default / toggleable) */}
        {showSimPanel && (
          <View style={styles.simulatorCard}>
            <View style={styles.simHeader}>
              <Text style={styles.simTitle}>⚡ Simulator Controls</Text>
              <TouchableOpacity onPress={() => setShowSimPanel(false)}>
                <Text style={{ fontSize: 15, color: '#000000', fontWeight: 'bold' }}>✕</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.simSub}>
              Use this console to trigger simulated dispatches. This fires the 30-second priority assignment overlay and routes dispatches.
            </Text>
            <TouchableOpacity style={styles.simulateBtn} onPress={handleSimulateIncomingRequest}>
              <Text style={styles.simulateBtnText}>Simulate Dispatch (2.3 KM)</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* DISPATCH NOTIFICATION OVERLAY MODAL */}
      {activeRequest && (
        <Modal transparent visible animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalHeaderTitle}>🚨 NEW SERVICE REQUEST</Text>
                <View style={styles.timerBadge}>
                  <Text style={styles.timerText}>{countdown}s</Text>
                </View>
              </View>
              
              {/* Countdown progress bar */}
              <View style={styles.progressBarBg}>
                <View style={[styles.progressBarFill, { width: `${(countdown / 30) * 100}%` }]} />
              </View>

              <View style={styles.modalBody}>
                <Text style={styles.modalLabel}>Required Service</Text>
                <Text style={styles.modalServiceText}>{activeRequest.service_type}</Text>

                <View style={styles.detailsGrid}>
                  <View style={styles.gridBox}>
                    <Text style={styles.gridLabel}>Customer</Text>
                    <Text style={styles.gridValue}>{activeRequest.customer_name}</Text>
                  </View>
                  <View style={styles.gridBox}>
                    <Text style={styles.gridLabel}>Distance</Text>
                    <Text style={styles.gridValue}>{activeRequest.distance} KM</Text>
                  </View>
                </View>

                <Text style={styles.modalLabel}>Location Address</Text>
                <Text style={styles.addressValue}>{activeRequest.location_address}</Text>

                {/* Map Display showing route */}
                <View style={styles.miniMapContainer}>
                  <MapView
                    style={styles.miniMap}
                    initialRegion={{
                      latitude: (activeRequest.latitude + 17.258) / 2 || 17.2514,
                      longitude: (activeRequest.longitude + 78.44) / 2 || 78.4325,
                      latitudeDelta: 0.04,
                      longitudeDelta: 0.04,
                    }}
                  >
                    <Marker coordinate={{ latitude: activeRequest.latitude, longitude: activeRequest.longitude }} title="Citizen" pinColor="red" />
                    <Marker coordinate={{ latitude: 17.258, longitude: 78.44 }} title="You" pinColor="green" />
                    
                    <Polyline
                      coordinates={[
                        { latitude: 17.258, longitude: 78.44 },
                        { latitude: activeRequest.latitude, longitude: activeRequest.longitude }
                      ]}
                      strokeColor="#FFC700"
                      strokeWidth={3}
                    />
                  </MapView>
                  <View style={styles.mapLabel}><Text style={styles.mapLabelText}>Visualizing Dispatch Route</Text></View>
                </View>

                {/* Contact and Navigation options */}
                <View style={styles.optionRow}>
                  <TouchableOpacity style={styles.optionBtn} onPress={() => Linking.openURL(`tel:${activeRequest.customer_phone}`)}>
                    <Text style={styles.optionBtnText}>📞 Call Citizen</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.optionBtn} onPress={() => Linking.openURL(`https://maps.google.com/?q=${activeRequest.latitude},${activeRequest.longitude}`)}>
                    <Text style={styles.optionBtnText}>📍 Navigation</Text>
                  </TouchableOpacity>
                </View>

                {/* Accept and Reject Actions */}
                <View style={styles.actionRow}>
                  <TouchableOpacity style={styles.rejectBtn} onPress={handleRejectSimulated}>
                    <Text style={styles.actionBtnText}>Reject</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.confirmBtn} onPress={handleAcceptSimulated}>
                    <Text style={styles.actionBtnText}>Accept</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFC700', // Bright yellow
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
  logoText: {
    fontFamily: Typography.displayBold,
    fontSize: Typography.sizes.lg,
    color: '#000000',
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bellWrapper: {
    width: 36,
    height: 36,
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
  statusToggleBar: {
    backgroundColor: '#FFFBE0', // cream background status bar
    borderBottomWidth: 1.5,
    borderBottomColor: '#000000',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  operatorStatusText: {
    fontFamily: Typography.displayBold,
    fontSize: 10,
    color: '#000000',
    fontWeight: 'bold',
  },
  alwaysOnlineBadge: {
    backgroundColor: '#000000',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  alwaysOnlineText: {
    fontFamily: Typography.displayBold,
    fontSize: 8.5,
    color: '#FFFFFF',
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
    fontSize: 22,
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
  btnRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  exportBtn: {
    flex: 1.1,
    backgroundColor: '#FFFBE0',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.full,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 10.5,
    color: '#000000',
    fontWeight: 'bold',
  },
  newMissionBtn: {
    flex: 0.9,
    backgroundColor: '#000000',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: Radius.full,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusCircle: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#FFC700',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  newMissionText: {
    fontFamily: Typography.displayBold,
    fontSize: 10.5,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  statsContainer: {
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  darkCard: {
    backgroundColor: '#1E1E1E', // charcoal card background
    borderWidth: 1.5,
    borderColor: '#FFFBE0',
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.sm,
    ...Shadows.card,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  cardIconOutline: {
    width: 32,
    height: 32,
    borderWidth: 1.5,
    borderColor: '#FFC700',
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  growthText: {
    fontFamily: Typography.displayBold,
    fontSize: 10.5,
    color: '#FFC700',
    fontWeight: 'bold',
  },
  cardLabel: {
    fontFamily: Typography.displayBold,
    fontSize: 10,
    color: '#8A8A8A',
    fontWeight: 'bold',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  cardBigNumber: {
    fontFamily: Typography.bodyBold,
    fontSize: 32,
    color: '#FFC700', // bold yellow counter text
    fontWeight: '900',
    marginBottom: Spacing.sm,
  },
  cardFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
    paddingTop: Spacing.sm,
  },
  cardFooterMuted: {
    fontFamily: Typography.displayBold,
    fontSize: 10.5,
    color: '#8A8A8A',
  },
  cardFooterAlert: {
    fontFamily: Typography.displayBold,
    fontSize: 10.5,
    color: '#FFC700',
    fontWeight: 'bold',
  },
  chartHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  chartTitle: {
    fontFamily: Typography.bodyBold,
    fontSize: 14.5,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  dropdownBadge: {
    borderWidth: 1,
    borderColor: '#444444',
    borderRadius: Radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  dropdownText: {
    fontFamily: Typography.displayBold,
    fontSize: 9.5,
    color: '#8A8A8A',
  },
  revenueStubChart: {
    height: 100,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  revBar: {
    width: '9%',
    backgroundColor: '#FFC700', // yellow bar chart fill
    borderRadius: Radius.xs,
  },
  chartLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xs,
    marginTop: Spacing.sm,
  },
  chartLabelText: {
    fontFamily: Typography.displayBold,
    fontSize: 9,
    color: '#8A8A8A',
    width: '12%',
    textAlign: 'center',
  },
  progressRow: {
    marginBottom: Spacing.md,
  },
  progressLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  progressLabel: {
    fontFamily: Typography.displayBold,
    fontSize: 11.5,
    color: '#FFFFFF',
  },
  progressPct: {
    fontFamily: Typography.displayBold,
    fontSize: 11.5,
    color: '#FFC700',
    fontWeight: 'bold',
  },
  progressBg: {
    height: 8,
    backgroundColor: '#333333',
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FFC700',
  },
  distributionNotice: {
    backgroundColor: '#332A15',
    borderWidth: 1.5,
    borderColor: '#FFC700',
    borderRadius: Radius.md,
    padding: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: Spacing.sm,
  },
  noticeIcon: {
    fontSize: 15,
  },
  noticeText: {
    flex: 1,
    fontFamily: Typography.body,
    fontSize: 11,
    color: '#FFC700',
    lineHeight: 14,
  },
  liveOperationsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  activeBadge: {
    backgroundColor: '#FFC700',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  activeBadgeText: {
    fontFamily: Typography.displayBold,
    fontSize: 9,
    color: '#000000',
    fontWeight: '900',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    borderBottomWidth: 1.5,
    borderBottomColor: '#444444',
    paddingBottom: 6,
    marginBottom: Spacing.sm,
  },
  tableHeaderLabel: {
    fontFamily: Typography.displayBold,
    fontSize: 9,
    color: '#8A8A8A',
    fontWeight: 'bold',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
    paddingVertical: Spacing.sm,
  },
  missionId: {
    fontFamily: Typography.displayBold,
    fontSize: 11,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  typeCol: {
    width: '45%',
    flexDirection: 'row',
    alignItems: 'center',
  },
  missionType: {
    fontFamily: Typography.body,
    fontSize: 11,
    color: '#E0E0E0',
  },
  statusCol: {
    width: '25%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontFamily: Typography.displayBold,
    fontSize: 10,
    color: '#E0E0E0',
  },
  simulatorCard: {
    backgroundColor: '#FFFBE0',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderStyle: 'dashed',
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    marginTop: Spacing.md,
  },
  simHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  simTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 13,
    color: '#000000',
    fontWeight: '900',
  },
  simSub: {
    fontFamily: Typography.body,
    fontSize: 11,
    color: '#333333',
    lineHeight: 16,
    marginBottom: Spacing.md,
  },
  simulateBtn: {
    backgroundColor: '#000000',
    paddingVertical: 12,
    borderRadius: Radius.sm,
    alignItems: 'center',
  },
  simulateBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 11.5,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  // DISPATCH NOTIFICATION OVERLAY MODAL
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFBE0',
    width: '100%',
    borderRadius: Radius.lg,
    borderWidth: 2,
    borderColor: '#000000',
    overflow: 'hidden',
    ...Shadows.card,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#B31B1B',
  },
  modalHeaderTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 13.5,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  timerBadge: {
    backgroundColor: 'rgba(0,0,0,0.3)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  timerText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 12,
    fontFamily: Typography.displayBold,
  },
  progressBarBg: {
    height: 4,
    backgroundColor: 'rgba(0,0,0,0.1)',
    width: '100%',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#B31B1B',
  },
  modalBody: {
    padding: 16,
  },
  modalLabel: {
    fontFamily: Typography.displayBold,
    fontSize: 9.5,
    color: '#555555',
    marginBottom: 4,
  },
  modalServiceText: {
    fontFamily: Typography.displayBold,
    fontSize: 18,
    color: '#B31B1B',
    fontWeight: '900',
    marginBottom: 12,
  },
  detailsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  gridBox: {
    flex: 1,
    backgroundColor: '#FFEFA6',
    borderWidth: 1.5,
    borderColor: '#000000',
    padding: 10,
    borderRadius: Radius.md,
  },
  gridLabel: {
    fontFamily: Typography.displayBold,
    fontSize: 8.5,
    color: '#555555',
  },
  gridValue: {
    fontFamily: Typography.bodyBold,
    fontSize: 12,
    color: '#000000',
    fontWeight: '800',
    marginTop: 2,
  },
  addressValue: {
    fontFamily: Typography.bodyBold,
    fontSize: 12.5,
    color: '#000000',
    marginBottom: 12,
  },
  miniMapContainer: {
    height: 140,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: '#000000',
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 12,
  },
  miniMap: {
    ...StyleSheet.absoluteFillObject,
  },
  mapLabel: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  mapLabelText: {
    fontSize: 8,
    color: '#FFFFFF',
    fontFamily: Typography.displayBold,
  },
  optionRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  optionBtn: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#000000',
    paddingVertical: 10,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  optionBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 11,
    color: '#000000',
    fontWeight: 'bold',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  rejectBtn: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#000000',
    paddingVertical: 12,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  confirmBtn: {
    flex: 1,
    backgroundColor: '#000000',
    borderWidth: 1.5,
    borderColor: '#000000',
    paddingVertical: 12,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  actionBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});
