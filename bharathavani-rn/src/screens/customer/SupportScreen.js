// ─────────────────────────────────────────────
//  BharatAgni – Customer Support Screen (Customer)
// ─────────────────────────────────────────────

import React from 'react';
import { View, Text, StyleSheet, ScrollView, StatusBar, TouchableOpacity, Linking, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Shadows } from '../../theme';
import { AppHeader } from '../../components';

export default function SupportScreen({ navigation }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <AppHeader
        title="🎧 Customer Support"
        onBack={() => navigation.goBack()}
        gradColors={Colors.gradSaffron}
      />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* Urgent Support */}
        <View style={[styles.card, styles.urgentCard]}>
          <Text style={styles.cardHeaderTitle}>🚨 URGENT EMERGENCY SUPPORT</Text>
          <Text style={styles.urgentText}>
            For life-threatening situations, active fires, or crimes in progress, please use the main red SOS button or contact central helpline directly.
          </Text>
          <TouchableOpacity style={styles.sosButton} onPress={() => Linking.openURL('tel:112')}>
            <Text style={styles.sosButtonText}>📞 CALL NATIONAL HELPLINE (112)</Text>
          </TouchableOpacity>
        </View>

        {/* Support Channels */}
        <View style={styles.card}>
          <Text style={styles.cardHeaderTitle}>SUPPORT CHANNELS</Text>
          
          <TouchableOpacity style={styles.channelRow} onPress={() => Linking.openURL('mailto:support@bharatagni.in')}>
            <Text style={styles.channelIcon}>✉️</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.channelLabel}>Email Ticket Support</Text>
              <Text style={styles.channelSub}>support@bharatagni.in · Typical response in 2 hours</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.channelRow} onPress={() => Linking.openURL('tel:+918005550199')}>
            <Text style={styles.channelIcon}>📞</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.channelLabel}>24/7 Telephone Helpline</Text>
              <Text style={styles.channelSub}>+91 800 555 0199 · Toll-free emergency hotline</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.channelRow} onPress={() => navigation.navigate('Services')}>
            <Text style={styles.channelIcon}>🤖</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.channelLabel}>AI Chatbot (Agni AI)</Text>
              <Text style={styles.channelSub}>Resolve bookings & check routes instantly</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* FAQs */}
        <View style={styles.card}>
          <Text style={styles.cardHeaderTitle}>FREQUENTLY ASKED QUESTIONS</Text>
          
          <FAQItem question="How does the SOS dispatch work?" answer="When you tap SOS, your precise GPS location is sent to our closest responder nodes. An emergency rescue vehicle, ambulance, or patrol car will be dispatched immediately." />
          <FAQItem question="Are there fees for using emergency services?" answer="No. SOS and Emergency coordination services are entirely free for travelers. Partner garages or hotels charge their standard rates, which you can pay inside the app." />
          <FAQItem question="How do I verify a responder?" answer="Every responder has a verified ID badge. You can view their credentials under 'Track Dispatch' inside your active booking screen." />
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

function FAQItem({ question, answer }) {
  const [expanded, setExpanded] = React.useState(false);
  return (
    <TouchableOpacity style={styles.faqItem} onPress={() => setExpanded(!expanded)} activeOpacity={0.7}>
      <View style={styles.faqHeader}>
        <Text style={styles.faqQuestion}>{question}</Text>
        <Text style={styles.faqArrow}>{expanded ? '▲' : '▼'}</Text>
      </View>
      {expanded && <Text style={styles.faqAnswer}>{answer}</Text>}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.yellow },
  scroll: { flex: 1 },
  scrollContent: { padding: 16 },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#000000',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    ...Shadows.card,
  },
  urgentCard: {
    backgroundColor: '#FFFBE0',
  },
  cardHeaderTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 11.5,
    color: '#000000',
    fontWeight: '900',
    letterSpacing: 0.5,
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  urgentText: {
    fontFamily: Typography.body,
    fontSize: 13,
    color: Colors.red,
    lineHeight: 18.5,
    marginBottom: 14,
  },
  sosButton: {
    backgroundColor: Colors.red,
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    ...Shadows.card,
  },
  sosButtonText: {
    fontFamily: Typography.displayBold,
    fontSize: 11.5,
    color: '#FFFFFF',
    fontWeight: '900',
  },
  channelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1.5,
    borderBottomColor: '#F0F0F0',
  },
  channelIcon: {
    fontSize: 22,
    marginRight: 14,
  },
  channelLabel: {
    fontFamily: Typography.bodyBold,
    fontSize: 13,
    color: '#000000',
  },
  channelSub: {
    fontFamily: Typography.body,
    fontSize: 11,
    color: Colors.muted,
    marginTop: 2,
  },
  faqItem: {
    paddingVertical: 12,
    borderBottomWidth: 1.5,
    borderBottomColor: '#F0F0F0',
  },
  faqHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  faqQuestion: {
    fontFamily: Typography.bodyBold,
    fontSize: 12.5,
    color: '#000000',
    flex: 1,
    paddingRight: 10,
  },
  faqArrow: {
    fontSize: 10,
    color: Colors.muted,
  },
  faqAnswer: {
    fontFamily: Typography.body,
    fontSize: 12,
    color: '#333333',
    marginTop: 8,
    lineHeight: 17,
  },
});
