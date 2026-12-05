


import { queryClient } from "@/lib/provider";
import { useSession } from "@/lib/session";
import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

function RootNavigator() {
  const accessToken = useSession((state) => state.accessToken);
  const restoreError = useSession((state) => state.restoreError);
  const restoreSession = useSession((state) => state.restoreSession);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  if (accessToken === undefined) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 16, backgroundColor: '#101714' }}>
        {restoreError ? (
          <>
            <Text accessibilityRole="alert" style={{ color: '#F5F8F4', textAlign: 'center' }}>{restoreError}</Text>
            <Pressable accessibilityRole="button" onPress={() => void restoreSession()} style={{ padding: 14 }}>
              <Text style={{ color: '#C8FF91', fontWeight: '700' }}>Try again</Text>
            </Pressable>
          </>
        ) : (
          <ActivityIndicator color="#C8FF91" accessibilityLabel="Restoring session" />
        )}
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
      <RootNavigator />
    </QueryClientProvider>
  );
}
