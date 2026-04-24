import { Redirect } from 'expo-router'

// TODO: Check auth state and redirect accordingly
// Phase 2: Implement auth with expo-secure-store + AsyncStorage
export default function Index() {
  return <Redirect href="/(auth)/login" />
}
