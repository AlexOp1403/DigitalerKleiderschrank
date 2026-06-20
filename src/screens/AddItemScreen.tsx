import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";

import { Chip } from "../components/Chip";
import { FeedbackBanner } from "../components/FeedbackBanner";
import { StateView } from "../components/StateView";
import { getMissingConfig } from "../config";
import { analyzeClothingImage, removeClothingBackground } from "../services/outfitAi";
import { createClothingItem, uploadClothingPhoto, uploadClothingPhotoBase64 } from "../services/wardrobe";
import { colors, spacing } from "../theme";
import { outfitCategories, type ClothingCategory } from "../types";

export function AddItemScreen() {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<ClothingCategory>("Oberteil");
  const [color, setColor] = useState("");
  const [season, setSeason] = useState("");
  const [occasion, setOccasion] = useState("");
  const [notes, setNotes] = useState("");
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState("image/jpeg");
  const [saving, setSaving] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [removingBackground, setRemovingBackground] = useState(false);
  const [rotatingPhoto, setRotatingPhoto] = useState(false);
  const [pickingImage, setPickingImage] = useState(false);
  const [takingPhoto, setTakingPhoto] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [messageTone, setMessageTone] = useState<"info" | "success" | "error">("info");
  const missingConfig = getMissingConfig().filter((key) => key.includes("SUPABASE"));
  const busy = pickingImage || takingPhoto || saving || analyzing || removingBackground || rotatingPhoto;

  async function pickImage() {
    setPickingImage(true);
    setMessageTone("info");
    setMessage("Galerie wird geöffnet...");
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        base64: true,
        quality: 0.82,
        allowsEditing: true,
        aspect: [4, 5]
      });

      if (!result.canceled) {
        await applyPickedAsset(result.assets[0], "Foto aus Galerie ausgewählt.");
      } else {
        setMessageTone("info");
        setMessage("Galerie-Auswahl abgebrochen.");
      }
    } catch (err) {
      setMessageTone("error");
      setMessage(err instanceof Error ? err.message : "Galerie konnte nicht geöffnet werden.");
    } finally {
      setPickingImage(false);
    }
  }

  async function takePhoto() {
    setTakingPhoto(true);
    setMessageTone("info");
    setMessage("Kamera wird geöffnet...");
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setMessageTone("error");
        setMessage("Kamera-Zugriff wurde nicht erlaubt.");
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        base64: true,
        quality: 0.82,
        allowsEditing: true,
        aspect: [4, 5]
      });

      if (!result.canceled) {
        await applyPickedAsset(result.assets[0], "Foto aufgenommen.");
      } else {
        setMessageTone("info");
        setMessage("Kamera abgebrochen.");
      }
    } catch (err) {
      setMessageTone("error");
      setMessage(err instanceof Error ? err.message : "Kamera konnte nicht geöffnet werden.");
    } finally {
      setTakingPhoto(false);
    }
  }

  async function applyPickedAsset(asset: ImagePicker.ImagePickerAsset | undefined, successMessage: string) {
    if (!asset) {
      setMessageTone("error");
      setMessage("Kein Foto gefunden.");
      return;
    }

    const normalized = await normalizePickedAsset(asset);
    setImageUri(normalized.uri);
    setImageBase64(normalized.base64);
    setImageMimeType(normalized.mimeType);
    setMessageTone("success");
    setMessage(`${successMessage}${normalized.rotated ? " Querformat wurde automatisch gedreht." : ""} Freistellung und KI-Erkennung starten automatisch.`);

    if (normalized.base64) {
      await optimizeAndFillWithAi(normalized.uri, normalized.base64, normalized.mimeType);
    } else {
      setMessageTone("error");
      setMessage("Foto wurde übernommen, aber ohne Bilddaten. Bitte erneut aufnehmen oder aus der Galerie wählen.");
    }
  }

  async function normalizePickedAsset(asset: ImagePicker.ImagePickerAsset) {
    const shouldRotateToPortrait = Boolean(asset.width && asset.height && asset.width > asset.height);
    if (!shouldRotateToPortrait) {
      return {
        uri: asset.uri,
        base64: asset.base64 ?? null,
        mimeType: asset.mimeType ?? "image/jpeg",
        rotated: false
      };
    }

    const result = await ImageManipulator.manipulateAsync(
      asset.uri,
      [{ rotate: 90 }],
      {
        base64: true,
        compress: 0.9,
        format: ImageManipulator.SaveFormat.JPEG
      }
    );

    return {
      uri: result.uri,
      base64: result.base64 ?? null,
      mimeType: "image/jpeg",
      rotated: true
    };
  }

  async function rotatePhoto() {
    if (!imageUri) {
      setMessage("Wähle zuerst ein Foto aus.");
      setMessageTone("error");
      return;
    }

    setRotatingPhoto(true);
    setMessageTone("info");
    setMessage("Foto wird gedreht...");
    try {
      const isPng = imageMimeType.includes("png");
      const result = await ImageManipulator.manipulateAsync(
        imageUri,
        [{ rotate: 90 }],
        {
          base64: true,
          compress: 0.92,
          format: isPng ? ImageManipulator.SaveFormat.PNG : ImageManipulator.SaveFormat.JPEG
        }
      );
      setImageUri(result.uri);
      setImageBase64(result.base64 ?? null);
      setImageMimeType(isPng ? "image/png" : "image/jpeg");
      setMessageTone("success");
      setMessage("Foto gedreht.");
    } catch (err) {
      setMessageTone("error");
      setMessage(err instanceof Error ? err.message : "Foto konnte nicht gedreht werden.");
    } finally {
      setRotatingPhoto(false);
    }
  }

  async function fillWithAi(base64 = imageBase64, mimeType = imageMimeType) {
    if (!base64) {
      setMessage("Wähle zuerst ein Foto aus.");
      setMessageTone("error");
      return;
    }

    setAnalyzing(true);
    setMessageTone("info");
    setMessage("KI analysiert das Foto...");
    try {
      const result = await analyzeClothingImage(base64, mimeType);
      setName(result.name);
      setCategory(result.category);
      setColor(result.color);
      setSeason(result.season);
      setOccasion(result.occasion);
      setNotes(result.notes);
      setMessageTone("success");
      setMessage("KI-Vorschlag eingefügt. Du kannst alles noch anpassen.");
    } catch (err) {
      setMessageTone("error");
      setMessage(err instanceof Error ? err.message : "KI konnte das Foto nicht auswerten.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function removeBackground(uri = imageUri, base64 = imageBase64, mimeType = imageMimeType) {
    if (!uri) {
      setMessage("Wähle zuerst ein Foto aus.");
      setMessageTone("error");
      return false;
    }

    if (uri.startsWith("data:image/png;base64,")) {
      setMessage("Das Foto ist bereits freigestellt.");
      setMessageTone("info");
      return base64 ? { base64, uri, mimeType } : null;
    }

    setRemovingBackground(true);
    setMessageTone("info");
    setMessage("Hintergrund wird entfernt...");
    try {
      const result = await removeClothingBackground(uri, mimeType);
      setImageUri(result.uri);
      setImageBase64(result.base64);
      setImageMimeType(result.mimeType);
      setMessageTone("success");
      setMessage("Hintergrund entfernt. Das freigestellte Bild wird beim Speichern hochgeladen.");
      return result;
    } catch (err) {
      setMessageTone("error");
      setMessage(err instanceof Error ? err.message : "Hintergrund konnte nicht entfernt werden.");
      return null;
    } finally {
      setRemovingBackground(false);
    }
  }

  async function optimizeAndFillWithAi(uri = imageUri, base64 = imageBase64, mimeType = imageMimeType) {
    if (!uri || !base64) {
      setMessage("Wähle zuerst ein Foto aus.");
      setMessageTone("error");
      return;
    }

    const optimized = await removeBackground(uri, base64, mimeType);
    if (!optimized) return;
    await fillWithAi(optimized.base64, optimized.mimeType);
  }

  async function saveItem() {
    if (!name.trim() || !color.trim() || !season.trim() || !occasion.trim()) {
      setMessage("Bitte Name, Farbe, Saison und Anlass ausfüllen.");
      setMessageTone("error");
      return;
    }

    setSaving(true);
    setMessageTone("info");
    setMessage(imageUri ? "Foto wird hochgeladen und Kleidungsstück gespeichert..." : "Kleidungsstück wird gespeichert...");
    try {
      const imageUrl = imageUri ? await uploadSelectedPhoto() : null;
      await createClothingItem({
        name: name.trim(),
        category,
        color: color.trim(),
        season: season.trim(),
        occasion: occasion.trim(),
        notes: notes.trim() || null,
        image_url: imageUrl
      });
      setName("");
      setColor("");
      setSeason("");
      setOccasion("");
      setNotes("");
      setImageUri(null);
      setImageBase64(null);
      setImageMimeType("image/jpeg");
      setMessageTone("success");
      setMessage("Kleidungsstück gespeichert.");
    } catch (err) {
      setMessageTone("error");
      setMessage(err instanceof Error ? err.message : "Speichern fehlgeschlagen.");
    } finally {
      setSaving(false);
    }
  }

  async function uploadSelectedPhoto() {
    if (!imageUri) return null;
    if (imageBase64) {
      const isPng = imageMimeType.includes("png");
      return uploadClothingPhotoBase64(imageBase64, isPng ? "png" : "jpg", imageMimeType);
    }

    return uploadClothingPhoto(imageUri);
  }

  if (missingConfig.length > 0) {
    return (
      <StateView
        title="Supabase fehlt"
        message={`Setze ${missingConfig.join(", ")} in .env, bevor du Teile speichern kannst.`}
      />
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.select({ ios: "padding", android: undefined })}
      style={styles.keyboard}
    >
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Pressable
          style={({ pressed }) => [styles.photoButton, pressed ? styles.pressed : null]}
          onPress={() => {
            if (imageUri) {
              setPreviewOpen(true);
              return;
            }
            takePhoto();
          }}
          disabled={busy}
        >
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.photo} />
          ) : takingPhoto || pickingImage ? (
            <View style={styles.loadingInline}>
              <ActivityIndicator color={colors.primary} />
              <Text style={styles.photoText}>Öffnet...</Text>
            </View>
          ) : (
            <Text style={styles.photoText}>Foto aufnehmen</Text>
          )}
        </Pressable>

        <Modal visible={previewOpen} transparent animationType="fade" onRequestClose={() => setPreviewOpen(false)}>
          <View style={styles.previewOverlay}>
            <View style={styles.previewPanel}>
              <View style={styles.previewHeader}>
                <Text style={styles.previewTitle}>Bildvorschau</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setPreviewOpen(false)}
                  style={({ pressed }) => [styles.previewCloseButton, pressed ? styles.pressed : null]}
                >
                  <Text style={styles.previewCloseText}>Schließen</Text>
                </Pressable>
              </View>
              {imageUri ? (
                <Image source={{ uri: imageUri }} style={styles.previewImage} resizeMode="contain" />
              ) : null}
            </View>
          </View>
        </Modal>

        <View style={styles.photoActions}>
          <Pressable
            style={({ pressed }) => [styles.secondaryButton, styles.splitButton, busy ? styles.disabled : null, pressed ? styles.pressed : null]}
            onPress={takePhoto}
            disabled={busy}
          >
            {takingPhoto ? <ActivityIndicator color={colors.primary} size="small" /> : null}
            <Text style={styles.secondaryButtonText}>{takingPhoto ? "Öffnet Kamera..." : "Kamera"}</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.secondaryButton, styles.splitButton, busy ? styles.disabled : null, pressed ? styles.pressed : null]}
            onPress={pickImage}
            disabled={busy}
          >
            {pickingImage ? <ActivityIndicator color={colors.primary} size="small" /> : null}
            <Text style={styles.secondaryButtonText}>{pickingImage ? "Öffnet Galerie..." : "Galerie"}</Text>
          </Pressable>
        </View>

        <Pressable
          style={({ pressed }) => [styles.secondaryButton, (!imageUri || busy) ? styles.disabled : null, pressed ? styles.pressed : null]}
          onPress={rotatePhoto}
          disabled={!imageUri || busy}
        >
          {rotatingPhoto ? <ActivityIndicator color={colors.primary} size="small" /> : null}
          <Text style={styles.secondaryButtonText}>{rotatingPhoto ? "Dreht..." : "Foto drehen"}</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.aiButton,
            (!imageBase64 || busy) ? styles.disabled : null,
            pressed ? styles.pressed : null
          ]}
          onPress={() => fillWithAi()}
          disabled={!imageBase64 || busy}
        >
          {analyzing ? <ActivityIndicator color={colors.surface} size="small" /> : null}
          <Text style={styles.aiButtonText}>{analyzing ? "KI füllt aus..." : "Mit KI aus Foto ausfüllen"}</Text>
        </Pressable>

        <View style={styles.processingActions}>
          <Pressable
            style={({ pressed }) => [styles.processingButton, (!imageUri || busy) ? styles.disabled : null, pressed ? styles.pressed : null]}
            onPress={() => removeBackground()}
            disabled={!imageUri || busy}
          >
            {removingBackground ? <ActivityIndicator color={colors.primary} size="small" /> : null}
            <Text style={styles.processingButtonText}>{removingBackground ? "Entfernt Hintergrund..." : "Hintergrund entfernen"}</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.processingButton, (!imageBase64 || busy) ? styles.disabled : null, pressed ? styles.pressed : null]}
            onPress={() => optimizeAndFillWithAi()}
            disabled={!imageBase64 || busy}
          >
            {(removingBackground || analyzing) ? <ActivityIndicator color={colors.primary} size="small" /> : null}
            <Text style={styles.processingButtonText}>Freistellen + ausfüllen</Text>
          </Pressable>
        </View>

        <Field label="Name" value={name} onChangeText={setName} placeholder="z.B. Weißes Leinenhemd" />
        <Field label="Farbe" value={color} onChangeText={setColor} placeholder="z.B. Weiß" />
        <Text style={styles.label}>Saison</Text>
        <View style={styles.wrap}>
          {["Frühling", "Sommer", "Herbst", "Winter", "Ganzjährig"].map((entry) => (
            <Chip
              key={entry}
              label={entry}
              active={hasToken(season, entry)}
              onPress={() => {
                setSeason(toggleToken(season, entry));
                setMessageTone("info");
                setMessage(`${entry} wurde umgeschaltet.`);
              }}
            />
          ))}
        </View>
        <Field label="Saison frei bearbeiten" value={season} onChangeText={setSeason} placeholder="z.B. Sommer, Frühling" />
        <Field label="Anlass" value={occasion} onChangeText={setOccasion} placeholder="z.B. Alltag, Date, Büro" />
        <Field label="Notizen" value={notes} onChangeText={setNotes} placeholder="Passform, Material, Kombi-Ideen" multiline />

        <Text style={styles.label}>Kategorie</Text>
        <View style={styles.wrap}>
          {outfitCategories.map((entry) => (
            <Chip
              key={entry}
              label={entry}
              active={category === entry}
              onPress={() => {
                setCategory(entry);
                setMessageTone("info");
                setMessage(`Kategorie auf ${entry} gesetzt.`);
              }}
            />
          ))}
        </View>

        <FeedbackBanner message={message} loading={busy} tone={messageTone} />

        <Pressable
          style={({ pressed }) => [styles.saveButton, saving ? styles.disabled : null, pressed ? styles.pressed : null]}
          onPress={saveItem}
          disabled={busy}
        >
          {saving ? <ActivityIndicator color={colors.surface} size="small" /> : null}
          <Text style={styles.saveText}>{saving ? "Speichert..." : "Speichern"}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

type FieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  multiline?: boolean;
};

function Field({ label, value, onChangeText, placeholder, multiline }: FieldProps) {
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

function hasToken(value: string, token: string) {
  return value
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .includes(token.toLowerCase());
}

function toggleToken(value: string, token: string) {
  const tokens = value
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
  const exists = tokens.some((entry) => entry.toLowerCase() === token.toLowerCase());
  const nextTokens = exists ? tokens.filter((entry) => entry.toLowerCase() !== token.toLowerCase()) : [...tokens, token];
  return nextTokens.join(", ");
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
  photoButton: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    height: 220,
    justifyContent: "center",
    overflow: "hidden"
  },
  photo: {
    height: "100%",
    width: "100%"
  },
  previewOverlay: {
    alignItems: "center",
    backgroundColor: "rgba(36, 31, 26, 0.72)",
    flex: 1,
    justifyContent: "center",
    padding: spacing.md
  },
  previewPanel: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    maxHeight: "88%",
    overflow: "hidden",
    padding: spacing.md,
    width: "100%"
  },
  previewHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: spacing.md
  },
  previewTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900"
  },
  previewCloseButton: {
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs
  },
  previewCloseText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: "900"
  },
  previewImage: {
    backgroundColor: "#FFFFFF",
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    height: 520,
    width: "100%"
  },
  photoText: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: "800"
  },
  photoActions: {
    flexDirection: "row",
    gap: spacing.sm
  },
  processingActions: {
    gap: spacing.sm
  },
  secondaryButton: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.xs,
    minHeight: 46,
    justifyContent: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm
  },
  splitButton: {
    flex: 1
  },
  secondaryButtonText: {
    color: colors.primary,
    flexShrink: 1,
    fontSize: 15,
    fontWeight: "900",
    textAlign: "center"
  },
  processingButton: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "center",
    minHeight: 54,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm
  },
  processingButtonText: {
    color: colors.primary,
    flexShrink: 1,
    fontSize: 16,
    fontWeight: "900",
    lineHeight: 20,
    textAlign: "center"
  },
  loadingInline: {
    alignItems: "center",
    gap: spacing.sm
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
    minHeight: 46,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm
  },
  multiline: {
    minHeight: 92,
    textAlignVertical: "top"
  },
  wrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm
  },
  saveButton: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 8,
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: 50,
    justifyContent: "center"
  },
  aiButton: {
    alignItems: "center",
    backgroundColor: colors.accent,
    borderRadius: 8,
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: 46,
    justifyContent: "center"
  },
  aiButtonText: {
    color: colors.surface,
    fontSize: 15,
    fontWeight: "900"
  },
  disabled: {
    opacity: 0.6
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.99 }]
  },
  saveText: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: "900"
  }
});
