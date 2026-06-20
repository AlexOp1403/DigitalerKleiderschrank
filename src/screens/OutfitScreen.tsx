import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";

import { FeedbackBanner } from "../components/FeedbackBanner";
import { OutfitResult } from "../components/OutfitResult";
import { StateView } from "../components/StateView";
import { getMissingConfig } from "../config";
import { useWardrobe } from "../hooks/useWardrobe";
import { generateOutfit } from "../services/outfitAi";
import { buildRecentlyWornPrompt, fetchRecentlyWornOutfits, saveFavoriteOutfit, saveWornOutfit } from "../services/wardrobe";
import { colors, spacing } from "../theme";
import type { GeneratedOutfit } from "../types";

export function OutfitScreen() {
  const { items, loading, error } = useWardrobe();
  const [prompt, setPrompt] = useState("");
  const [outfit, setOutfit] = useState<GeneratedOutfit | null>(null);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [wearing, setWearing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [messageTone, setMessageTone] = useState<"info" | "success" | "error">("info");
  const missingConfig = getMissingConfig();

  async function onGenerate() {
    if (!prompt.trim()) {
      setMessageTone("error");
      setMessage("Beschreibe kurz, worauf sie Lust hat.");
      return;
    }

    setGenerating(true);
    setMessageTone("info");
    setMessage("KI stellt ein Outfit zusammen...");
    try {
      const calendarHint = buildRecentlyWornPrompt(await fetchRecentlyWornOutfits());
      const result = await generateOutfit(`${prompt.trim()}${calendarHint}`, items);
      setOutfit(result);
      setMessageTone("success");
      setMessage("Outfit erstellt.");
    } catch (err) {
      setMessageTone("error");
      setMessage(err instanceof Error ? err.message : "Outfit konnte nicht erstellt werden.");
    } finally {
      setGenerating(false);
    }
  }

  async function onSave() {
    if (!outfit) return;
    setSaving(true);
    setMessageTone("info");
    setMessage("Outfit wird gespeichert...");
    try {
      await saveFavoriteOutfit(outfit);
      setMessageTone("success");
      setMessage("Outfit wurde in Favoriten gespeichert.");
    } catch (err) {
      setMessageTone("error");
      setMessage(err instanceof Error ? err.message : "Favorit konnte nicht gespeichert werden.");
    } finally {
      setSaving(false);
    }
  }

  async function onWear() {
    if (!outfit) return;
    setWearing(true);
    setMessageTone("info");
    setMessage("Outfit wird im Kalender gespeichert...");
    try {
      await saveWornOutfit(outfit);
      setMessageTone("success");
      setMessage("Outfit wurde für heute eingetragen.");
    } catch (err) {
      setMessageTone("error");
      setMessage(err instanceof Error ? err.message : "Outfit konnte nicht eingetragen werden.");
    } finally {
      setWearing(false);
    }
  }

  if (missingConfig.length > 0) {
    return <StateView title="Konfiguration fehlt" message={`Setze ${missingConfig.join(", ")} in .env.`} />;
  }

  if (loading) {
    return <StateView title="Kleiderschrank wird geladen" loading />;
  }

  if (error) {
    return <StateView title="Konnte nicht laden" message={error} />;
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.select({ ios: "padding", android: undefined })}
      style={styles.keyboard}
    >
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.promptBox}>
          <Text style={styles.label}>Wunsch beschreiben</Text>
          <TextInput
            value={prompt}
            onChangeText={setPrompt}
            placeholder="z.B. Sommerlich, bequem, für ein Café-Date"
            placeholderTextColor={colors.muted}
            multiline
            style={styles.promptInput}
          />
          <Pressable
            style={({ pressed }) => [styles.button, generating ? styles.disabled : null, pressed ? styles.pressed : null]}
            onPress={onGenerate}
            disabled={generating || saving || wearing}
          >
            {generating ? <ActivityIndicator color={colors.surface} size="small" /> : null}
            <Text style={styles.buttonText}>{generating ? "Denkt nach..." : "Outfit erstellen"}</Text>
          </Pressable>
        </View>

        <FeedbackBanner message={message} loading={generating || saving || wearing} tone={messageTone} />

        {outfit ? (
          <OutfitResult outfit={outfit} wardrobe={items} onSave={onSave} saving={saving} onWear={onWear} wearing={wearing} />
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboard: {
    backgroundColor: colors.background,
    flex: 1
  },
  container: {
    flex: 1
  },
  content: {
    gap: spacing.md,
    padding: spacing.md,
    paddingBottom: spacing.xl
  },
  promptBox: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.md
  },
  label: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "800"
  },
  promptInput: {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    color: colors.text,
    fontSize: 16,
    minHeight: 120,
    padding: spacing.md,
    textAlignVertical: "top"
  },
  button: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 8,
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: 50,
    justifyContent: "center"
  },
  disabled: {
    opacity: 0.6
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.99 }]
  },
  buttonText: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: "900"
  },
});
