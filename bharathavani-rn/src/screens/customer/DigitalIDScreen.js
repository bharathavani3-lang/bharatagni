// ─────────────────────────────────────────────
//  BharatAgni – Digital ID Cards Screen (Customer/Partner)
// ─────────────────────────────────────────────

import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Shadows } from '../../theme';
import { AppHeader } from '../../components';
import { useAuth } from '../../hooks/useAuth';

export default function DigitalIDScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  
  const [activeTab, setActiveTab] = useState('customer'); // 'customer' or 'partner'

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <AppHeader
        title="🪪 Digital ID Cards"
        onBack={() => navigation.goBack()}
        gradColors={Colors.gradSaffron}
      />

      {/* Tab Switcher */}
      <View style={styles.tabContainer}>
        <TouchableOpacity 
          style={[styles.tabButton, activeTab === 'customer' && styles.activeTabButton]}
          onPress={() => setActiveTab('customer')}
        >
          <Text style={[styles.tabText, activeTab === 'customer' && styles.activeTabText]}>Citizen ID</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tabButton, activeTab === 'partner' && styles.activeTabButton]}
          onPress={() => setActiveTab('partner')}
        >
          <Text style={[styles.tabText, activeTab === 'partner' && styles.activeTabText]}>Partner ID</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {activeTab === 'customer' ? (
          /* Customer ID Card */
          <View style={[styles.idCard, styles.customerCardBg]}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardLogo}>✳ BHARATAGNI</Text>
              <View style={styles.statusBadge}>
                <Text style={styles.statusText}>{String(user?.verificationStatus || 'Pending').toUpperCase()}</Text>
              </View>
            </View>

            <View style={styles.cardBody}>
              <View style={styles.avatarContainer}>
                <View style={styles.avatarBorder}>
                  <Text style={{ fontSize: 36 }}>👤</Text>
                </View>
              </View>

              <View style={styles.detailsContainer}>
                <Text style={styles.cardName}>{user?.name || 'BharatAgni User'}</Text>
                <Text style={styles.cardMeta}>ID: {user?.uid ? String(user.uid).slice(0, 12).toUpperCase() : '—'}</Text>
                <Text style={styles.cardMeta}>Email: {user?.email || '—'}</Text>
                <Text style={styles.cardMeta}>Phone: {user?.phone || 'Not Provided'}</Text>
              </View>
            </View>

            <View style={styles.cardDivider} />

            <View style={styles.cardFooter}>
              <View style={styles.contactsBox}>
                <Text style={styles.footerLabel}>VERIFICATION STATUS</Text>
                <Text style={styles.footerValue}>• Status: {user?.verificationStatus || 'Pending'}</Text>
                <Text style={styles.footerValue}>• Role: {String(user?.role || 'customer').toUpperCase()}</Text>
              </View>

              {/* Neomorphic QR code stub */}
              <View style={styles.qrContainer}>
                <View style={styles.qrOutline}>
                  {/* Grid layout to simulate QR code pattern */}
                  <View style={styles.qrRow}>
                    <View style={[styles.qrPixel, { backgroundColor: '#000' }]} />
                    <View style={[styles.qrPixel, { backgroundColor: '#000' }]} />
                    <View style={styles.qrPixel} />
                    <View style={[styles.qrPixel, { backgroundColor: '#000' }]} />
                  </View>
                  <View style={styles.qrRow}>
                    <View style={styles.qrPixel} />
                    <View style={[styles.qrPixel, { backgroundColor: '#000' }]} />
                    <View style={[styles.qrPixel, { backgroundColor: '#000' }]} />
                    <View style={styles.qrPixel} />
                  </View>
                  <View style={styles.qrRow}>
                    <View style={[styles.qrPixel, { backgroundColor: '#000' }]} />
                    <View style={styles.qrPixel} />
                    <View style={styles.qrPixel} />
                    <View style={[styles.qrPixel, { backgroundColor: '#000' }]} />
                  </View>
                </View>
                <Text style={styles.qrText}>SCAN TO VERIFY</Text>
              </View>
            </View>
          </View>
        ) : (
          /* Partner ID Card */
          <View style={[styles.idCard, styles.partnerCardBg]}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardLogo}>✳ BHARATAGNI PARTNER</Text>
              <View style={[styles.statusBadge, { backgroundColor: '#00A550' }]}>
                <Text style={styles.statusText}>VERIFIED NODE</Text>
              </View>
            </View>

            <View style={styles.cardBody}>
              <View style={styles.avatarContainer}>
                <View style={[styles.avatarBorder, { borderColor: '#00A550' }]}>
                  <Text style={{ fontSize: 36 }}>🚑</Text>
                </View>
              </View>

              <View style={styles.detailsContainer}>
                <Text style={styles.cardName}>{user?.businessName || user?.name || 'Not Registered as Partner'}</Text>
                <Text style={styles.cardMeta}>ID: {user?.uid ? String(user.uid).slice(0, 12).toUpperCase() : '—'}</Text>
                <Text style={styles.cardMeta}>Partner Type: {user?.partnerType ? String(user.partnerType).toUpperCase() : 'Not Assigned'}</Text>
                <Text style={styles.cardMeta}>Status: {user?.isRegistered ? 'Registered Partner' : 'Incomplete'}</Text>
              </View>
            </View>

            <View style={styles.cardDivider} />

            <View style={styles.cardFooter}>
              <View style={styles.contactsBox}>
                <Text style={styles.footerLabel}>PARTNER DETAILS</Text>
                <Text style={styles.footerValue}>• Phone: {user?.phone || 'Not Provided'}</Text>
                <Text style={styles.footerValue}>• Address: {user?.fullAddress || 'Not Provided'}</Text>
              </View>

              <View style={styles.qrContainer}>
                <View style={styles.qrOutline}>
                  <View style={styles.qrRow}>
                    <View style={[styles.qrPixel, { backgroundColor: '#000' }]} />
                    <View style={styles.qrPixel} />
                    <View style={[styles.qrPixel, { backgroundColor: '#000' }]} />
                    <View style={[styles.qrPixel, { backgroundColor: '#000' }]} />
                  </View>
                  <View style={styles.qrRow}>
                    <View style={[styles.qrPixel, { backgroundColor: '#000' }]} />
                    <View style={[styles.qrPixel, { backgroundColor: '#000' }]} />
                    <View style={styles.qrPixel} />
                    <View style={styles.qrPixel} />
                  </View>
                  <View style={styles.qrRow}>
                    <View style={styles.qrPixel} />
                    <View style={[styles.qrPixel, { backgroundColor: '#000' }]} />
                    <View style={[styles.qrPixel, { backgroundColor: '#000' }]} />
                    <View style={[styles.qrPixel, { backgroundColor: '#000' }]} />
                  </View>
                </View>
                <Text style={styles.qrText}>SCAN TO VALIDATE</Text>
              </View>
            </View>
          </View>
        )}

        <Text style={styles.disclaimer}>
          Digital ID Cards represent certified identity parameters inside the BharatAgni highway ecosystem. Keep your QR codes confidential unless presenting them to official responders.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.yellow },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 16,
    borderWidth: 2,
    borderColor: '#000',
    borderRadius: 8,
    backgroundColor: '#FFF',
    overflow: 'hidden',
    ...Shadows.card,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#FFF',
  },
  activeTabButton: {
    backgroundColor: '#000',
  },
  tabText: {
    fontFamily: Typography.displayBold,
    fontSize: 12.5,
    color: '#000',
    fontWeight: 'bold',
  },
  activeTabText: {
    color: '#FFF',
  },
  scrollContent: { padding: 16, alignItems: 'center' },
  idCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#000',
    borderRadius: 16,
    padding: 16,
    marginTop: 16,
    ...Shadows.card,
  },
  customerCardBg: {
    backgroundColor: '#FFFBE0',
  },
  partnerCardBg: {
    backgroundColor: '#FAF9F6',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardLogo: {
    fontFamily: Typography.displayBold,
    fontSize: 13.5,
    fontWeight: '950',
    color: '#000',
    letterSpacing: 0.5,
  },
  statusBadge: {
    backgroundColor: '#B31B1B',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#000',
  },
  statusText: {
    fontFamily: Typography.displayBold,
    fontSize: 9,
    color: '#FFF',
    fontWeight: '900',
  },
  cardBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 16,
  },
  avatarContainer: {
    width: 64,
    height: 64,
    borderRadius: 12,
    overflow: 'hidden',
  },
  avatarBorder: {
    width: '100%',
    height: '100%',
    borderWidth: 2,
    borderColor: '#000',
    borderRadius: 12,
    backgroundColor: '#FFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsContainer: {
    flex: 1,
  },
  cardName: {
    fontFamily: Typography.bodyBold,
    fontSize: 16,
    fontWeight: '900',
    color: '#000',
    marginBottom: 4,
  },
  cardMeta: {
    fontFamily: Typography.body,
    fontSize: 12,
    color: '#333',
    marginBottom: 2,
  },
  cardDivider: {
    height: 2,
    backgroundColor: '#000',
    marginVertical: 12,
    borderStyle: 'dashed',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  contactsBox: {
    flex: 1,
    paddingRight: 10,
  },
  footerLabel: {
    fontFamily: Typography.displayBold,
    fontSize: 10,
    color: '#555',
    fontWeight: '800',
    marginBottom: 4,
  },
  footerValue: {
    fontFamily: Typography.body,
    fontSize: 11,
    color: '#000',
    marginBottom: 2,
  },
  qrContainer: {
    alignItems: 'center',
    gap: 4,
  },
  qrOutline: {
    width: 60,
    height: 60,
    borderWidth: 1.5,
    borderColor: '#000',
    backgroundColor: '#FFF',
    padding: 4,
    justifyContent: 'space-between',
  },
  qrRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    height: 14,
  },
  qrPixel: {
    width: 10,
    height: 10,
    backgroundColor: 'transparent',
  },
  qrText: {
    fontFamily: Typography.displayBold,
    fontSize: 8,
    color: '#000',
    fontWeight: '900',
  },
  disclaimer: {
    fontSize: 11.5,
    fontStyle: 'italic',
    textAlign: 'center',
    color: '#555',
    marginVertical: 24,
    lineHeight: 16,
    paddingHorizontal: 8,
  },
});
