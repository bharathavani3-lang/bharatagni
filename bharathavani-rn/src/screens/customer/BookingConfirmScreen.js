// ─────────────────────────────────────────────
//  BharatAgni – Booking Confirmation & Real Dispatch Tracker
// ─────────────────────────────────────────────

import React, { useEffect, useState, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Alert, Linking
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { Colors, Typography, Spacing, Shadows, Radius } from '../../theme';
import { AppHeader } from '../../components';
import { supabase } from '../../services/supabase';
import { getCurrentLocation } from '../../services/location';
import { requestLocationPermission } from '../../services/permissions';
import { processPayment } from '../../services/payment';
import {
  checkIsOnline,
  loadOfflineCache,
  saveOfflineCache,
  queueOfflineServiceRequest,
  removeQueuedOfflineRequest,
} from '../../services/regionAndOffline';
import { useAuth } from '../../hooks/useAuth';

export default function BookingConfirmScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const {
    type = 'garage',
    partnerId = null,
    name = 'Service Request',
    partnerPhone = '',
    cost = 0,
    offlinePreferred = false,
  } = route?.params || {};

  const [ticketId, setTicketId] = useState('');
  const [coords, setCoords] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [status, setStatus] = useState('requested'); // 'requested' | 'offline_queued' | 'accepted' | 'completed' | 'cancelled'
  const [isOfflineBooking, setIsOfflineBooking] = useState(false);
  const [assignedPartner, setAssignedPartner] = useState(null);
  const [paying, setPaying] = useState(false);
  const [paidInfo, setPaidInfo] = useState(null);
  const serviceIdRef = useRef(null);
  const offlineIdRef = useRef(null);

  useEffect(() => {
    let sub = null;

    (async () => {
      setLoading(true);
      setError(null);
      try {
        // Get GPS (works via satellite chip even without internet!), fallback to cached GPS
        let currentCoords = null;
        try {
          const hasLoc = await requestLocationPermission();
          if (hasLoc) {
            currentCoords = await getCurrentLocation();
            if (currentCoords) await saveOfflineCache('last_location', currentCoords);
          }
        } catch {}
        if (!currentCoords) {
          const cachedLoc = await loadOfflineCache('last_location');
          if (cachedLoc?.data) currentCoords = cachedLoc.data;
        }
        setCoords(currentCoords);

        const newTicket = 'BAG-' + Date.now().toString(36).toUpperCase().slice(-6);
        setTicketId(newTicket);

        const payload = {
          service_type: type,
          partner_id: partnerId,
          status: 'requested',
          latitude: currentCoords?.latitude ?? null,
          longitude: currentCoords?.longitude ?? null,
          customer_id: user?.uid || `offline_${Date.now()}`,
          customer_profile: {
            name: user?.name || user?.displayName || 'Traveler',
            phone: user?.phone || '',
            email: user?.email || '',
            ticket_id: newTicket,
            partner_name: name,
            partner_phone: partnerPhone || '',
            estimated_cost: cost,
          },
        };

        const saveOffline = async () => {
          const entry = await queueOfflineServiceRequest(payload);
          offlineIdRef.current = entry?._offlineId || null;
          setIsOfflineBooking(true);
          setStatus('offline_queued');
        };

        const online = offlinePreferred ? false : await checkIsOnline();
        if (!online || !user?.uid || user?.isOfflineMode) {
          await saveOffline();
          return;
        }

        try {
          const { data, error: insertError } = await supabase
            .from('services')
            .insert(payload)
            .select()
            .single();

          if (insertError) throw insertError;

          serviceIdRef.current = data.id;

          sub = supabase
            .channel(`dispatch-track-${data.id}`)
            .on('postgres_changes', {
              event: 'UPDATE',
              schema: 'public',
              table: 'services',
              filter: `id=eq.${data.id}`,
            }, async (evt) => {
              const updated = evt.new;
              setStatus(updated.status);
              if (updated.status === 'accepted' && updated.partner_id) {
                const { data: partnerRow } = await supabase
                  .from('users')
                  .select('phone, profile')
                  .eq('id', updated.partner_id)
                  .maybeSingle();
                setAssignedPartner({
                  name: partnerRow?.profile?.businessName || partnerRow?.profile?.name || name,
                  phone: partnerRow?.profile?.mobileNumber || partnerRow?.phone || '',
                });
                Alert.alert('Partner Accepted', 'A registered partner has accepted your request.');
              }
            })
            .subscribe();
        } catch {
          // Network dropped during booking — queue offline seamlessly instead of failing!
          await saveOffline();
        }
      } catch (e) {
        setError(e.message || 'Could not process booking request.');
      } finally {
        setLoading(false);
      }
    })();

    return () => {
      if (sub) supabase.removeChannel(sub);
    };
  }, []);

  const handleCancel = async () => {
    if (offlineIdRef.current) {
      await removeQueuedOfflineRequest(offlineIdRef.current);
    }
    if (serviceIdRef.current) {
      try {
        await supabase.from('services').update({ status: 'cancelled' }).eq('id', serviceIdRef.current);
      } catch {}
    }
    navigation.navigate('Home');
  };

  const handlePayNow = async () => {
    if (!cost || Number(cost) < 1) return;
    setPaying(true);
    try {
      const payment = await processPayment({
        bookingDocId: serviceIdRef.current,
        bookingId: ticketId || `ba_${Date.now()}`,
        amountINR: Number(cost),
        customerName: user?.name || '',
        customerPhone: user?.phone || '',
        customerEmail: user?.email || '',
        customerId: user?.uid || '',
        partnerId,
      });
      setPaidInfo(payment);
      Alert.alert(
        'Payment Verified',
        `₹${Number(cost).toLocaleString('en-IN')} paid & verified.\nPayment ID: ${payment.razorpay_payment_id}`
      );
    } catch (e) {
      Alert.alert('Payment Failed', e?.description || e?.message || 'Payment was cancelled or could not be verified.');
    } finally {
      setPaying(false);
    }
  };

  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: Colors.offWhite }}>
      <AppHeader
        title="Dispatch Tracker"
        onBack={() => navigation.goBack()}
        gradColors={Colors.gradSaffron}
      />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.saffron} />
          <Text style={styles.loadingText}>Locking your live GPS & sending request to real partners…</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <View style={styles.errorCard}>
            <Text style={styles.errorTitle}>Request Not Sent</Text>
            <Text style={styles.errorSub}>{error}</Text>
            <TouchableOpacity style={styles.doneBtn} onPress={() => navigation.goBack()}>
              <LinearGradient colors={Colors.gradSaffron} style={styles.gradDone}>
                <Text style={styles.doneText}>GO BACK</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.container}>
          {isOfflineBooking || status === 'offline_queued' ? (
            <View style={styles.matchingCard}>
              <Text style={{ fontSize: 36, marginBottom: 6 }}>📶</Text>
              <Text style={styles.matchingTitle}>Garage Booking Saved Offline</Text>
              <Text style={styles.matchingSub}>
                Your request is saved on this device and will be sent automatically as soon as your internet connection returns.
              </Text>

              <View style={styles.divider} />
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>TICKET ID</Text>
                <Text style={styles.infoValue}>{ticketId}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>SERVICE</Text>
                <Text style={styles.infoValue}>{name}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>STATUS</Text>
                <Text style={[styles.infoValue, { color: '#EA580C' }]}>QUEUED (AUTO-SYNC)</Text>
              </View>
              {coords && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>SAVED GPS</Text>
                  <Text style={styles.infoValue}>
                    {coords.latitude.toFixed(4)}, {coords.longitude.toFixed(4)}
                  </Text>
                </View>
              )}

              {partnerPhone ? (
                <TouchableOpacity
                  style={styles.payBtn}
                  onPress={() => Linking.openURL(`tel:${partnerPhone}`)}
                >
                  <Text style={styles.payBtnText}>CALL GARAGE ({partnerPhone})</Text>
                </TouchableOpacity>
              ) : null}

              <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel}>
                <Text style={styles.cancelText}>CANCEL OFFLINE BOOKING</Text>
              </TouchableOpacity>
            </View>
          ) : status === 'requested' ? (
            <View style={styles.matchingCard}>
              <ActivityIndicator size="large" color={Colors.saffron} style={{ marginBottom: 12 }} />
              <Text style={styles.matchingTitle}>Waiting for Partner Acceptance</Text>
              <Text style={styles.matchingSub}>
                Your real request has been saved and broadcast to registered partners.
              </Text>

              <View style={styles.divider} />
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>TICKET ID</Text>
                <Text style={styles.infoValue}>{ticketId}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>SERVICE</Text>
                <Text style={styles.infoValue}>{name}</Text>
              </View>
              {coords && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>LIVE GPS</Text>
                  <Text style={styles.infoValue}>
                    {coords.latitude.toFixed(4)}, {coords.longitude.toFixed(4)}
                  </Text>
                </View>
              )}

              <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel}>
                <Text style={styles.cancelText}>CANCEL REQUEST</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.successCard}>
              <View style={styles.checkCircle}>
                <Text style={{ fontSize: 32 }}>✅</Text>
              </View>
              <Text style={styles.successTitle}>Partner Responding!</Text>
              <Text style={styles.successSub}>
                {assignedPartner?.name || name} accepted your request.
              </Text>

              <View style={styles.divider} />

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>TICKET ID</Text>
                <Text style={styles.infoValue}>{ticketId}</Text>
              </View>
              {assignedPartner?.phone ? (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>PARTNER PHONE</Text>
                  <Text style={styles.infoValue}>{assignedPartner.phone}</Text>
                </View>
              ) : null}
              {cost > 0 ? (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>BASE RATE</Text>
                  <Text style={[styles.infoValue, { color: Colors.green }]}>₹{cost.toLocaleString('en-IN')}</Text>
                </View>
              ) : null}
              {paidInfo ? (
                <View style={styles.paidBadge}>
                  <Text style={styles.paidBadgeText}>PAID ✓ ({paidInfo.razorpay_payment_id})</Text>
                </View>
              ) : cost >= 1 ? (
                <TouchableOpacity
                  style={[styles.payBtn, paying && { opacity: 0.65 }]}
                  onPress={handlePayNow}
                  disabled={paying}
                >
                  <Text style={styles.payBtnText}>
                    {paying ? 'OPENING RAZORPAY…' : `PAY ₹${Number(cost).toLocaleString('en-IN')} WITH RAZORPAY`}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          )}

          <TouchableOpacity style={styles.doneBtn} onPress={() => navigation.navigate('Home')}>
            <LinearGradient colors={Colors.gradSaffron} style={styles.gradDone}>
              <Text style={styles.doneText}>GO BACK TO HOME</Text>
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, paddingHorizontal: 20 },
  loadingText: { fontFamily: Typography.bodyBold, color: Colors.muted, fontSize: 13, textAlign: 'center', lineHeight: 18 },
  errorCard: { width: '100%', backgroundColor: '#FFFBE0', borderWidth: 2, borderColor: '#000', borderRadius: Radius.lg, padding: Spacing.xl, alignItems: 'center', ...Shadows.card },
  errorTitle: { fontFamily: Typography.displayBold, fontSize: 17, fontWeight: '900', color: '#B31B1B' },
  errorSub: { fontFamily: Typography.body, fontSize: 12.5, color: '#333', textAlign: 'center', marginTop: 6, marginBottom: 14 },

  container: { padding: Spacing.md, gap: 16 },
  matchingCard: { backgroundColor: Colors.white, borderRadius: 20, padding: Spacing.lg, alignItems: 'center', ...Shadows.card },
  matchingTitle: { fontFamily: Typography.displayBold, fontSize: 16, fontWeight: '900', color: Colors.dark, marginTop: 12, textAlign: 'center' },
  matchingSub: { fontFamily: Typography.body, fontSize: 11.5, color: Colors.muted, textAlign: 'center', marginTop: 6, lineHeight: 16 },

  successCard: { backgroundColor: Colors.white, borderRadius: 20, padding: Spacing.lg, alignItems: 'center', ...Shadows.card },
  checkCircle: { width: 68, height: 68, borderRadius: 34, backgroundColor: '#E8F5E9', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  successTitle: { fontFamily: Typography.displayBold, fontSize: 20, fontWeight: '900', color: Colors.dark },
  successSub: { fontFamily: Typography.body, fontSize: 12, color: Colors.muted, textAlign: 'center', marginTop: 4 },

  divider: { height: 1.5, backgroundColor: '#F0F0F0', width: '100%', marginVertical: Spacing.md },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', paddingVertical: 6 },
  infoLabel: { fontFamily: Typography.bodyMedium, fontSize: 10.5, color: Colors.muted },
  infoValue: { fontFamily: Typography.displayBold, fontSize: 13, color: Colors.dark, fontWeight: '700' },
  cancelBtn: { marginTop: 14, borderWidth: 1.5, borderColor: '#B31B1B', borderRadius: 10, paddingHorizontal: 18, paddingVertical: 9 },
  cancelText: { fontFamily: Typography.displayBold, fontSize: 11, fontWeight: '900', color: '#B31B1B' },
  payBtn: { marginTop: 14, width: '100%', backgroundColor: '#000000', borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  payBtnText: { fontFamily: Typography.displayBold, fontSize: 12, fontWeight: '900', color: '#FFC700', letterSpacing: 0.5 },
  paidBadge: { marginTop: 14, width: '100%', backgroundColor: '#E8F5E9', borderWidth: 1.5, borderColor: '#00A550', borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  paidBadgeText: { fontFamily: Typography.displayBold, fontSize: 11, fontWeight: '900', color: '#007A3D' },
  doneBtn: { borderRadius: 12, overflow: 'hidden', marginTop: 10, width: '100%' },
  gradDone: { paddingVertical: 14, alignItems: 'center' },
  doneText: { color: Colors.white, fontFamily: Typography.displayBold, fontSize: 13, fontWeight: 'bold' },
});
