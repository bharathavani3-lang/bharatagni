// ─────────────────────────────────────────────
//  BharatAgni – Accident Insurance Screen (Customer)
// ─────────────────────────────────────────────

import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Shadows } from '../../theme';
import { AppHeader } from '../../components';
import { useAuth } from '../../hooks/useAuth';

export default function AccidentInsuranceScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  
  const [policyActive, setPolicyActive] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);

  const plans = [
    {
      id: 'shield',
      name: 'Bharat Highway Shield',
      premium: '₹499 / Year',
      cover: '₹5,00,000 Accidental Cover',
      details: 'Covers highway accidental injuries, ambulance transport fees, and emergency hospital room costs up to ₹5L.'
    },
    {
      id: 'suraksha',
      name: 'Agni Premium Suraksha',
      premium: '₹999 / Year',
      cover: '₹10,00,000 Complete Cover',
      details: 'Includes ₹10L accidental life cover, permanent disability coverage, trauma ambulance, towing fees, and fast-track claim settlement.'
    }
  ];

  const handlePurchasePlan = (plan) => {
    setSelectedPlan(plan);
    Alert.alert(
      'Purchase Policy',
      `Confirm purchase of ${plan.name} for ${plan.premium}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Pay & Activate', 
          onPress: () => {
            setPolicyActive(true);
            Alert.alert('Policy Active', `Your policy is now active! Policy ID: BA-INS-${Math.floor(Math.random() * 90000 + 10000)}.`);
          }
        }
      ]
    );
  };

  const handleClaimAssistance = () => {
    Alert.alert(
      'Emergency Claim Support',
      'Connecting you to our 24/7 dedicated insurance claim assistant desk. Toll-free claims: 1800 120 9874.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Call Helpline', onPress: () => Alert.alert('Dialing Claims desk...') }
      ]
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <AppHeader
        title="🛡️ Accident Insurance"
        onBack={() => navigation.goBack()}
        gradColors={Colors.gradSaffron}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* Active Policy Status Card */}
        {policyActive ? (
          <View style={[styles.card, styles.activePolicyBg]}>
            <Text style={styles.activePolicyTitle}>🟢 ACTIVE POLICY</Text>
            <View style={styles.divider} />
            <Text style={styles.policyLabel}>Plan: <Text style={styles.policyVal}>{selectedPlan?.name}</Text></Text>
            <Text style={styles.policyLabel}>Insured: <Text style={styles.policyVal}>{user?.name || 'Prathapaneni Roopchandu Chowdary'}</Text></Text>
            <Text style={styles.policyLabel}>Policy ID: <Text style={styles.policyVal}>BA-INS-89745</Text></Text>
            <Text style={styles.policyLabel}>Coverage: <Text style={styles.policyVal}>{selectedPlan?.cover}</Text></Text>
            <Text style={styles.policyLabel}>Expiry: <Text style={styles.policyVal}>10 July 2027</Text></Text>
            <Text style={styles.infoText}>* Presentation of this digital card at network hospitals enables cashless emergency treatment.</Text>
          </View>
        ) : (
          <View style={[styles.card, styles.inactivePolicyBg]}>
            <Text style={styles.inactivePolicyTitle}>⚠️ NO ACTIVE INSURANCE POLICY</Text>
            <Text style={styles.inactivePolicyText}>Protect yourself and your family on the road. Select a specialized highway accident cover plan below to get started.</Text>
          </View>
        )}

        {/* Claim Assistance Actions */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>CLAIM ASSISTANCE</Text>
          <Text style={styles.descText}>File instant digital claims or get emergency cash support in network trauma hospitals.</Text>
          <TouchableOpacity style={styles.btnAccent} onPress={handleClaimAssistance}>
            <Text style={styles.btnAccentText}>📞 EMERGENCY CLAIM HELPLINE</Text>
          </TouchableOpacity>
        </View>

        {/* Available Plans */}
        <Text style={styles.sectionHeading}>AVAILABLE HIGHWAY PLANS</Text>
        
        {plans.map(plan => (
          <View key={plan.id} style={styles.planCard}>
            <View style={styles.planHeader}>
              <Text style={styles.planName}>{plan.name}</Text>
              <Text style={styles.planPremium}>{plan.premium}</Text>
            </View>
            <Text style={styles.planCover}>{plan.cover}</Text>
            <Text style={styles.planDetails}>{plan.details}</Text>
            
            <TouchableOpacity 
              style={styles.purchaseBtn} 
              onPress={() => handlePurchasePlan(plan)}
              disabled={policyActive && selectedPlan?.id === plan.id}
            >
              <Text style={styles.purchaseBtnText}>
                {policyActive && selectedPlan?.id === plan.id ? 'CURRENT POLICY' : 'ACTIVATE PLAN NOW'}
              </Text>
            </TouchableOpacity>
          </View>
        ))}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.yellow },
  scrollContent: { padding: 16 },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#000',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    ...Shadows.card,
  },
  activePolicyBg: {
    backgroundColor: '#E6FFFA',
    borderColor: '#00A550',
    borderWidth: 2.5,
  },
  activePolicyTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 14,
    color: '#00A550',
    fontWeight: '900',
  },
  inactivePolicyBg: {
    backgroundColor: '#FFF5F5',
    borderColor: '#E53E3E',
    borderWidth: 2.5,
  },
  inactivePolicyTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 13,
    color: '#E53E3E',
    fontWeight: '900',
    marginBottom: 6,
  },
  inactivePolicyText: {
    fontFamily: Typography.body,
    fontSize: 12,
    color: '#333',
    lineHeight: 18,
  },
  policyLabel: {
    fontFamily: Typography.body,
    fontSize: 13,
    color: '#444',
    marginBottom: 4,
  },
  policyVal: {
    fontFamily: Typography.bodyBold,
    fontSize: 13,
    color: '#000',
    fontWeight: '800',
  },
  infoText: {
    fontSize: 11,
    fontStyle: 'italic',
    color: '#666',
    marginTop: 8,
  },
  divider: {
    height: 1.5,
    backgroundColor: '#00A550',
    marginVertical: 10,
  },
  sectionTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 12,
    color: '#000',
    fontWeight: '900',
    marginBottom: 6,
  },
  descText: {
    fontFamily: Typography.body,
    fontSize: 12.5,
    color: '#444',
    lineHeight: 18,
    marginBottom: 12,
  },
  btnAccent: {
    backgroundColor: '#000',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  btnAccentText: {
    fontFamily: Typography.displayBold,
    fontSize: 12,
    color: '#FFF',
    fontWeight: '900',
  },
  sectionHeading: {
    fontFamily: Typography.displayBold,
    fontSize: 13.5,
    color: '#000',
    fontWeight: '900',
    marginTop: 8,
    marginBottom: 12,
  },
  planCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#000',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    ...Shadows.card,
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  planName: {
    fontFamily: Typography.bodyBold,
    fontSize: 14.5,
    color: '#000',
    fontWeight: '900',
  },
  planPremium: {
    fontFamily: Typography.displayBold,
    fontSize: 13,
    color: '#B31B1B',
    fontWeight: '800',
  },
  planCover: {
    fontFamily: Typography.bodyBold,
    fontSize: 13,
    color: '#00A550',
    fontWeight: '900',
    marginBottom: 8,
  },
  planDetails: {
    fontFamily: Typography.body,
    fontSize: 12,
    color: '#444',
    lineHeight: 17,
    marginBottom: 12,
  },
  purchaseBtn: {
    borderWidth: 2,
    borderColor: '#000',
    backgroundColor: 'var(--color-cream-dark)',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  purchaseBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 12,
    color: '#000',
    fontWeight: '900',
  },
});
