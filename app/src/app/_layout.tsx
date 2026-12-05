


import { queryClient } from "@/lib/provider";
import { SessionProvider, useSession } from "@/lib/session";
import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { ActivityIndicator, View } from "react-native";

function RootNavigator() {
  const { accessToken } = useSession();

  if (accessToken === undefined) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: '#101714' }}>
        <ActivityIndicator color="#C8FF91" accessibilityLabel="Restoring session" />
      </View>
    );
  }

  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Protected guard={!accessToken}>
        <Stack.Screen name="auth" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={Boolean(accessToken)}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="groups/create" />
        <Stack.Screen name="groups/join" />
        <Stack.Screen name="groups/[groupid]/index" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <RootNavigator />
      </SessionProvider>
    </QueryClientProvider>
  );
}
