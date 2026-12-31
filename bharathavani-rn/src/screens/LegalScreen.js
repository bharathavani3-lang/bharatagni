// ─────────────────────────────────────────────
//  BharatAgni – In-App Legal Screen (Works Offline)
//  Privacy Policy · Terms & Conditions · Account Deletion
// ─────────────────────────────────────────────

import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking, StatusBar
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Typography, Shadows, Radius } from '../theme';
import { AppHeader } from '../components';

const DOCS = {
  privacy: {
    title: 'Privacy Policy',
    url: 'https://bharathavani3-lang.github.io/bharatagni/privacy.html',
    updated: 'Last Updated: December 23, 2026',
    sections: [
      {
        heading: 'Overview',
        body: 'BharatAgni (package: in.bharathavani.app) collects only the information needed to provide highway roadside assistance, emergency routing, partner discovery, and secure payments. We comply with Google Play User Data Policies and India’s Digital Personal Data Protection Act, 2023 (DPDP Act). We never sell your personal data or run third-party ad SDKs.',
      },
      {
        heading: 'Data We Collect & Permissions',
        body: '• Account Info: Name, email, phone number, and selected role (Customer or Partner).\n• Location (ACCESS_FINE_LOCATION / ACCESS_COARSE_LOCATION): Used to verify state availability (currently excluding Andhra Pradesh), find nearby registered providers, and attach live GPS coordinates to bookings/SOS alerts.\n• Camera & Photos (CAMERA / System Photo Picker): Used only for partner business location photos and KYC verification. No broad READ_MEDIA_IMAGES permission is requested on Android 13+.\n• Optional Microphone (RECORD_AUDIO / FOREGROUND_SERVICE_MICROPHONE): Used solely when you manually enable Voice Trigger SOS in Profile settings.\n• Notifications (POST_NOTIFICATIONS): Dispatch, booking, and safety alerts.\n• Payments: Order ID, payment ID, amount, and status via Razorpay. We never store card numbers, CVV, or UPI PINs.\n• Offline Cache: Saved locally on your device so the app keeps working in poor/no network.',
      },
      {
        heading: 'Third-Party Processors',
        body: 'We use Supabase (auth & database), Razorpay (payments), OpenStreetMap Nominatim (reverse geocoding), and Google Firebase Cloud Messaging (notifications). All network transfers are encrypted using HTTPS/TLS.',
      },
      {
        heading: 'Retention, Deletion & Rights',
        body: 'You can delete your account anytime inside Profile → Delete Account or at bharathavani3-lang.github.io/bharatagni/delete-account.html. Complete erasure requests are processed within 7 business days. Financial transaction records may be retained strictly as required by Indian tax laws. Users must be 18+.',
      },
      {
        heading: 'Grievance Officer & Contact',
        body: 'Prathapaneni Roopchandu Chowdary\nEmail: bharathavani3@gmail.com · Support: bharathavani3@gmail.com',
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    url: 'https://bharathavani3-lang.github.io/bharatagni/terms.html',
    updated: 'Last Updated: December 23, 2026',
    sections: [
      {
        heading: 'Emergency Disclaimer',
        body: 'BharatAgni is a technology platform connecting travelers with independent registered providers. It is NOT a government police, ambulance, or hospital service. For immediate life-threatening emergencies, always dial 112 or 108 directly.',
      },
      {
        heading: 'Eligibility & Accounts',
        body: 'You must be 18 years or older to create an account. You agree to provide accurate registration details and keep your credentials secure.',
      },
      {
        heading: 'Geographic Availability',
        body: 'BharatAgni services are currently NOT available in Andhra Pradesh. Access to bookings and partner tools is restricted when located in Andhra Pradesh.',
      },
      {
        heading: 'Offline Mode & Accuracy',
        body: 'Offline caching supports low-network highway corridors, but live dispatch, real-time tracking, and online payments require internet connectivity. SMS SOS drafts depend on cellular signal.',
      },
      {
        heading: 'Payments, Fees & Refunds',
        body: 'Payments are processed via Razorpay. BharatAgni applies a 12% platform fee on partner payouts unless agreed otherwise. Undelivered/cancelled payment refund requests may be sent to bharathavani3@gmail.com with your payment ID within 7 days.',
      },
      {
        heading: 'Partner Obligations & Prohibited Use',
        body: 'Service Partners must hold valid licenses and list truthful rates/photos. False SOS alerts, bypassing regional blocks, fraud, or unlawful activity may result in immediate account termination.',
      },
      {
        heading: 'Liability & Governing Law',
        body: 'Services are provided by independent third-party providers. To the extent permitted by law, BharatAgni is not liable for indirect damages, partner omissions, or network outages. Governed by the laws of India.',
      },
    ],
  },
  deletion: {
    title: 'Account & Data Deletion',
    url: 'https://bharathavani3-lang.github.io/bharatagni/delete-account.html',
    updated: 'App Package: in.bharathavani.app',
    sections: [
      {
        heading: 'In-App Deletion',
        body: 'Go to Profile (or Partner Profile) → Delete Account and confirm. Your profile row, partner location data, and locally cached offline data are removed immediately and you are signed out.',
      },
      {
        heading: 'What Is Deleted vs. Retained',
        body: 'Deleted: Profile (name, email, phone), partner listing & uploaded photos, partner_locations records, auth credentials, and offline device cache.\nRetained only if legally required: Verified payment ledger entries required by Indian tax/accounting law.',
      },
      {
        heading: 'Email Deletion Request',
        body: 'To confirm full authentication-record erasure or if you uninstalled the app, email bharathavani3@gmail.com from your registered email. Requests are completed within 7 business days.',
      },
    ],
  },
};

export default function LegalScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const initialDoc = route?.params?.doc && DOCS[route.params.doc] ? route.params.doc : 'privacy';
  const [activeDoc, setActiveDoc] = useState(initialDoc);
  const doc = DOCS[activeDoc];

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <AppHeader title={doc.title} onBack={() => navigation.goBack()} />

      <View style={styles.tabs}>
        {[
          { key: 'privacy', label: 'Privacy' },
          { key: 'terms', label: 'Terms' },
          { key: 'deletion', label: 'Data Deletion' },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeDoc === tab.key && styles.tabActive]}
            onPress={() => setActiveDoc(tab.key)}
          >
            <Text style={[styles.tabText, activeDoc === tab.key && styles.tabTextActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <Text style={styles.docTitle}>{doc.title}</Text>
          <Text style={styles.meta}>{doc.updated}</Text>

          {doc.sections.map((sec, idx) => (
            <View key={idx} style={styles.section}>
              <Text style={styles.heading}>{sec.heading}</Text>
              <Text style={styles.body}>{sec.body}</Text>
            </View>
          ))}

          <TouchableOpacity
            style={styles.webBtn}
            onPress={() => Linking.openURL(doc.url).catch(() => {})}
          >
            <Text style={styles.webBtnText}>OPEN WEB VERSION</Text>
          </TouchableOpacity>
        </View>
        <View style={{ height: 32 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFC700' },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 8,
  },
  tab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: '#000000',
    backgroundColor: '#FFFBE0',
    alignItems: 'center',
  },
  tabActive: { backgroundColor: '#000000' },
  tabText: { fontFamily: Typography.bodyBold, fontSize: 12, fontWeight: '800', color: '#000000' },
  tabTextActive: { color: '#FFC700' },
  content: { padding: 16 },
  card: {
    backgroundColor: '#FFFBE0',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 14,
    padding: 18,
    ...Shadows.card,
  },
  docTitle: { fontFamily: Typography.displayBold, fontSize: 21, fontWeight: '900', color: '#000000' },
  meta: { fontFamily: Typography.body, fontSize: 12, color: '#555', marginTop: 4, marginBottom: 14 },
  section: { marginBottom: 14 },
  heading: { fontFamily: Typography.bodyBold, fontSize: 14, fontWeight: '800', color: '#000000', marginBottom: 4 },
  body: { fontFamily: Typography.body, fontSize: 13, color: '#222222', lineHeight: 19.5 },
  webBtn: {
    marginTop: 8,
    backgroundColor: '#000000',
    paddingVertical: 12,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  webBtnText: { color: '#FFC700', fontWeight: '900', fontSize: 12, letterSpacing: 0.6 },
});
