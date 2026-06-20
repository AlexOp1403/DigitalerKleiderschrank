import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";

import { Chip } from "../components/Chip";
import { ClothingCard } from "../components/ClothingCard";
import { FeedbackBanner } from "../components/FeedbackBanner";
import { OutfitCanvas } from "../components/OutfitCanvas";
import { StateView } from "../components/StateView";
import { getMissingConfig } from "../config";
import { useWardrobe } from "../hooks/useWardrobe";
import { deleteClothingItem, updateClothingItem } from "../services/wardrobe";
import { colors, spacing } from "../theme";
import { outfitCategories, type ClothingCategory, type ClothingItem } from "../types";
import { useMemo, useState } from "react";

const filters: Array<ClothingCategory | "Alle"> = ["Alle", ...outfitCategories];

export function WardrobeScreen() {
  const { items, loading, error, reload } = useWardrobe();
  const [filter, setFilter] = useState<ClothingCategory | "Alle">("Alle");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<ClothingItem | null>(null);
  const [editName, setEditName] = useState("");
  const [editCategory, setEditCategory] = useState<ClothingCategory>("Oberteil");
  const [editColor, setEditColor] = useState("");
  const [editSeason, setEditSeason] = useState("");
  const [editOccasion, setEditOccasion] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const missingConfig = getMissingConfig().filter((key) => key.includes("SUPABASE"));

  const filteredItems = useMemo(
    () => (filter === "Alle" ? items : items.filter((item) => item.category === filter)),
    [filter, items]
  );
  const selectedItems = useMemo(
    () => selectedIds.map((id) => items.find((item) => item.id === id)).filter((item): item is (typeof items)[number] => Boolean(item)),
    [items, selectedIds]
  );

  function toggleDressedItem(id: string) {
    const item = items.find((entry) => entry.id === id);
    setSelectedIds((current) => {
      const selected = current.includes(id);
      setFeedback(item ? `${item.name} ${selected ? "ausgezogen" : "angezogen"}.` : "Auswahl aktualisiert.");
      return selected ? current.filter((entry) => entry !== id) : [...current, id];
    });
  }

  function openEdit(item: ClothingItem) {
    setEditingItem(item);
    setEditName(item.name);
    setEditCategory(item.category);
    setEditColor(item.color);
    setEditSeason(item.season);
    setEditOccasion(item.occasion);
    setEditNotes(item.notes ?? "");
    setFeedback(`${item.name} wird bearbeitet.`);
  }

  async function saveEdit() {
    if (!editingItem) return;
    if (!editName.trim() || !editColor.trim() || !editSeason.trim() || !editOccasion.trim()) {
      setFeedback("Bitte Name, Farbe, Saison und Anlass ausfüllen.");
      return;
    }

    setSavingEdit(true);
    setFeedback("Änderungen werden gespeichert...");
    try {
      await updateClothingItem(editingItem.id, {
        name: editName.trim(),
        category: editCategory,
        color: editColor.trim(),
        season: editSeason.trim(),
        occasion: editOccasion.trim(),
        notes: editNotes.trim() || null,
        image_url: editingItem.image_url
      });
      setEditingItem(null);
      await reload();
      setFeedback("Kleidungsstück aktualisiert.");
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Änderung konnte nicht gespeichert werden.");
    } finally {
      setSavingEdit(false);
    }
  }

  function confirmDelete(item: ClothingItem) {
    Alert.alert("Kleidungsstück löschen?", `${item.name} wird aus dem Schrank entfernt.`, [
      { text: "Abbrechen", style: "cancel", onPress: () => setFeedback("Löschen abgebrochen.") },
      { text: "Löschen", style: "destructive", onPress: () => void deleteItem(item) }
    ]);
  }

  async function deleteItem(item: ClothingItem) {
    setDeletingId(item.id);
    setFeedback(`${item.name} wird gelöscht...`);
    try {
      await deleteClothingItem(item.id);
      setSelectedIds((current) => current.filter((id) => id !== item.id));
      await reload();
      setFeedback(`${item.name} gelöscht.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Kleidungsstück konnte nicht gelöscht werden.");
    } finally {
      setDeletingId(null);
    }
  }

  if (missingConfig.length > 0) {
    return (
      <StateView
        title="Supabase fehlt"
        message={`Setze ${missingConfig.join(", ")} in .env, damit der Kleiderschrank Daten speichern kann.`}
      />
    );
  }

  if (loading && items.length === 0) {
    return <StateView title="Kleiderschrank wird geladen" loading />;
  }

  if (error) {
    return <StateView title="Konnte nicht laden" message={error} />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.filterSection}>
        <Text style={styles.filterTitle}>Kategorie filtern</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroller}
          contentContainerStyle={styles.filters}
        >
        {filters.map((entry) => (
            <Chip
              key={entry}
              label={entry}
              active={filter === entry}
              onPress={() => {
                setFilter(entry);
                setFeedback(`Filter: ${entry}`);
              }}
            />
          ))}
        </ScrollView>
      </View>
      <View style={styles.feedbackWrap}>
        <FeedbackBanner message={feedback} tone="info" />
      </View>
      <FlatList
        data={filteredItems}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} />}
        ListHeaderComponent={
          <OutfitCanvas
            items={selectedItems}
            title="Outfit zusammenstellen"
            onRemoveItem={(id) => {
              const item = items.find((entry) => entry.id === id);
              setSelectedIds((current) => current.filter((entry) => entry !== id));
              setFeedback(item ? `${item.name} ausgezogen.` : "Teil entfernt.");
            }}
          />
        }
        renderItem={({ item }) => (
          <ClothingCard
            item={item}
            selected={selectedIds.includes(item.id)}
            onPress={() => toggleDressedItem(item.id)}
            onEdit={() => openEdit(item)}
            onDelete={() => confirmDelete(item)}
            deleting={deletingId === item.id}
          />
        )}
        ListEmptyComponent={
          <StateView
            title="Noch keine Teile"
            message="Erfasse die ersten Kleidungsstücke, damit die KI später echte Outfits daraus bauen kann."
          />
        }
      />
      <EditItemModal
        visible={Boolean(editingItem)}
        name={editName}
        category={editCategory}
        color={editColor}
        season={editSeason}
        occasion={editOccasion}
        notes={editNotes}
        saving={savingEdit}
        onChangeName={setEditName}
        onChangeCategory={setEditCategory}
        onChangeColor={setEditColor}
        onChangeSeason={setEditSeason}
        onChangeOccasion={setEditOccasion}
        onChangeNotes={setEditNotes}
        onClose={() => {
          setEditingItem(null);
          setFeedback("Bearbeiten geschlossen.");
        }}
        onSave={saveEdit}
      />
    </View>
  );
}

type EditItemModalProps = {
  visible: boolean;
  name: string;
  category: ClothingCategory;
  color: string;
  season: string;
  occasion: string;
  notes: string;
  saving: boolean;
  onChangeName: (value: string) => void;
  onChangeCategory: (value: ClothingCategory) => void;
  onChangeColor: (value: string) => void;
  onChangeSeason: (value: string) => void;
  onChangeOccasion: (value: string) => void;
  onChangeNotes: (value: string) => void;
  onClose: () => void;
  onSave: () => void;
};

function EditItemModal({
  visible,
  name,
  category,
  color,
  season,
  occasion,
  notes,
  saving,
  onChangeName,
  onChangeCategory,
  onChangeColor,
  onChangeSeason,
  onChangeOccasion,
  onChangeNotes,
  onClose,
  onSave
}: EditItemModalProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalPanel}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Teil bearbeiten</Text>
            <Pressable onPress={onClose} disabled={saving} style={({ pressed }) => [styles.closeButton, pressed ? styles.pressed : null]}>
              <Text style={styles.closeText}>Schließen</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.modalContent}>
            <EditField label="Name" value={name} onChangeText={onChangeName} placeholder="z.B. Weißes Leinenhemd" />
            <EditField label="Farbe" value={color} onChangeText={onChangeColor} placeholder="z.B. Weiß" />
            <Text style={styles.label}>Kategorie</Text>
            <View style={styles.filters}>
              {outfitCategories.map((entry) => (
                <Chip key={entry} label={entry} active={category === entry} onPress={() => onChangeCategory(entry)} />
              ))}
            </View>
            <EditField label="Saison" value={season} onChangeText={onChangeSeason} placeholder="z.B. Sommer, Frühling" />
            <EditField label="Anlass" value={occasion} onChangeText={onChangeOccasion} placeholder="z.B. Alltag, Date, Büro" />
            <EditField label="Notizen" value={notes} onChangeText={onChangeNotes} placeholder="Passform, Material, Kombi-Ideen" multiline />
            <Pressable
              style={({ pressed }) => [styles.saveEditButton, saving ? styles.disabled : null, pressed ? styles.pressed : null]}
              onPress={onSave}
              disabled={saving}
            >
              {saving ? <ActivityIndicator color={colors.surface} size="small" /> : null}
              <Text style={styles.saveEditText}>{saving ? "Speichert..." : "Änderungen speichern"}</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function EditField({
  label,
  value,
  onChangeText,
  placeholder,
  multiline
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  multiline?: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        multiline={multiline}
        style={[styles.input, multiline ? styles.multiline : null]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    flex: 1
  },
  filterSection: {
    paddingTop: spacing.md
  },
  filterTitle: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: "800",
    paddingHorizontal: spacing.md,
    textTransform: "uppercase"
  },
  filterScroller: {
    flexGrow: 0,
    maxHeight: 58
  },
  filters: {
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm
  },
  feedbackWrap: {
    paddingHorizontal: spacing.md
  },
  list: {
    gap: spacing.sm,
    padding: spacing.md,
    paddingTop: 0
  },
  modalOverlay: {
    backgroundColor: "rgba(36, 31, 26, 0.64)",
    flex: 1,
    justifyContent: "flex-end"
  },
  modalPanel: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    maxHeight: "88%",
    paddingTop: spacing.md
  },
  modalHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm
  },
  modalTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "900"
  },
  closeButton: {
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs
  },
  closeText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "900"
  },
  modalContent: {
    gap: spacing.md,
    padding: spacing.md,
    paddingBottom: spacing.xl
  },
  field: {
    gap: spacing.xs
  },
  label: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "800"
  },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    color: colors.text,
    fontSize: 16,
    minHeight: 52,
    padding: spacing.md
  },
  multiline: {
    minHeight: 108,
    textAlignVertical: "top"
  },
  saveEditButton: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 8,
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "center",
    minHeight: 52,
    paddingHorizontal: spacing.md
  },
  saveEditText: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: "900"
  },
  disabled: {
    opacity: 0.6
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.98 }]
  }
});
