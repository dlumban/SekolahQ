import { View, Text, StyleSheet } from 'react-native'

// Phase 2: Full OTP login flow mirroring web login
export default function LoginScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>SekolahQ</Text>
      <Text style={styles.subtitle}>Mobile — Coming Soon (Phase 2)</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0f4ff',
    padding: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#1A73E8',
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
  },
})
