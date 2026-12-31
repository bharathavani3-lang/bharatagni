// ─────────────────────────────────────────────
//  BharatAgni – Earnings Screen (Real Supabase Payments Only)
// ─────────────────────────────────────────────

import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { Colors, Typography, Spacing, Shadows, Radius } from '../../theme';
import { AppHeader } from '../../components';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../services/supabase';

export default function EarningsScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const [stats, setStats] = useState({ total: 0, today: 0, week: 0 });
  const [payouts, setPayouts] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadEarnings = async () => {
    setLoading(true);
    try {
      if (!user?.uid) {
        setPayouts([]);
        setStats({ total: 0, today: 0, week: 0 });
        return;
      }
      const { data, error } = await supabase
        .from('payments')
        .select('*')
        .eq('partner_id', user.uid)
        .order('paid_at', { ascending: false });

      if (error) throw error;

      const rows = data || [];
      setPayouts(rows);

      const now = new Date();
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      let total = 0;
      let today = 0;
      let week = 0;
      for (const item of rows) {
        const amt = Number(item.amount || 0);
        const dt = item.paid_at ? new Date(item.paid_at) : null;
        total += amt;
        if (dt && dt >= startOfDay) today += amt;
        if (dt && dt >= weekAgo) week += amt;
      }
      setStats({ total, today, week });
    } catch (e) {
      console.warn('[Earnings] Load failed:', e);
      setPayouts([]);
      setStats({ total: 0, today: 0, week: 0 });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEarnings();
  }, [user?.uid]);

  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: Colors.offWhite }}>
      <AppHeader
        title="Partner Earnings"
        onBack={() => navigation.goBack()}
        gradColors={Colors.gradGreen}
      />

      <View style={styles.statsCard}>
        <LinearGradient colors={Colors.gradGreen} style={styles.gradStats}>
          <Text style={styles.statsLabel}>TOTAL EARNINGS (NET)</Text>
          <Text style={styles.statsVal}>₹{stats.total.toLocaleString('en-IN')}</Text>

          <View style={styles.row}>
            <View>
              <Text style={styles.subLabel}>TODAY</Text>
              <Text style={styles.subVal}>₹{stats.today.toLocaleString('en-IN')}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.subLabel}>LAST 7 DAYS</Text>
              <Text style={styles.subVal}>₹{stats.week.toLocaleString('en-IN')}</Text>
            </View>
          </View>
        </LinearGradient>
      </View>

      <Text style={styles.historyLabel}>Recent Job Payments</Text>

      <FlatList
        data={payouts}
        keyExtractor={(item) => String(item.id)}
        refreshing={loading}
        onRefresh={loadEarnings}
        renderItem={({ item }) => (
          <View style={styles.payoutCard}>
            <View>
              <Text style={styles.payoutTitle}>{item.method?.toUpperCase() || 'ONLINE PAYMENT'}</Text>
              <Text style={styles.payoutDate}>
                {item.paid_at ? new Date(item.paid_at).toLocaleDateString('en-IN') : ''}
              </Text>
            </View>
            <Text style={styles.payoutAmount}>+ ₹{Number(item.amount || 0).toLocaleString('en-IN')}</Text>
          </View>
        )}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator size="large" color={Colors.green} style={{ marginTop: 24 }} />
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No payments yet</Text>
              <Text style={styles.emptySub}>
                Completed bookings and payouts will appear here automatically.
              </Text>
            </View>
          )
        }
        contentContainerStyle={{ paddingHorizontal: Spacing.md, paddingBottom: 30, flexGrow: 1 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  statsCard: { margin: Spacing.md, borderRadius: 16, overflow: 'hidden', ...Shadows.green },
  gradStats: { padding: Spacing.lg, gap: 14 },
  statsLabel: { fontFamily: Typography.bodyMedium, fontSize: 10, color: 'rgba(255,255,255,0.78)' },
  statsVal: { fontFamily: Typography.displayBold, fontSize: 32, fontWeight: '900', color: Colors.white },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: Spacing.xs },
  subLabel: { fontFamily: Typography.bodyMedium, fontSize: 9, color: 'rgba(255,255,255,0.68)' },
  subVal: { fontFamily: Typography.displayBold, fontSize: 16, fontWeight: '800', color: Colors.white, marginTop: 2 },
  historyLabel: { paddingHorizontal: Spacing.md, paddingVertical: 10, fontSize: 12, color: Colors.muted, fontFamily: Typography.bodyMedium },
  payoutCard: { backgroundColor: Colors.white, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Spacing.md, borderRadius: 12, marginBottom: 8, ...Shadows.card },
  payoutTitle: { fontFamily: Typography.bodyBold, fontSize: 13, color: Colors.dark },
  payoutDate: { fontFamily: Typography.body, fontSize: 10.5, color: Colors.muted, marginTop: 2 },
  payoutAmount: { fontFamily: Typography.displayBold, fontSize: 14, color: Colors.green, fontWeight: '800' },
  emptyCard: { marginTop: 12, backgroundColor: '#FFFBE0', borderWidth: 1.5, borderColor: '#000', borderRadius: Radius.lg, padding: Spacing.xl, alignItems: 'center', ...Shadows.card },
  emptyTitle: { fontFamily: Typography.displayBold, fontSize: 14, fontWeight: '900', color: '#000' },
  emptySub: { fontFamily: Typography.body, fontSize: 12, color: '#555', textAlign: 'center', marginTop: 6 },
});
