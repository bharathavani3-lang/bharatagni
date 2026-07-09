// ─────────────────────────────────────────────
//  BharatAgni – Agni AI Service (Local Offline)
// ─────────────────────────────────────────────

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, FlatList,
  Animated, Vibration, Linking, StatusBar, TextInput,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing, Radius, Shadows } from '../../theme';
import { AppHeader, GradientButton, PartnerCard } from '../../components';
import { triggerSOS } from '../../services/emergency';
import { askAgni, QUICK_PROMPTS } from '../../services/agni';
import { useAuth } from '../../hooks/useAuth';
import { getCurrentLocation, reverseGeocode } from '../../services/location';
import { createBooking } from '../../services/booking';

// ══════════════════════════════════════════════
//  SOS SCREEN
// ══════════════════════════════════════════════

export function SOSScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const ring   = useRef(new Animated.Value(1)).current;
  const [address, setAddress] = useState('Detecting…');
  const [coords,  setCoords]  = useState(null);
  const [active,  setActive]  = useState(false);

  // Pulse animation
  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(ring, { toValue: 1.18, duration: 800, useNativeDriver: true }),
        Animated.timing(ring, { toValue: 1,    duration: 800, useNativeDriver: true }),
      ])
    );
    anim.start();
    Vibration.vibrate([100,100,100,300,100,100,100], false); // SOS pattern
    return () => { anim.stop(); Vibration.cancel(); };
  }, []);

  useEffect(() => {
    (async () => {
      const c = await getCurrentLocation();
      setCoords(c);
      const addr = await reverseGeocode(c.latitude, c.longitude);
      setAddress(addr);
      if (!active) {
        await triggerSOS(user.uid, user);
        setActive(true);
      }
    })();
  }, []);

  const handleCancel = () => {
    Vibration.cancel();
    navigation.goBack();
  };

  return (
    <LinearGradient colors={Colors.gradRed} style={[styles.sosContainer, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />

      <Animated.View style={[styles.sosRingOuter, { transform: [{ scale: ring }] }]} />
      <View style={styles.sosCircle}>
        <Text style={{ fontSize: 40 }}>🆘</Text>
      </View>

      <Text style={styles.sosTitle}>⚡ Emergency Activated!</Text>
      <Text style={styles.sosSubtitle}>Your live location is being shared with emergency contacts and all nearby BharatAgni partners</Text>

      <View style={styles.sosLocBox}>
        <Text style={styles.sosLocLabel}>Your location</Text>
        <Text style={styles.sosLocText}>{address}</Text>
        {coords && <Text style={styles.sosCoords}>{coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)}</Text>}
      </View>

      <View style={styles.sosActions}>
        <TouchableOpacity style={styles.sosActBtn} onPress={() => Linking.openURL('tel:112')}>
          <Text style={styles.sosActText}>📞 Call Emergency — 112</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.sosActBtn}>
          <Text style={styles.sosActText}>📱 Notifying Emergency Contacts</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.sosActBtn}>
          <Text style={styles.sosActText}>🚑 Dispatching Nearest Ambulance</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.sosActBtn} onPress={() => {
          if (coords) Linking.openURL(`https://maps.google.com/?q=${coords.latitude},${coords.longitude}`);
        }}>
          <Text style={styles.sosActText}>📍 Share Live Location</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.cancelSOS} onPress={handleCancel}>
        <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>✕ Cancel Emergency</Text>
      </TouchableOpacity>
    </LinearGradient>
  );
}

// ══════════════════════════════════════════════
//  AGNI AI SCREEN
// ══════════════════════════════════════════════

