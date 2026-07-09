import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Shadows } from '../theme';
import { supabase } from '../services/supabase';
import { useAuth } from '../hooks/useAuth';

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchHistory();
  }, []);

  async function fetchHistory() {
    if (!user?.uid) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('services')
        .select('*')
        .eq(user?.role === 'customer' ? 'customer_id' : 'partner_id', user?.uid)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setHistory(data || []);
    } catch (e) {
      console.warn('History fetch failed', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.serviceType}>{item.service_type?.toUpperCase()}</Text>
        <Text style={[styles.status, { color: item.status === 'completed' ? Colors.green : Colors.saffron }]}>
          {item.status?.toUpperCase()}
        </Text>
      </View>
      <Text style={styles.date}>{new Date(item.created_at).toLocaleDateString()} · {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
      <View style={styles.divider} />
      <View style={styles.cardFooter}>
        <Text style={styles.agent}>{user?.role === 'customer' ? `Responder: ${item.partner_name || 'N/A'}` : `Customer: ${item.customer_profile?.name || 'User'}`}</Text>
        {item.cost && <Text style={styles.cost}>₹{item.cost}</Text>}
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Operations History</Text>
        <Text style={styles.headerSub}>Tracking your BharatAgni transit logs</Text>
      </View>

      {loading && !refreshing ? (
        <View style={styles.center}>
          <ActivityIndicator color={Colors.saffron} />
        </View>
      ) : (
        <FlatList
          data={history}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchHistory(); }} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={{ fontSize: 40 }}>📜</Text>
              <Text style={styles.emptyText}>No transit history found yet.</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container:   { flex: 1, backgroundColor: '#F8F9FA' },
  header:      { padding: 20, backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: '#EEE' },
  headerTitle: { fontFamily: Typography.display, fontSize: 20, fontWeight: '900', color: Colors.dark },
  headerSub:   { fontFamily: Typography.body, fontSize: 12, color: Colors.muted, marginTop: 2 },
  list:        { padding: 16 },
  card:        { backgroundColor: Colors.white, borderRadius: 14, padding: 16, marginBottom: 12, ...Shadows.card, borderWidth: 1, borderColor: '#EEE' },
  cardHeader:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  serviceType: { fontFamily: Typography.display, fontSize: 14, fontWeight: '800', color: Colors.dark },
  status:      { fontFamily: Typography.bodyBold, fontSize: 10 },
  date:        { fontFamily: Typography.body, fontSize: 11, color: Colors.muted },
  divider:     { height: 1, backgroundColor: '#F0F0F0', marginVertical: 10 },
  cardFooter:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  agent:       { fontFamily: Typography.bodyMedium, fontSize: 12, color: Colors.dark },
  cost:        { fontFamily: Typography.display, fontSize: 14, fontWeight: '800', color: Colors.green },
  center:      { flex: 1, justifyContent: 'center', alignItems: 'center' },
  empty:       { alignItems: 'center', marginTop: 100 },
  emptyText:   { fontFamily: Typography.body, fontSize: 14, color: Colors.muted, marginTop: 12 },
});
