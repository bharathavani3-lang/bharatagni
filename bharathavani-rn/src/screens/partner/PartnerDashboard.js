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
  const [allJobs, setAllJobs] = useState([]);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [pendingRevenue, setPendingRevenue] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  // Incoming Request Alert State
  const [activeRequest, setActiveRequest] = useState(null);
  const [countdown, setCountdown] = useState(30);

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
        // Trigger real overlay alert for new incoming bookings if online
        if (isOnline || !showOfflineToggle) {
          const newJob = payload.new;
          const details = getProfile(newJob);
          setActiveRequest({
            id: newJob.id,
            customer_name: details.name || 'Customer',
            customer_phone: details.phone || '',
            service_type: newJob.service_type || 'Service Request',
            distance: null,
            location_address: newJob.latitude && newJob.longitude
              ? `${Number(newJob.latitude).toFixed(4)}, ${Number(newJob.longitude).toFixed(4)}`
              : 'Coordinates pending',
            latitude: newJob.latitude,
            longitude: newJob.longitude,
          });
        }
      })
      .subscribe();
      
    return () => supabase.removeChannel(channel);
  }, [user?.uid, isOnline]);

  async function fetchRequests() {
    if (!user?.uid) return;
    setRefreshing(true);
    try {
      const [{ data: pendingData }, { data: partnerJobs }, { data: paymentsData }] = await Promise.all([
        supabase
          .from('services')
          .select('*')
          .eq('status', 'requested')
          .order('created_at', { ascending: false }),
        supabase
          .from('services')
          .select('*')
          .eq('partner_id', user.uid)
          .order('created_at', { ascending: false }),
        supabase
          .from('payments')
          .select('amount, status')
          .eq('partner_id', user.uid),
      ]);
      setRequests(pendingData || []);
      setAllJobs(partnerJobs || []);
      const pays = paymentsData || [];
      setTotalRevenue(
        pays.filter(p => String(p.status || '').toLowerCase() === 'completed' || String(p.status || '').toLowerCase() === 'paid')
          .reduce((s, p) => s + Number(p.amount || 0), 0)
      );
      setPendingRevenue(
        pays.filter(p => String(p.status || '').toLowerCase() === 'pending')
          .reduce((s, p) => s + Number(p.amount || 0), 0)
      );
    } catch (e) {
      console.warn('Partner dashboard fetch failed:', e?.message);
    } finally {
      setRefreshing(false);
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

  const handleAcceptRequest = async () => {
    if (!activeRequest) return;
    try {
      const { error } = await supabase
        .from('services')
        .update({ status: 'accepted', partner_id: user.uid })
        .eq('id', activeRequest.id);
      if (error) throw error;
      const jobData = {
        id: activeRequest.id,
        status: 'accepted',
        customer_name: activeRequest.customer_name,
        customer_phone: activeRequest.customer_phone,
        service_type: activeRequest.service_type,
        latitude: activeRequest.latitude,
        longitude: activeRequest.longitude,
      };
      setActiveRequest(null);
      fetchRequests();
      navigation.navigate('ActiveJob', { job: jobData });
    } catch (e) {
      Alert.alert('Accept Failed', e.message || 'Could not accept this request.');
    }
  };

  const handleRejectRequest = () => {
    setActiveRequest(null);
    Alert.alert('Request Dismissed', 'This request has been dismissed from your screen.');
  };

  const completedJobsCount = allJobs.filter(j => j.status === 'completed').length;
  const activeJobsList = allJobs.filter(j => ['accepted', 'in_progress', 'en_route'].includes(j.status));
  const combinedLiveJobs = [
    ...activeJobsList,
    ...requests.slice(0, 10),
  ];

  // Real service type breakdown from partner jobs + open requests
  const allRelevantJobs = [...allJobs, ...requests];
  const typeCounts = {};
  allRelevantJobs.forEach(j => {
    const k = String(j.service_type || 'other').replace(/_/g, ' ').toUpperCase();
    typeCounts[k] = (typeCounts[k] || 0) + 1;
  });
  const distributionEntries = Object.entries(typeCounts).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const distributionTotal = allRelevantJobs.length || 1;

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
            onPress={() => Alert.alert(
              'Partner Summary',
              `Open Requests: ${requests.length}\nAccepted / Active: ${activeJobsList.length}\nCompleted Jobs: ${completedJobsCount}\nTotal Revenue: ₹${totalRevenue.toLocaleString('en-IN')}`
            )}
          >
            <Text style={{ fontSize: 13, marginRight: 6 }}>📊</Text>
            <Text style={styles.exportBtnText}>VIEW SUMMARY</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.newMissionBtn}
            onPress={fetchRequests}
          >
            <View style={styles.plusCircle}><Text style={{ fontSize: 10, color: '#000000', fontWeight: 'bold' }}>↻</Text></View>
            <Text style={styles.newMissionText}>REFRESH JOBS</Text>
          </TouchableOpacity>
        </View>

        {/* Stats Cards Section (Real Supabase Data) */}
        <View style={styles.statsContainer}>
          
          {/* Card 1: Open Requests */}
          <View style={styles.darkCard}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardIconOutline}>
                <Text style={{ fontSize: 14 }}>📩</Text>
              </View>
              <Text style={styles.growthText}>LIVE</Text>
            </View>
            <Text style={styles.cardLabel}>OPEN REQUESTS</Text>
            <Text style={styles.cardBigNumber}>{requests.length}</Text>
            <View style={styles.cardFooterRow}>
              <Text style={styles.cardFooterMuted}>Assigned to you: {allJobs.length}</Text>
              <Text style={styles.cardFooterAlert}>{isOnline ? 'Online' : 'Offline'}</Text>
            </View>
          </View>

          {/* Card 2: Completed Jobs */}
          <View style={styles.darkCard}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardIconOutline}>
                <Text style={{ fontSize: 14 }}>🛡️</Text>
              </View>
              <Text style={styles.growthText}>VERIFIED</Text>
            </View>
            <Text style={styles.cardLabel}>COMPLETED JOBS</Text>
            <Text style={styles.cardBigNumber}>{completedJobsCount}</Text>
            <View style={styles.cardFooterRow}>
              <Text style={styles.cardFooterMuted}>Active now: {activeJobsList.length}</Text>
              <Text style={styles.cardFooterAlert}>
                {allJobs.length > 0 ? `${Math.round((completedJobsCount / allJobs.length) * 100)}% Done` : 'No Jobs Yet'}
              </Text>
            </View>
          </View>

          {/* Card 3: Total Revenue */}
          <View style={styles.darkCard}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardIconOutline}>
                <Text style={{ fontSize: 14 }}>💳</Text>
              </View>
              <Text style={styles.growthText}>PAYMENTS</Text>
            </View>
            <Text style={styles.cardLabel}>TOTAL REVENUE</Text>
            <Text style={styles.cardBigNumber}>₹{totalRevenue.toLocaleString('en-IN')}</Text>
            <View style={styles.cardFooterRow}>
              <Text style={styles.cardFooterMuted}>Pending: ₹{pendingRevenue.toLocaleString('en-IN')}</Text>
              <Text style={styles.cardFooterAlert}>Supabase Live</Text>
            </View>
          </View>

        </View>

        {/* Service Distribution Card (Real Data) */}
        <View style={styles.darkCard}>
          <Text style={styles.chartTitle}>Service Distribution</Text>
          {distributionEntries.length === 0 ? (
            <Text style={[styles.cardFooterMuted, { marginTop: 10 }]}>
              No live requests or completed jobs recorded yet.
            </Text>
          ) : (
            distributionEntries.map(([label, count]) => {
              const pct = Math.round((count / distributionTotal) * 100);
              return (
                <View key={label} style={[styles.progressRow, { marginTop: 10 }]}>
                  <View style={styles.progressLabelRow}>
                    <Text style={styles.progressLabel}>{label}</Text>
                    <Text style={styles.progressPct}>{pct}% ({count})</Text>
                  </View>
                  <View style={styles.progressBg}>
                    <View style={[styles.progressFill, { width: `${pct}%` }]} />
                  </View>
                </View>
              );
            })
          )}
        </View>

        {/* Live Operations Card (Real Data) */}
        <View style={styles.darkCard}>
          <View style={styles.liveOperationsHeader}>
            <Text style={styles.chartTitle}>Live Operations</Text>
            <View style={styles.activeBadge}>
              <Text style={styles.activeBadgeText}>{combinedLiveJobs.length} LIVE</Text>
            </View>
          </View>

          {combinedLiveJobs.length === 0 ? (
            <Text style={[styles.cardFooterMuted, { paddingVertical: 14 }]}>
              No open or active requests right now. Pull down to refresh.
            </Text>
          ) : (
            <>
              <View style={styles.tableHeaderRow}>
                <Text style={[styles.tableHeaderLabel, { width: '28%' }]}>JOB ID</Text>
                <Text style={[styles.tableHeaderLabel, { width: '44%' }]}>TYPE</Text>
                <Text style={[styles.tableHeaderLabel, { width: '28%', textAlign: 'right' }]}>STATUS</Text>
              </View>
              {combinedLiveJobs.map(job => (
                <TouchableOpacity
                  key={job.id}
                  style={styles.tableRow}
                  onPress={() => {
                    const details = getProfile(job);
                    if (job.status === 'requested') {
                      setActiveRequest({
                        id: job.id,
                        customer_name: details.name || 'Customer',
                        customer_phone: details.phone || '',
                        service_type: job.service_type || 'Service Request',
                        distance: null,
                        location_address: job.latitude && job.longitude
                          ? `${Number(job.latitude).toFixed(4)}, ${Number(job.longitude).toFixed(4)}`
                          : 'Coordinates pending',
                        latitude: job.latitude,
                        longitude: job.longitude,
                      });
                    } else {
                      navigation.navigate('ActiveJob', {
                        job: {
                          id: job.id,
                          status: job.status,
                          customer_name: details.name || 'Customer',
                          customer_phone: details.phone || '',
                          service_type: job.service_type || 'Service Request',
                          latitude: job.latitude,
                          longitude: job.longitude,
                        },
                      });
                    }
                  }}
                >
                  <Text style={[styles.missionId, { width: '28%' }]} numberOfLines={1}>
                    {String(job.id).slice(0, 8).toUpperCase()}
                  </Text>
                  <View style={[styles.typeCol, { width: '44%' }]}>
                    <Text style={styles.missionType} numberOfLines={1}>
                      {String(job.service_type || 'service').replace(/_/g, ' ')}
                    </Text>
                  </View>
                  <View style={[styles.statusCol, { width: '28%' }]}>
                    <View style={[styles.statusDot, { backgroundColor: job.status === 'requested' ? '#FFC700' : '#00E676' }]} />
                    <Text style={styles.statusText}>{String(job.status || '').toUpperCase()}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </>
          )}
        </View>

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
                    <Text style={styles.gridLabel}>Phone</Text>
                    <Text style={styles.gridValue}>{activeRequest.customer_phone || 'Not shared'}</Text>
                  </View>
                </View>

                <Text style={styles.modalLabel}>Location Coordinates</Text>
                <Text style={styles.addressValue}>{activeRequest.location_address}</Text>

                {/* Map Display showing real customer coordinates */}
                {activeRequest.latitude && activeRequest.longitude ? (
                  <View style={styles.miniMapContainer}>
                    <MapView
                      style={styles.miniMap}
                      initialRegion={{
                        latitude: Number(activeRequest.latitude),
                        longitude: Number(activeRequest.longitude),
                        latitudeDelta: 0.04,
                        longitudeDelta: 0.04,
                      }}
                    >
                      <Marker
                        coordinate={{
                          latitude: Number(activeRequest.latitude),
                          longitude: Number(activeRequest.longitude),
                        }}
                        title="Customer"
                        pinColor="red"
                      />
                    </MapView>
                    <View style={styles.mapLabel}><Text style={styles.mapLabelText}>Customer Live Coordinates</Text></View>
                  </View>
                ) : null}

                {/* Contact and Navigation options */}
                <View style={styles.optionRow}>
                  {activeRequest.customer_phone ? (
                    <TouchableOpacity style={styles.optionBtn} onPress={() => Linking.openURL(`tel:${activeRequest.customer_phone}`)}>
                      <Text style={styles.optionBtnText}>📞 Call Citizen</Text>
                    </TouchableOpacity>
                  ) : null}
                  {activeRequest.latitude && activeRequest.longitude ? (
                    <TouchableOpacity style={styles.optionBtn} onPress={() => Linking.openURL(`https://maps.google.com/?q=${activeRequest.latitude},${activeRequest.longitude}`)}>
                      <Text style={styles.optionBtnText}>📍 Navigation</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>

                {/* Accept and Reject Actions */}
                <View style={styles.actionRow}>
                  <TouchableOpacity style={styles.rejectBtn} onPress={handleRejectRequest}>
                    <Text style={styles.actionBtnText}>Reject</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.confirmBtn} onPress={handleAcceptRequest}>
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
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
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
