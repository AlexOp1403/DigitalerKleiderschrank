import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { FeedbackBanner } from "../components/FeedbackBanner";
import { OutfitResult } from "../components/OutfitResult";
import { StateView } from "../components/StateView";
import { getMissingConfig } from "../config";
import { useWardrobe } from "../hooks/useWardrobe";
import { generateOutfit } from "../services/outfitAi";
import { buildRecentlyWornPrompt, fetchRecentlyWornOutfits, saveFavoriteOutfit, saveWornOutfit } from "../services/wardrobe";
import { colors, spacing } from "../theme";
import type { GeneratedOutfit } from "../types";

const presets = [
  {
    title: "Sommer Outfit",
    prompt: "Erstelle ein leichtes Sommer Outfit für einen warmen Tag draußen."
  },
  {
    title: "Date Night",
    prompt: "Erstelle ein schönes, selbstbewusstes Outfit für ein Date am Abend."
  },
  {
    title: "Büro",
    prompt: "Erstelle ein gepflegtes, bequemes Outfit für einen Arbeitstag im Büro."
  },
  {
    title: "Regen",
    prompt: "Erstelle ein praktisches Outfit für einen regnerischen Tag."
  },
  {
    title: "Gemütlich",
    prompt: "Erstelle ein sehr bequemes, aber trotzdem stimmiges Outfit für zuhause oder einen ruhigen Tag."
  }
];

export function SuggestionsScreen() {
  const { items, loading, error } = useWardrobe();
  const [activePrompt, setActivePrompt] = useState<string | null>(null);
  const [outfit, setOutfit] = useState<GeneratedOutfit | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [messageTone, setMessageTone] = useState<"info" | "success" | "error">("info");
  const [saving, setSaving] = useState(false);
  const [wearing, setWearing] = useState(false);
  const missingConfig = getMissingConfig();

  async function generateFromPreset(prompt: string) {
    setActivePrompt(prompt);
    setMessageTone("info");
    setMessage("KI erstellt einen Vorschlag...");
    try {
      const calendarHint = buildRecentlyWornPrompt(await fetchRecentlyWornOutfits());
      const result = await generateOutfit(`${prompt}${calendarHint}`, items);
      setOutfit(result);
      setMessageTone("success");
      setMessage("Vorschlag erstellt.");
    } catch (err) {
      setMessageTone("error");
      setMessage(err instanceof Error ? err.message : "Vorschlag konnte nicht erstellt werden.");
    } finally {
      setActivePrompt(null);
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
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.grid}>
        {presets.map((preset) => (
          <Pressable
            key={preset.title}
            style={({ pressed }) => [
              styles.preset,
              activePrompt === preset.prompt ? styles.activePreset : null,
              pressed ? styles.pressed : null
            ]}
            onPress={() => void generateFromPreset(preset.prompt)}
            disabled={Boolean(activePrompt) || wearing}
          >
            <View style={styles.presetHeader}>
              <Text style={styles.presetTitle}>{preset.title}</Text>
              {activePrompt === preset.prompt ? <ActivityIndicator color={colors.primary} size="small" /> : null}
            </View>
            <Text style={styles.presetBody}>
              {activePrompt === preset.prompt ? "Erstellt Vorschlag..." : preset.prompt}
            </Text>
          </Pressable>
        ))}
      </View>

      <FeedbackBanner message={message} loading={Boolean(activePrompt) || saving || wearing} tone={messageTone} />

      {outfit ? (
        <OutfitResult outfit={outfit} wardrobe={items} onSave={onSave} saving={saving} onWear={onWear} wearing={wearing} />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    flex: 1
  },
  content: {
    gap: spacing.md,
    padding: spacing.md,
    paddingBottom: spacing.xl
  },
  grid: {
    gap: spacing.sm
  },
  preset: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    gap: spacing.xs,
    minHeight: 94,
    padding: spacing.md
  },
  activePreset: {
    borderColor: colors.primary,
    borderWidth: 2
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.99 }]
  },
  presetHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between"
  },
  presetTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900"
  },
  presetBody: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20
  },
});
