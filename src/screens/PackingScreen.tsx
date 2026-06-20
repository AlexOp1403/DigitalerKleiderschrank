import { useCallback, useState } from "react";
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
import { useFocusEffect } from "@react-navigation/native";

import { ClothingCard } from "../components/ClothingCard";
import { FeedbackBanner } from "../components/FeedbackBanner";
import { StateView } from "../components/StateView";
import { getMissingConfig } from "../config";
import { useWardrobe } from "../hooks/useWardrobe";
import { generateTravelPackingList } from "../services/outfitAi";
import { fetchTravelPackingLists, saveTravelPackingList } from "../services/wardrobe";
import { colors, spacing } from "../theme";
import type { GeneratedPackingList, TravelPackingList } from "../types";

export function PackingScreen() {
  const { items, loading, error } = useWardrobe();
  const [prompt, setPrompt] = useState("5 Tage Italien im Sommer");
  const [activeList, setActiveList] = useState<GeneratedPackingList | TravelPackingList | null>(null);
  const [savedLists, setSavedLists] = useState<TravelPackingList[]>([]);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [messageTone, setMessageTone] = useState<"info" | "success" | "error">("info");
  const missingConfig = getMissingConfig();

  const loadSaved = useCallback(async () => {
    try {
      setSavedLists(await fetchTravelPackingLists());
    } catch {
      setSavedLists([]);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadSaved();
    }, [loadSaved])
  );

  async function onGenerate() {
    if (!prompt.trim()) {
      setMessageTone("error");
      setMessage("Beschreibe kurz die Reise.");
      return;
    }

    setGenerating(true);
    setMessageTone("info");
    setMessage("KI erstellt eine Packliste...");
    try {
      const result = await generateTravelPackingList(prompt.trim(), items);
      setActiveList(result);
      setMessageTone("success");
      setMessage("Packliste erstellt.");
    } catch (err) {
      setMessageTone("error");
      setMessage(err instanceof Error ? err.message : "Packliste konnte nicht erstellt werden.");
    } finally {
      setGenerating(false);
    }
  }

  async function onSave() {
    if (!activeList || "id" in activeList) return;

    setSaving(true);
    setMessageTone("info");
    setMessage("Packliste wird gespeichert...");
    try {
      const saved = await saveTravelPackingList(activeList);
      setActiveList(saved);
      await loadSaved();
      setMessageTone("success");
      setMessage("Packliste gespeichert.");
    } catch (err) {
      setMessageTone("error");
      setMessage(err instanceof Error ? err.message : "Packliste konnte nicht gespeichert werden.");
    } finally {
      setSaving(false);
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
    <KeyboardAvoidingView behavior={Platform.select({ ios: "padding", android: undefined })} style={styles.keyboard}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.formCard}>
          <Text style={styles.label}>Reise beschreiben</Text>
          <TextInput
            value={prompt}
            onChangeText={setPrompt}
            placeholder="z.B. 5 Tage Italien im Sommer"
            placeholderTextColor={colors.muted}
            style={styles.input}
            multiline
          />
          <Pressable
            style={({ pressed }) => [styles.button, generating ? styles.disabled : null, pressed ? styles.pressed : null]}
            onPress={onGenerate}
            disabled={generating || saving}
          >
            {generating ? <ActivityIndicator color={colors.surface} size="small" /> : null}
            <Text style={styles.buttonText}>{generating ? "Erstellt..." : "Packliste erstellen"}</Text>
          </Pressable>
        </View>

        <FeedbackBanner message={message} loading={generating || saving} tone={messageTone} />

        {activeList ? (
          <PackingListResult
            list={activeList}
            wardrobe={items}
            onSave={"id" in activeList ? undefined : onSave}
            saving={saving}
          />
        ) : null}

        {savedLists.length > 0 ? (
          <View style={styles.savedSection}>
            <Text style={styles.sectionTitle}>Gespeicherte Packlisten</Text>
            {savedLists.map((list) => (
              <Pressable
                key={list.id}
                style={({ pressed }) => [styles.savedCard, pressed ? styles.pressed : null]}
                onPress={() => {
                  setActiveList(list);
                  setMessageTone("info");
                  setMessage(`${list.title} geöffnet.`);
                }}
              >
                <Text style={styles.savedTitle}>{list.title}</Text>
                <Text style={styles.savedMeta}>
                  {list.destination} · {list.days} Tage · {list.item_ids.length} Teile
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function PackingListResult({
  list,
  wardrobe,
  onSave,
  saving
}: {
  list: GeneratedPackingList | TravelPackingList;
  wardrobe: ReturnType<typeof useWardrobe>["items"];
  onSave?: () => void;
  saving?: boolean;
}) {
  const selectedItems = list.item_ids
    .map((id) => wardrobe.find((item) => item.id === id))
    .filter((item): item is (typeof wardrobe)[number] => Boolean(item));

  return (
    <View style={styles.resultCard}>
      <View style={styles.resultHeader}>
        <View style={styles.resultText}>
          <Text style={styles.resultTitle}>{list.title}</Text>
          <Text style={styles.resultMeta}>
            {list.destination} · {list.days} Tage · {list.season}
          </Text>
        </View>
        {onSave ? (
          <Pressable
            style={({ pressed }) => [styles.saveButton, saving ? styles.disabled : null, pressed ? styles.pressed : null]}
            onPress={onSave}
            disabled={saving}
          >
            {saving ? <ActivityIndicator color={colors.surface} size="small" /> : null}
            <Text style={styles.saveText}>{saving ? "Speichert" : "Merken"}</Text>
          </Pressable>
        ) : null}
      </View>

      <Text style={styles.notes}>{list.notes}</Text>

      <View style={styles.itemList}>
        {selectedItems.map((item) => (
          <ClothingCard key={item.id} item={item} />
        ))}
      </View>

      {list.missing_items.length > 0 ? (
        <View style={styles.missingBox}>
          <Text style={styles.missingTitle}>Fehlt eventuell</Text>
          {list.missing_items.map((entry) => (
            <Text key={entry} style={styles.missingItem}>
              {entry}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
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
  formCard: {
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
  input: {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    color: colors.text,
    fontSize: 16,
    minHeight: 86,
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
  buttonText: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: "900"
  },
  resultCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.md
  },
  resultHeader: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: spacing.md
  },
  resultText: {
    flex: 1,
    minWidth: 0
  },
  resultTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "900"
  },
  resultMeta: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 4
  },
  notes: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 22
  },
  itemList: {
    gap: spacing.sm
  },
  missingBox: {
    backgroundColor: "#EFE7DC",
    borderRadius: 8,
    gap: spacing.xs,
    padding: spacing.md
  },
  missingTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "900"
  },
  missingItem: {
    color: colors.primaryDark,
    fontSize: 14,
    fontWeight: "800"
  },
  savedSection: {
    gap: spacing.sm
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900"
  },
  savedCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    padding: spacing.md
  },
  savedTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900"
  },
  savedMeta: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 4
  },
  saveButton: {
    alignItems: "center",
    backgroundColor: colors.accent,
    borderRadius: 8,
    flexDirection: "row",
    gap: spacing.xs,
    justifyContent: "center",
    minHeight: 38,
    paddingHorizontal: spacing.md
  },
  saveText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: "800"
  },
  disabled: {
    opacity: 0.6
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.98 }]
  }
});
