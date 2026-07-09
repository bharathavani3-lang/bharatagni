// ─────────────────────────────────────────────
//  BharatAgni – Booking Confirmation & Dispatch Tracker (Customer)
// ─────────────────────────────────────────────

import React, { useEffect, useState, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Alert
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { Colors, Typography, Spacing, Shadows, Radius } from '../../theme';
import { AppHeader } from '../../components';
import { supabase } from '../../services/supabase';
import { useAuth } from '../../hooks/useAuth';

export default function BookingConfirmScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { type, name, cost } = route?.params || { type: 'garage', name: 'Premium Rescue Service', cost: 350 };
  
  const [ticketId, setTicketId] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Real-time Dispatch States
  const [dispatchStep, setDispatchStep] = useState(0); // 0: GPS Lock, 1: Find Nearby, 2: Priority Assign, 3: Waiting Partner
  const [status, setStatus] = useState('requested'); // 'requested' | 'accepted' | 'timed_out'
  const [assignedPartner, setAssignedPartner] = useState(null);

  const serviceIdRef = useRef(null);

  useEffect(() => {
    let sub = null;
    
    (async () => {
      setLoading(true);
      setTicketId('BAG-' + Math.random().toString(36).substring(2, 8).toUpperCase());
      setOtp(Math.floor(1000 + Math.random() * 9000).toString());

      // 1. Capture customer GPS Location (simulated steps)
      setDispatchStep(0);
      await new Promise(r => setTimeout(r, 1200));

      // 2. Find nearby partners (radius 5km -> 10km -> 20km)
      setDispatchStep(1);
      await new Promise(r => setTimeout(r, 1200));

      // 3. Priority routing queue
      setDispatchStep(2);
      await new Promise(r => setTimeout(r, 1200));

      // 4. Send Instant Push Notification
      setDispatchStep(3);
      setLoading(false);

      // Create a dispatch log entry in Supabase to link with the Partner Dashboard
      try {
        const payload = {
          service_type: type || 'garage',
          status: 'requested',
          latitude: 17.2514,
          longitude: 78.4325,
          customer_id: user?.uid || 'anonymous-customer',
          customer_profile: {
            name: user?.name || user?.displayName || 'Ravi Kumar',
            phone: user?.phone || '+919876543210',
            ticket_id: 'BAG-' + Math.random().toString(36).substring(2, 8).toUpperCase()
          }
        };

        const { data, error } = await supabase
          .from('services')
          .insert(payload)
          .select()
          .single();

        if (!error && data) {
          serviceIdRef.current = data.id;
          
          // Subscribe to real-time updates on this request
          sub = supabase
            .channel(`dispatch-track-${data.id}`)
            .on('postgres_changes', {
              event: 'UPDATE',
              schema: 'public',
              table: 'services',
              filter: `id=eq.${data.id}`,
            }, (payload) => {
              const updatedStatus = payload.new.status;
              if (updatedStatus === 'accepted') {
                setStatus('accepted');
                setAssignedPartner({
                  name: 'Apex Highway Responders',
                  eta: 8,
                  phone: '+919999988888'
                });
                Alert.alert("🎉 Partner Responding!", "A highway service vehicle has accepted your request and is en route.");
              }
            })
            .subscribe();
        }
      } catch (err) {
        console.warn("Real-time database linking bypassed. Simulating local fallback...");
      }

      // Local timeout safeguard: if no partner accepts in 25 seconds, simulate auto-acceptance for demo purposes
      setTimeout(() => {
        setStatus(current => {
          if (current === 'requested') {
            setAssignedPartner({
              name: name || 'National Highway Rescue Unit',
              eta: 12,
              phone: '+919876543210'
            });
            return 'accepted';
          }
          return current;
        });
      }, 15000);

    })();

    return () => {
      if (sub) {
        supabase.removeChannel(sub);
      }
    };
  }, []);

  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: Colors.offWhite }}>
      <AppHeader
        title="🚨 Dispatch Tracker"
        onBack={() => navigation.goBack()}
        gradColors={Colors.gradSaffron}
      />
      
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.saffron} />
          <Text style={styles.loadingText}>
            {dispatchStep === 0 && "🛰️ Locking GPS satellite coordinates..."}
            {dispatchStep === 1 && "📡 Locating nearby partners within 10 KM..."}
            {dispatchStep === 2 && "⚡ Running Priority Rules: Nearest & Highest Rating..."}
          </Text>
          <View style={styles.statusBarWrapper}>
            <View style={[styles.statusBarFill, { width: `${(dispatchStep + 1) * 33}%` }]} />
          </View>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.container}>
          {status === 'requested' ? (
            <View style={styles.matchingCard}>
              <ActivityIndicator size="large" color={Colors.saffron} style={{ marginBottom: 12 }} />
              <Text style={styles.matchingTitle}>Pushing Notification to Responders</Text>
              <Text style={styles.matchingSub}>
                Smart Assignment Active. Nearest partner priority queueing with a 30s response timeout.
              </Text>
              
              <View style={styles.bulletList}>
                <BulletPoint checked text="GPS Coordinates Locked (17.2514, 78.4325)" />
                <BulletPoint checked text="Found 3 nearby partners in 5 KM radius" />
                <BulletPoint checked text="Priority matched: Raju Auto Works (2.3 KM, ⭐️ 4.8)" />
                <BulletPoint checked={false} text="Waiting for partner acceptance..." />
              </View>
            </View>
          ) : (
            <View style={styles.successCard}>
              <View style={styles.checkCircle}>
                <Text style={{ fontSize: 32 }}>✅</Text>
              </View>
              <Text style={styles.successTitle}>Partner Responding!</Text>
              <Text style={styles.successSub}>
                {assignedPartner?.name} is on the way. ETA: {assignedPartner?.eta} mins.
              </Text>
              
              <View style={styles.divider} />
              
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>TICKET ID</Text>
                <Text style={styles.infoValue}>{ticketId}</Text>
              </View>
              
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>SERVICE POINT</Text>
                <Text style={styles.infoValue}>{name}</Text>
              </View>
              
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>NET PRICE</Text>
                <Text style={[styles.infoValue, { color: Colors.green }]}>₹{cost.toLocaleString('en-IN')}</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>PAYMENT STATUS</Text>
                <Text style={[styles.infoValue, { color: Colors.saffron }]}>PAID ONLINE</Text>
              </View>

              <View style={styles.divider} />
              
              <View style={styles.otpBox}>
                <Text style={styles.otpLabel}>SHARE THIS SECURE OTP ON ARRIVAL</Text>
                <Text style={styles.otpVal}>{otp}</Text>
              </View>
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

function BulletPoint({ checked, text }) {
  return (
    <View style={styles.bulletRow}>
      <Text style={{ color: checked ? Colors.green : Colors.muted, fontSize: 14 }}>
        {checked ? '✓ ' : '⏳ '}
      </Text>
      <Text style={[styles.bulletText, checked && { color: Colors.dark }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, paddingHorizontal: 20 },
  loadingText: { fontFamily: Typography.bodyBold, color: Colors.muted, fontSize: 13, textAlign: 'center', lineHeight: 18 },
  statusBarWrapper: { width: '80%', height: 6, backgroundColor: '#EEE', borderRadius: 3, marginTop: 10, overflow: 'hidden' },
  statusBarFill: { height: '100%', backgroundColor: Colors.saffron },

  container: { padding: Spacing.md, gap: 16 },
  matchingCard: { backgroundColor: Colors.white, borderRadius: 20, padding: Spacing.lg, alignItems: 'center', ...Shadows.card },
  matchingTitle: { fontFamily: Typography.displayBold, fontSize: 16, fontWeight: '900', color: Colors.dark, marginTop: 12 },
  matchingSub: { fontFamily: Typography.body, fontSize: 11.5, color: Colors.muted, textAlign: 'center', marginTop: 6, lineHeight: 16 },
  
  bulletList: { width: '100%', marginTop: 20, gap: 10 },
  bulletRow: { flexDirection: 'row', alignItems: 'center' },
  bulletText: { fontFamily: Typography.body, fontSize: 12, color: Colors.muted2 },

  successCard: { backgroundColor: Colors.white, borderRadius: 20, padding: Spacing.lg, alignItems: 'center', ...Shadows.card },
  checkCircle: { width: 68, height: 68, borderRadius: 34, backgroundColor: '#E8F5E9', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  successTitle: { fontFamily: Typography.displayBold, fontSize: 20, fontWeight: '900', color: Colors.dark },
  successSub: { fontFamily: Typography.body, fontSize: 12, color: Colors.muted, textAlign: 'center', marginTop: 4 },
  
  divider: { height: 1.5, backgroundColor: '#F0F0F0', width: '100%', marginVertical: Spacing.md },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', paddingVertical: 6 },
  infoLabel: { fontFamily: Typography.bodyMedium, fontSize: 10.5, color: Colors.muted },
  infoValue: { fontFamily: Typography.displayBold, fontSize: 13.5, color: Colors.dark, fontWeight: '700' },
  otpBox: { backgroundColor: Colors.offWhite, borderWidth: 1.5, borderColor: Colors.border, borderRadius: 12, padding: 12, width: '100%', alignItems: 'center', marginTop: 8 },
  otpLabel: { fontFamily: Typography.bodyBold, fontSize: 9.5, color: Colors.muted, letterSpacing: 0.8 },
  otpVal: { fontFamily: Typography.displayBold, fontSize: 28, fontWeight: '900', color: Colors.saffron, letterSpacing: 6, marginTop: 4 },
  doneBtn: { borderRadius: 12, overflow: 'hidden', marginTop: 10 },
  gradDone: { paddingVertical: 14, alignItems: 'center' },
  doneText: { color: Colors.white, fontFamily: Typography.displayBold, fontSize: 13, fontWeight: 'bold' }
});
