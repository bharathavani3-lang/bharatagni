import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';

export default class ErrorBoundary extends React.Component {
  state = { hasError: false, error: null, errorInfo: null };

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
    this.setState({ errorInfo });
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <Text style={styles.title}>🚨 React Native Render Crash</Text>
          <Text style={styles.subtitle}>
            An unexpected error occurred during rendering. This is likely why the app was stuck.
          </Text>
          <ScrollView style={styles.scroll}>
            <Text style={styles.errorText}>
              {this.state.error && this.state.error.toString()}
            </Text>
            <Text style={styles.stackText}>
              {this.state.errorInfo && this.state.errorInfo.componentStack}
            </Text>
          </ScrollView>
          <TouchableOpacity
            style={styles.btn}
            onPress={() => this.setState({ hasError: false, error: null, errorInfo: null })}
          >
            <Text style={styles.btnText}>Retry Rendering</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1E1E1E', padding: 20, justifyContent: 'center' },
  title: { color: '#FF3B30', fontSize: 22, fontWeight: 'bold', marginBottom: 10, marginTop: 40 },
  subtitle: { color: '#E5E5EA', fontSize: 14, marginBottom: 15 },
  scroll: { flex: 1, backgroundColor: '#000000', borderRadius: 8, padding: 10, marginBottom: 20 },
  errorText: { color: '#FF453A', fontFamily: 'monospace', fontSize: 13, fontWeight: 'bold', marginBottom: 10 },
  stackText: { color: '#AEAEB2', fontFamily: 'monospace', fontSize: 11 },
  btn: { backgroundColor: '#FF9500', padding: 15, borderRadius: 10, alignItems: 'center' },
  btnText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
});
