import { DATABASE_ID, databases, HABITS_COLLECTION_ID } from "@/lib/appwrite";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View, useColorScheme } from "react-native";
import { ID } from "react-native-appwrite";
import {
  Button,
  SegmentedButtons,
  Text,
  TextInput,
} from "react-native-paper";

const FREQUENCIES = ["daily", "weekly", "monthly"];
type Frequency = (typeof FREQUENCIES)[number];

export default function AddHabitScreen() {
  const [title, setTitle] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [frequency, setFrequency] = useState<Frequency>("daily");
  const [error, setError] = useState<string>("");
  
  const { user } = useAuth();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";

  // Theme-aware colors
  const colors = {
    background: isDark ? "#121212" : "#FDFCFB",
    surface: isDark ? "#1E1E1E" : "#FFFFFF",
    text: isDark ? "#F8FAFC" : "#4A4E69",
    inputBg: isDark ? "#1E1E1E" : "#FFFFFF",
    primary: isDark ? "#818CF8" : "#6366F1",
    error: isDark ? "#FB7185" : "#E11D48",
  };

  const handleSubmit = async () => {
    if (!user) return;
    try {
      await databases.createDocument(
        DATABASE_ID,
        HABITS_COLLECTION_ID,
        ID.unique(),
        {
          user_id: user.$id,
          title,
          description,
          frequency,
          streak_count: 0,
          last_completed: new Date().toISOString(),
          created_at: new Date().toISOString(),
        }
      );
      router.back();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error creating habit");
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.headerTitle, { color: colors.text }]}>New Habit</Text>
      
      <TextInput
        label="Title"
        mode="outlined"
        value={title}
        onChangeText={setTitle}
        outlineColor={isDark ? "#334155" : "#E2E8F0"}
        activeOutlineColor={colors.primary}
        textColor={colors.text}
        style={[styles.input, { backgroundColor: colors.inputBg }]}
        theme={{ roundness: 12 }}
      />

      <TextInput
        label="Description"
        mode="outlined"
        value={description}
        onChangeText={setDescription}
        outlineColor={isDark ? "#334155" : "#E2E8F0"}
        activeOutlineColor={colors.primary}
        textColor={colors.text}
        multiline
        numberOfLines={3}
        style={[styles.input, { backgroundColor: colors.inputBg }]}
        theme={{ roundness: 12 }}
      />

      <View style={styles.frequencyContainer}>
        <Text style={[styles.label, { color: colors.text }]}>Frequency</Text>
        <SegmentedButtons
          value={frequency}
          onValueChange={(value) => setFrequency(value as Frequency)}
          buttons={FREQUENCIES.map((freq) => ({
            value: freq,
            label: freq.charAt(0).toUpperCase() + freq.slice(1),
            labelStyle: { fontSize: 13, fontWeight: '600' },
            checkedColor: "#FFFFFF",
            uncheckedColor: colors.text,
            style: {
              backgroundColor: frequency === freq ? colors.primary : "transparent",
              borderColor: isDark ? "#334155" : "#E2E8F0",
            }
          }))}
        />
      </View>

      <Button
        mode="contained"
        onPress={handleSubmit}
        disabled={!title || !description}
        style={styles.button}
        buttonColor={colors.primary}
        contentStyle={styles.buttonContent}
      >
        Create Habit
      </Button>

      {error ? (
        <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "800",
    marginBottom: 32,
    letterSpacing: -0.5,
  },
  input: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 12,
    textTransform: "uppercase",
    letterSpacing: 1,
    opacity: 0.7,
  },
  frequencyContainer: {
    marginBottom: 40,
    marginTop: 8,
  },
  button: {
    borderRadius: 16,
    elevation: 0,
  },
  buttonContent: {
    paddingVertical: 8,
  },
  errorText: {
    marginTop: 16,
    textAlign: "center",
    fontWeight: "600",
  },
});