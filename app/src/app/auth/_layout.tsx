import { Stack } from 'expo-router';

export const unstable_settings = { initialRouteName: 'index' };

export default function AuthLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ title: 'Log in', headerStyle: { backgroundColor: '#101714' }, headerTintColor: '#F5F8F4', headerShadowVisible: false }} />
      <Stack.Screen name="signup" options={{ title: 'Sign up', headerStyle: { backgroundColor: '#101714' }, headerTintColor: '#F5F8F4', headerShadowVisible: false }} />
    </Stack>
  );
}
