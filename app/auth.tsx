import { useAuth } from "@/lib/auth-context";
import { useRouter } from "expo-router";
import { useState } from "react";
import { 
  KeyboardAvoidingView, 
  Platform, 
  StyleSheet, 
  View, 
  useColorScheme 
} from "react-native";
import { Button, Text, TextInput, useTheme } from "react-native-paper";

export default function AuthScreen() {
  const [isSignUp, setIsSignUp] = useState<boolean>(false);
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const theme = useTheme(); // Pulls customLight/customDark from RootLayout
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";

  const { signIn, signUp } = useAuth();

  const handleAuth = async () => {
    if (!email || !password) {
      setError("Please fill in all fields.");
      return;
    }
    if (password.length < 6) {
      setError("Passwords must be at least 6 characters long.");
      return;
    }

    setError(null);

    if (isSignUp) {
      const authError = await signUp(email, password);
      if (authError) {
        setError(authError);
        return;
      }
    } else {
      const authError = await signIn(email, password);
      if (authError) {
        setError(authError);
        return;
      }
      router.replace("/");
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <View style={styles.content}>
        <View style={styles.headerContainer}>
          <Text style={[styles.title, { color: theme.colors.onSurface }]} variant="headlineMedium">
            {isSignUp ? "Create Account" : "Welcome Back"}
          </Text>
          <Text style={[styles.subtitle, { color: isDark ? "#94A3B8" : "#718096" }]}>
            {isSignUp ? "Start your habit journey today" : "Good to see you again!"}
          </Text>
        </View>

        <TextInput
          label="Email"
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="example@gmail.com"
          mode="outlined"
          style={styles.input}
          outlineColor={isDark ? "#334155" : "#E2E8F0"}
          activeOutlineColor={theme.colors.primary}
          textColor={theme.colors.onSurface}
          onChangeText={setEmail}
          theme={{ roundness: 12 }}
        />

        <TextInput
          label="Password"
          autoCapitalize="none"
          mode="outlined"
          secureTextEntry
          style={styles.input}
          outlineColor={isDark ? "#334155" : "#E2E8F0"}
          activeOutlineColor={theme.colors.primary}
          textColor={theme.colors.onSurface}
          onChangeText={setPassword}
          theme={{ roundness: 12 }}
        />

        {error ? (
          <Text style={[styles.errorText, { color: theme.colors.error }]}>
            {error}
          </Text>
        ) : null}

        <Button 
          mode="contained" 
          style={styles.button} 
          contentStyle={styles.buttonContent}
          onPress={handleAuth}
          buttonColor={theme.colors.primary}
        >
          {isSignUp ? "Sign Up" : "Sign In"}
        </Button>

        <Button
          mode="text"
          onPress={() => setIsSignUp(!isSignUp)}
          style={styles.switchModeButton}
          textColor={theme.colors.primary}
          labelStyle={{ fontWeight: '700' }}
        >
          {isSignUp
            ? "Already have an account? Sign In"
            : "Don't have an account? Sign Up"}
        </Button>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 24,
    justifyContent: "center",
  },
  headerContainer: {
    marginBottom: 32,
    alignItems: "center",
  },
  title: {
    fontWeight: "800",
    textAlign: "center",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    marginTop: 8,
    textAlign: "center",
  },
  input: {
    marginBottom: 16,
    backgroundColor: "transparent",
  },
  button: {
    marginTop: 12,
    borderRadius: 14,
    elevation: 0,
  },
  buttonContent: {
    paddingVertical: 8,
  },
  switchModeButton: {
    marginTop: 16,
  },
  errorText: {
    textAlign: "center",
    marginBottom: 16,
    fontWeight: "600",
    fontSize: 13,
  },
});