export function AgniScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const listRef = useRef(null);

  const [messages, setMessages] = useState([{
    id: '0', role: 'ai',
    text: '🙏 Namaste ji! I am Agni, your highway AI companion.\n\nI can help with:\n• Vehicle emergencies & troubleshooting\n• Highway routes & conditions\n• First aid instructions\n• Nearby services & food\n\nHow can I assist you today?',
  }]);
  const [input,   setInput]   = useState('');
  const [loading, setLoading] = useState(false);
  const historyRef = useRef([]);

  const send = useCallback(async (text) => {
    const msg = text.trim();
    if (!msg || loading) return;
    setInput('');
    const uid = Date.now().toString();
    setMessages(prev => [...prev, { id: uid, role: 'user', text: msg }]);
    historyRef.current.push({ role: 'user', content: msg });
    setLoading(true);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);

    try {
      const reply = await askAgni(msg, historyRef.current.slice(-10), { highway: 'NH-44' });
      historyRef.current.push({ role: 'assistant', content: reply });
      setMessages(prev => [...prev, { id: uid + 'r', role: 'ai', text: reply }]);
    } catch {
      setMessages(prev => [...prev, { id: uid+'e', role: 'ai', text: '⚠️ I am temporarily unavailable ji. For emergencies, please press the SOS button or call 112.' }]);
    } finally {
      setLoading(false);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [loading]);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, paddingTop: insets.top }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="light-content" />

      <LinearGradient colors={Colors.gradBlue} style={styles.agniHeader}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn2}>
          <Text style={{ color: '#fff', fontSize: 18 }}>←</Text>
        </TouchableOpacity>
        <View style={styles.agniAv}><Text style={{ fontSize: 26 }}>🔥</Text></View>
        <View>
          <Text style={styles.agniTitle}>Agni – AI Assistant</Text>
          <Text style={styles.agniSub}>Your intelligent highway companion</Text>
        </View>
      </LinearGradient>

      {/* Quick chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll} contentContainerStyle={{ gap: 7, paddingHorizontal: 14, paddingVertical: 8 }}>
        {QUICK_PROMPTS.map(q => (
          <TouchableOpacity key={q.label} style={styles.qChip} onPress={() => send(q.text)}>
            <Text style={styles.qChipText}>{q.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Messages */}
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={m => m.id}
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 12, gap: 9 }}
        renderItem={({ item }) => (
          <View style={[styles.bubble, item.role === 'user' ? styles.userBubble : styles.aiBubble]}>
            <LinearGradient 
              colors={item.role === 'user' ? Colors.gradSaffron : [Colors.white, Colors.white]} 
              style={[styles.bubble, item.role === 'user' ? styles.userBubble : styles.aiBubble]}
            >
              <Text style={[styles.bubbleText, item.role === 'user' && { color: Colors.white }]}>
                {item.text}
              </Text>
            </LinearGradient>
          </View>
        )}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
      />

      {loading && (
        <View style={styles.typingRow}>
          <View style={styles.aiBubble}>
            <ActivityIndicator size="small" color={Colors.saffron} />
          </View>
        </View>
      )}

      {/* Input */}
      <View style={[styles.chatBar, { paddingBottom: insets.bottom + 8 }]}>
        <TextInput
          style={styles.chatInput}
          value={input}
          onChangeText={setInput}
          placeholder="Ask Agni anything…"
          placeholderTextColor={Colors.muted}
          onSubmitEditing={() => send(input)}
          returnKeyType="send"
          multiline
        />
        <TouchableOpacity onPress={() => send(input)}>
          <LinearGradient colors={Colors.gradSaffron} style={styles.sendBtn}>
            <Text style={{ color: Colors.white, fontSize: 16 }}>→</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

// ══════════════════════════════════════════════
//  GARAGE SCREEN
// ══════════════════════════════════════════════

export function GarageScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [partners, setPartners] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [booking,  setBooking]  = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        // Fetch real partners from Supabase or use mock for now
        // const nearby = await findNearbyPartners('garage');
        // setPartners(nearby);
        setPartners(MOCK_MECHANICS);
      } catch (e) {}
      setLoading(false);
    })();
  }, []);

  const handleBook = async (partner) => {
    setBooking(true);
    try {
      const b = await createBooking({
        serviceType: 'garage',
        partner_id: partner.uid,
        customer_id: user.uid,
        problem_description: 'Garage service requested via BharatAgni',
      });
      alert(`Booking confirmed! ID: ${b.booking_id}`);
    } catch (e) {
      alert('Booking failed. Please try again.');
    } finally {
      setBooking(false);
    }
  };

  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <AppHeader
        title="🔧 Garage & Repair"
        onBack={() => navigation.goBack()}
        gradColors={Colors.gradSaffron}
      />
      <FlatList
        data={partners}
        keyExtractor={(item) => item.id}
        refreshing={loading}
        onRefresh={() => {}}
        ListHeaderComponent={
          <Text style={styles.nearbyLabel}>Nearby mechanics on your highway</Text>
        }
        renderItem={({ item }) => (
          <PartnerCard
            name={item.name}
            meta={item.meta}
            rating={item.rating}
            eta={item.eta}
            cost={item.cost}
            avatarIcon={item.avatarIcon}
            avatarColor={item.avatarColor}
            onBook={() => handleBook(item)}
          />
        )}
        contentContainerStyle={{ paddingVertical: 8, paddingBottom: 40 }}
      />
      {booking && (
        <View style={styles.bookingOverlay}>
          <ActivityIndicator size="large" color={Colors.white} />
          <Text style={{ color: Colors.white, marginTop: 12, fontFamily: Typography.body }}>Booking Locally…</Text>
        </View>
      )}
    </View>
  );
}


