import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import type { RootTabParamList } from "../../App";
import { FeedbackBanner } from "../components/FeedbackBanner";
import { OutfitResult } from "../components/OutfitResult";
import { StateView } from "../components/StateView";
import { config, getMissingConfig } from "../config";
import { useWardrobe } from "../hooks/useWardrobe";
import { clearDailyOutfit, getTodayKey, loadDailyOutfit, saveDailyOutfit } from "../services/dailyOutfitCache";
import { generateOutfit } from "../services/outfitAi";
import {
  buildRecentlyWornPrompt,
  fetchRecentlyWornOutfits,
  saveFavoriteOutfit,
  saveWornOutfit
} from "../services/wardrobe";
import {
  buildNeutralOutfitPrompt,
  buildWeatherOutfitPrompt,
  fetchWeatherForLocation,
  getCurrentLocation
} from "../services/weather";
import { colors, spacing } from "../theme";
import type { GeneratedOutfit, WeatherSnapshot } from "../types";

type Props = BottomTabScreenProps<RootTabParamList, "Home">;

export function HomeScreen({ navigation }: Props) {
  const { items, loading, error } = useWardrobe();
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [outfit, setOutfit] = useState<GeneratedOutfit | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [messageTone, setMessageTone] = useState<"info" | "success" | "error">("info");
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [wearing, setWearing] = useState(false);
  const initializedRef = useRef(false);
  const missingConfig = getMissingConfig();

  const availableItems = useMemo(
    () =>
      items.filter(
        (item) => item.category !== "Accessoire" && item.category !== "Sonstiges"
      ),
    [items]
  );
  const canGenerate = availableItems.length >= 3 && missingConfig.length === 0;

  useEffect(() => {
    if (initializedRef.current || loading || error || missingConfig.length > 0) return;
    initializedRef.current = true;

    void initializeDailyOutfit();
  }, [availableItems.length, error, loading, missingConfig.length]);

  async function initializeDailyOutfit() {
    setGenerating(true);
    setMessageTone("info");
    setMessage("Outfit des Tages wird vorbereitet...");

    try {
      const cached = await loadDailyOutfit();
      if (cached?.outfit) {
        setOutfit(cached.outfit);
        setWeather(cached.weather ?? null);
        setMessageTone("success");
        setMessage("Outfit des Tages geladen.");
        return;
      }

      const snapshot = await loadWeather();
      if (!snapshot) return;

      if (availableItems.length < 3) {
        setMessageTone("info");
        setMessage("Füge mindestens drei kombinierbare Kleidungsstücke hinzu, damit die Startseite ein Outfit erstellen kann.");
        return;
      }

      const recentPrompt = buildRecentlyWornPrompt(await fetchRecentlyWornOutfits());
      const prompt = `${buildWeatherOutfitPrompt(snapshot)}${recentPrompt}`;
      const result = await generateOutfit(prompt, items);
      setOutfit(result);
      await saveDailyOutfit({
        date: getTodayKey(),
        ownerId: config.wardrobeOwnerId,
        outfit: result,
        prompt,
        weather: snapshot,
        createdAt: new Date().toISOString()
      });
      setMessageTone("success");
      setMessage("Outfit des Tages erstellt.");
    } catch (err) {
      setMessageTone("error");
      setMessage(err instanceof Error ? err.message : "Outfit des Tages konnte nicht erstellt werden.");
    } finally {
      setGenerating(false);
    }
  }

  async function loadWeather() {
    try {
      setWeatherError(null);
      const location = await getCurrentLocation();
      const snapshot = await fetchWeatherForLocation(location.latitude, location.longitude);
      setWeather(snapshot);
      return snapshot;
    } catch (err) {
      const text = err instanceof Error ? err.message : "Wetter konnte nicht geladen werden.";
      setWeatherError(text);
      setMessageTone("error");
      setMessage(text);
      return null;
    }
  }

  async function generateNeutralOutfit() {
    await generateDailyOutfit(buildNeutralOutfitPrompt(), undefined, "Wetterneutrales Outfit wird erstellt...");
  }

  async function generateNewIdea() {
    const basePrompt = weather ? buildWeatherOutfitPrompt(weather) : buildNeutralOutfitPrompt();
    const excludedIds = outfit?.item_ids ?? [];
    const prompt =
      excludedIds.length > 0
        ? `${basePrompt} Erstelle eine andere Kombination als vorher. Vermeide wenn möglich diese item_ids: ${excludedIds.join(", ")}.`
        : `${basePrompt} Erstelle eine neue Idee.`;

    await clearDailyOutfit();
    await generateDailyOutfit(prompt, excludedIds, "Neue Outfit-Idee wird erstellt...");
  }

  async function generateDailyOutfit(prompt: string, excludedItemIds?: string[], loadingMessage = "Outfit wird erstellt...") {
    if (!canGenerate) {
      setMessageTone("info");
      setMessage("Mindestens drei kombinierbare Kleidungsstücke sind nötig.");
      return;
    }

    setGenerating(true);
    setMessageTone("info");
    setMessage(loadingMessage);

    try {
      const promptWithCalendar = `${prompt}${buildRecentlyWornPrompt(await fetchRecentlyWornOutfits())}`;
      const result = await generateOutfit(promptWithCalendar, items);
      setOutfit(result);
      await saveDailyOutfit({
        date: getTodayKey(),
        ownerId: config.wardrobeOwnerId,
        outfit: result,
        prompt: promptWithCalendar,
        weather: weather ?? undefined,
        excludedItemIds,
        createdAt: new Date().toISOString()
      });
      setMessageTone("success");
      setMessage("Outfit wurde erstellt.");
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

  if (loading && items.length === 0) {
    return <StateView title="Startseite wird geladen" loading />;
  }

  if (error) {
    return <StateView title="Kleiderschrank konnte nicht geladen werden" message={error} />;
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <WeatherCard weather={weather} error={weatherError} />

      <View style={styles.actionsRow}>
        <ActionButton label="Teil erfassen" onPress={() => navigation.navigate("AddItem")} />
        <ActionButton label="Schrank öffnen" onPress={() => navigation.navigate("Wardrobe")} />
        <ActionButton label="Freier Wunsch" onPress={() => navigation.navigate("Outfit")} />
      </View>
      <View style={styles.actionsRow}>
        <ActionButton label="Kalender" onPress={() => navigation.navigate("Calendar")} />
        <ActionButton label="Reise planen" onPress={() => navigation.navigate("Packing")} />
      </View>

      <View style={styles.statusCard}>
        <Text style={styles.cardTitle}>Schrank-Hinweise</Text>
        <Text style={styles.statusText}>{availableItems.length} kombinierbare Teile für Outfit-Ideen.</Text>
        {availableItems.length < 3 ? (
          <Text style={styles.warningText}>Für KI-Outfits sind mindestens drei kombinierbare Teile nötig.</Text>
        ) : null}
      </View>

      <View style={styles.outfitHeader}>
        <View style={styles.outfitHeaderText}>
          <Text style={styles.sectionTitle}>Outfit des Tages</Text>
          <Text style={styles.sectionMeta}>{getTodayKey()}</Text>
        </View>
        <Pressable
          style={({ pressed }) => [styles.primarySmallButton, (generating || !canGenerate) ? styles.disabled : null, pressed ? styles.pressed : null]}
          onPress={generateNewIdea}
          disabled={generating || !canGenerate}
        >
          {generating ? <ActivityIndicator color={colors.surface} size="small" /> : null}
          <Text style={styles.primarySmallText}>{generating ? "Lädt" : "Neue Idee"}</Text>
        </Pressable>
      </View>

      <FeedbackBanner message={message} loading={generating || saving || wearing} tone={messageTone} />

      {weatherError && !weather ? (
        <Pressable
          style={({ pressed }) => [styles.neutralButton, generating || !canGenerate ? styles.disabled : null, pressed ? styles.pressed : null]}
          onPress={generateNeutralOutfit}
          disabled={generating || !canGenerate}
        >
          {generating ? <ActivityIndicator color={colors.surface} size="small" /> : null}
          <Text style={styles.neutralText}>{generating ? "Erstellt..." : "Wetterneutral erstellen"}</Text>
        </Pressable>
      ) : null}

      {outfit ? (
        <OutfitResult outfit={outfit} wardrobe={items} onSave={onSave} saving={saving} onWear={onWear} wearing={wearing} />
      ) : (
        <View style={styles.emptyOutfit}>
          <Text style={styles.emptyTitle}>Noch kein Outfit</Text>
          <Text style={styles.emptyText}>
            {canGenerate
              ? "Erlaube den Standort oder erstelle ein wetterneutrales Outfit."
              : "Sobald genug kombinierbare Kleidung vorhanden ist, erstellt die App hier automatisch den Tagesvorschlag."}
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

function WeatherCard({ weather, error }: { weather: WeatherSnapshot | null; error: string | null }) {
  return (
    <View style={styles.weatherCard}>
      <Text style={styles.cardTitle}>Heute</Text>
      {weather ? (
        <>
          <View style={styles.weatherMain}>
            <Text style={styles.temperature}>{Math.round(weather.temperature)}°</Text>
            <View style={styles.weatherDetails}>
              <Text style={styles.weatherSummary}>{weather.summary}</Text>
              <Text style={styles.weatherText}>Gefühlt {weather.apparentTemperature}°C</Text>
              <Text style={styles.weatherText}>
                Abends {weather.eveningTemperature === null ? "unbekannt" : `${weather.eveningTemperature}°C`}
              </Text>
            </View>
          </View>
          <View style={styles.weatherFacts}>
            <Text style={styles.fact}>Regen {weather.rainChance}%</Text>
            <Text style={styles.fact}>Wind {weather.windSpeed} km/h</Text>
          </View>
          <View style={styles.hints}>
            {weather.hints.map((hint) => (
              <Text key={hint} style={styles.hint}>
                {hint}
              </Text>
            ))}
          </View>
        </>
      ) : (
        <Text style={styles.weatherText}>{error ?? "Wetter wird geladen..."}</Text>
      )}
    </View>
  );
}

function ActionButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable style={({ pressed }) => [styles.actionButton, pressed ? styles.pressed : null]} onPress={onPress}>
      <Text style={styles.actionText}>{label}</Text>
    </Pressable>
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
  weatherCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.md
  },
  cardTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900"
  },
  weatherMain: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md
  },
  temperature: {
    color: colors.text,
    fontSize: 52,
    fontWeight: "900"
  },
  weatherDetails: {
    flex: 1,
    gap: 2
  },
  weatherSummary: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "800"
  },
  weatherText: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20
  },
  weatherFacts: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm
  },
  fact: {
    backgroundColor: "#EFE7DC",
    borderRadius: 8,
    color: colors.text,
    fontSize: 13,
    fontWeight: "800",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs
  },
  hints: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs
  },
  hint: {
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    color: colors.primaryDark,
    fontSize: 13,
    fontWeight: "800",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs
  },
  actionsRow: {
    flexDirection: "row",
    gap: spacing.sm
  },
  actionButton: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    justifyContent: "center",
    minHeight: 56,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm
  },
  actionText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "900",
    textAlign: "center"
  },
  statusCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    gap: spacing.xs,
    padding: spacing.md
  },
  statusText: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 20
  },
  warningText: {
    color: colors.primaryDark,
    fontSize: 14,
    fontWeight: "800",
    lineHeight: 20
  },
  outfitHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between"
  },
  outfitHeaderText: {
    flex: 1
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "900"
  },
  sectionMeta: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 2
  },
  primarySmallButton: {
    alignItems: "center",
    backgroundColor: colors.accent,
    borderRadius: 8,
    flexDirection: "row",
    gap: spacing.xs,
    justifyContent: "center",
    minHeight: 44,
    minWidth: 118,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm
  },
  primarySmallText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: "900"
  },
  neutralButton: {
    alignItems: "center",
    backgroundColor: colors.accent,
    borderRadius: 8,
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "center",
    minHeight: 54,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm
  },
  neutralText: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: "900"
  },
  emptyOutfit: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    gap: spacing.xs,
    padding: spacing.lg
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
    textAlign: "center"
  },
  emptyText: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center"
  },
  disabled: {
    opacity: 0.58
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.98 }]
  }
});
