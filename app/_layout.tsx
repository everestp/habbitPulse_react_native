import { AuthProvider, useAuth } from "@/lib/auth-context";
import { Stack, useRouter, useSegments } from "expo-router";
import { useEffect } from "react";
import { useColorScheme, View, ActivityIndicator } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { 
  MD3LightTheme, 
  MD3DarkTheme, 
  PaperProvider 
} from "react-native-paper";
import { SafeAreaProvider } from "react-native-safe-area-context";

// 1. Define custom theme colors to match your soft-light/deep-dark aesthetic
const customLight = {
  ...MD3LightTheme,
  colors: { ...MD3LightTheme.colors, primary: "#6366F1", background: "#FDFCFB" },
};

const customDark = {
  ...MD3DarkTheme,
  colors: { ...MD3DarkTheme.colors, primary: "#818CF8", background: "#121212" },
};

function RouteGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, isLoadingUser } = useAuth();
  const segments = useSegments();

  useEffect(() => {
    if (isLoadingUser) return;

    const inAuthGroup = segments[0] === "auth";

    if (!user && !inAuthGroup) {
      router.replace("/auth");
    } else if (user && inAuthGroup) {
      router.replace("/");
    }
  }, [user, segments, isLoadingUser]);

  // Prevent UI flash by showing a loader while checking auth state
  if (isLoadingUser) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: segments[0] === "auth" ? "#FDFCFB" : "transparent" }}>
        <ActivityIndicator size="large" color="#6366F1" />
      </View>
    );
  }

  return <>{children}</>;
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const theme = colorScheme === "dark" ? customDark : customLight;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AuthProvider>
          <PaperProvider theme={theme}>
            <RouteGuard>
              <Stack
                screenOptions={{
                  headerStyle: { backgroundColor: theme.colors.background },
                  headerTintColor: theme.colors.onSurface,
                  headerShadowVisible: false,
                  contentStyle: { backgroundColor: theme.colors.background },
                }}
              >
                {/* Tabs group */}
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                
                {/* Auth group (Ensure this matches your folder structure) */}
                <Stack.Screen name="auth" options={{ headerShown: false, animation: 'fade' }} />
                
                {/* Modal for adding habits */}
                <Stack.Screen 
                  name="add-habit" 
                  options={{ 
                    presentation: "modal", 
                    headerTitle: "New Habit",
                  }} 
                />
              </Stack>
            </RouteGuard>
          </PaperProvider>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}