// ── Mock Data ─────────────────────────────────
const MOCK_MECHANICS = [
  { uid: '1', name: 'Raju Auto Works',   meta: 'Tyre · Engine · Electrical', rating: 4.2, totalRatings: 142, baseRate: 250, eta: 8  },
  { uid: '2', name: 'Highway Motors',    meta: 'Multi-brand · Tow · AC',     rating: 4.8, totalRatings: 89,  baseRate: 400, eta: 14 },
  { uid: '3', name: 'National Towing',   meta: 'Flatbed · 24/7 · Highway',   rating: 4.1, totalRatings: 211, baseRate: 700, eta: 22 },
  { uid: '4', name: 'Quick Fix Mobile',  meta: 'Battery · AC · 24×7',        rating: 4.3, totalRatings: 67,  baseRate: 300, eta: 11 },
];

// ── Styles ────────────────────────────────────
const styles = StyleSheet.create({
  // SOS
  sosContainer:  { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24 },
  sosRingOuter:  { position: 'absolute', width: 130, height: 130, borderRadius: 65, backgroundColor: 'rgba(255,255,255,0.12)' },
  sosCircle:     { width: 88, height: 88, borderRadius: 44, backgroundColor: Colors.white, alignItems: 'center', justifyContent: 'center', ...Shadows.red },
  sosTitle:      { fontFamily: Typography.display, fontSize: 22, color: Colors.white, fontWeight: '900' },
  sosSubtitle:   { fontFamily: Typography.body, fontSize: 12.5, color: 'rgba(255,255,255,0.82)', textAlign: 'center', lineHeight: 19, maxWidth: 285 },
  sosLocBox:     { backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 12, padding: 12, width: '100%', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  sosLocLabel:   { fontSize: 10.5, color: 'rgba(255,255,255,0.68)', fontFamily: Typography.body },
  sosLocText:    { fontSize: 14, fontWeight: '700', color: Colors.white, marginTop: 3, fontFamily: Typography.bodyBold },
  sosCoords:     { fontSize: 10.5, color: 'rgba(255,255,255,0.5)', marginTop: 3, fontFamily: Typography.body },
  sosActions:    { width: '100%', gap: 8 },
  sosActBtn:     { backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.27)', borderRadius: 11, padding: 11, alignItems: 'center' },
  sosActText:    { fontFamily: Typography.display, fontSize: 13.5, color: Colors.white, fontWeight: '700' },
  cancelSOS:     { marginTop: 6, padding: 10 },

  // Agni
  agniHeader:   { flexDirection: 'row', alignItems: 'center', gap: 12, padding: Spacing.lg },
  backBtn2:      { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 8, width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  agniAv:       { width: 50, height: 50, borderRadius: 25, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.3)' },
  agniTitle:    { fontFamily: Typography.display, fontSize: 16, color: Colors.white, fontWeight: '800' },
  agniSub:      { fontFamily: Typography.body, fontSize: 11, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  chipsScroll:   { flexGrow: 0 },
  qChip:         { backgroundColor: 'rgba(255,96,0,0.08)', borderWidth: 1.5, borderColor: 'rgba(255,96,0,0.2)', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 },
  qChipText:     { fontSize: 11, color: Colors.saffronDark, fontFamily: Typography.bodyBold },
  bubble:        { maxWidth: '86%', padding: 10, borderRadius: 14 },
  aiBubble:      { backgroundColor: Colors.white, borderBottomLeftRadius: 3, alignSelf: 'flex-start', ...Shadows.card },
  userBubble:    { alignSelf: 'flex-end', borderBottomRightRadius: 3 },
  bubbleText:    { fontFamily: Typography.body, fontSize: 13, color: Colors.dark, lineHeight: 19 },
  typingRow:     { paddingHorizontal: 12, paddingBottom: 6 },
  chatBar:       { flexDirection: 'row', gap: 8, padding: Spacing.md, borderTopWidth: 2, borderColor: Colors.border, backgroundColor: Colors.white, alignItems: 'flex-end' },
  chatInput:     { flex: 1, borderWidth: 2, borderColor: 'rgba(255,96,0,0.18)', borderRadius: 50, paddingHorizontal: 14, paddingVertical: 9, fontSize: 13, fontFamily: Typography.body, color: Colors.dark, backgroundColor: Colors.offWhite, maxHeight: 100 },
  sendBtn:       { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },

  // Garage
  nearbyLabel:   { paddingHorizontal: Spacing.lg, paddingVertical: 8, fontSize: 12, color: Colors.muted, fontFamily: Typography.bodyMedium },
  bookingOverlay:{ ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
});
