import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { Colors, Typography, Shadows } from '../theme';
import { supabase } from '../services/supabase';
import { useAuth } from '../hooks/useAuth';

export default function EarningsScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [stats, setStats] = useState({ today: 0, week: 0, total: 0, count: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchEarnings();
  }, []);

  async function fetchEarnings() {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('services')
        .select('cost, created_at')
        .eq('partner_id', user.uid)
        .eq('status', 'completed');

      if (error) throw error;

      const now = new Date();
      const todayStart = new Date(now.setHours(0,0,0,0));
      const weekStart = new Date(now.setDate(now.getDate() - 7));

      let today = 0, week = 0, total = 0;
      data?.forEach(job => {
        const cost = job.cost || 0;
        const date = new Date(job.created_at);
        total += cost;
        if (date >= todayStart) today += cost;
        if (date >= weekStart) week += cost;
      });

      setStats({ today, week, total, count: data?.length || 0 });
    } catch (e) {
      console.warn('Earnings fetch failed', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Financial Engine</Text>
        <Text style={styles.headerSub}>Revenue tracking for BharatAgni Partners</Text>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchEarnings(); }} />}
      >
        <LinearGradient colors={['#1A237E', '#3F51B5']} style={styles.mainCard}>
          <Text style={styles.cardLabel}>TOTAL SETTLED REVENUE</Text>
          <Text style={styles.cardAmount}>₹{stats.total.toLocaleString('en-IN')}</Text>
          <View style={styles.cardFooter}>
            <Text style={styles.cardMeta}>Ops Completed: {stats.count}</Text>
            <Text style={styles.cardMeta}>Status: Verified</Text>
          </View>
        </LinearGradient>

        <View style={styles.grid}>
          <View style={styles.gridItem}>
            <Text style={styles.gridLabel}>TODAY</Text>
            <Text style={styles.gridValue}>₹{stats.today}</Text>
          </View>
          <View style={styles.gridItem}>
            <Text style={styles.gridLabel}>THIS WEEK</Text>
            <Text style={styles.gridValue}>₹{stats.week}</Text>
          </View>
        </View>

        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>Payout Schedule</Text>
          <Text style={styles.infoText}>Your earnings are settled every Monday at 02:00 AM. Ensure your KYC status is 'Verified' to receive payouts.</Text>
        </View>

        {loading && <ActivityIndicator color={Colors.saffron} style={{ marginTop: 20 }} />}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container:   { flex: 1, backgroundColor: '#F8F9FA' },
  header:      { padding: 20, backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: '#EEE' },
  headerTitle: { fontFamily: Typography.display, fontSize: 20, fontWeight: '900', color: Colors.dark },
  headerSub:   { fontFamily: Typography.body, fontSize: 12, color: Colors.muted, marginTop: 2 },
  scroll:      { padding: 16 },
  mainCard:    { borderRadius: 20, padding: 24, marginBottom: 20, ...Shadows.card },
  cardLabel:   { fontFamily: Typography.bodyBold, fontSize: 10, color: 'rgba(255,255,255,0.7)', letterSpacing: 1 },
  cardAmount:  { fontFamily: Typography.display, fontSize: 36, fontWeight: '900', color: Colors.white, marginVertical: 10 },
  cardFooter:  { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)', paddingTop: 12 },
  cardMeta:    { fontFamily: Typography.body, fontSize: 12, color: 'rgba(255,255,255,0.9)' },
  grid:        { flexDirection: 'row', gap: 12, marginBottom: 20 },
  gridItem:    { flex: 1, backgroundColor: Colors.white, borderRadius: 16, padding: 16, ...Shadows.card, borderWidth: 1, borderColor: '#EEE' },
  gridLabel:   { fontFamily: Typography.bodyBold, fontSize: 10, color: Colors.muted, letterSpacing: 1 },
  gridValue:   { fontFamily: Typography.display, fontSize: 18, fontWeight: '800', color: Colors.dark, marginTop: 4 },
  infoBox:     { backgroundColor: '#E8EAF6', borderRadius: 16, padding: 16, borderLeftWidth: 4, borderLeftColor: '#3F51B5' },
  infoTitle:   { fontFamily: Typography.bodyBold, fontSize: 14, color: '#1A237E' },
  infoText:    { fontFamily: Typography.body, fontSize: 12, color: '#3F51B5', marginTop: 4, lineHeight: 18 },
});
