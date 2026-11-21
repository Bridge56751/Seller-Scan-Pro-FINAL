import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { StatusBar } from "expo-status-bar";
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from "@expo-google-fonts/inter";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { queryClient } from "@/lib/query-client";
import { AuthProvider } from "@/lib/auth-context";
import { ActivityIndicator, Text, View } from "react-native";
import Colors from "@/constants/colors";
import { ScanSessionProvider } from "@/lib/scan-session";
import { CustomerDeletionProvider } from "@/lib/customer-deletion";

SplashScreen.preventAutoHideAsync();

function RootLayoutNav() {
  // Local history/navigation must not wait for network-backed device verification.
  // Scan requests still await registration and are authorized by the server.
  return (
    <Stack screenOptions={{ headerBackTitle: "Back" }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="scan-results" options={{ title: "Scan Results", headerShown: false }} />
      <Stack.Screen name="product/[asin]" options={{ headerShown: false }} />
      <Stack.Screen name="paywall" options={{ headerShown: false, presentation: "modal" }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (fontError) {
    return (
      <View style={{ flex: 1, justifyContent: "center", padding: 24, backgroundColor: Colors.light.surface }}>
        <Text accessibilityRole="alert">The app’s fonts could not load. Please reopen the preview to try again.</Text>
      </View>
    );
  }

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: Colors.light.surface }}>
        <ActivityIndicator size="large" color={Colors.light.accent} />
        <Text>Loading app…</Text>
      </View>
    );
  }

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <KeyboardProvider>
            <CustomerDeletionProvider><AuthProvider>
              <StatusBar style="light" />
              <ScanSessionProvider><RootLayoutNav /></ScanSessionProvider>
            </AuthProvider></CustomerDeletionProvider>
          </KeyboardProvider>
        </GestureHandlerRootView>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
