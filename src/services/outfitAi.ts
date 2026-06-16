import { config } from "../config";
import type { ClothingItem, GeneratedOutfit } from "../types";

type OpenAiStructuredOutput = {
  title: string;
  item_ids: string[];
  reasoning: string;
  occasion: string;
  season: string;
  confidence: number;
};

export type ClothingImageAnalysis = {
  name: string;
  category: ClothingItem["category"];
  color: string;
  season: string;
  occasion: string;
  notes: string;
};

type ImageEditResponse = {
  data?: Array<{ b64_json?: string }>;
  output?: Array<{ b64_json?: string; result?: string; content?: Array<{ b64_json?: string }> }>;
};

export async function generateOutfit(prompt: string, wardrobe: ClothingItem[]) {
  const availableItems = wardrobe.filter(
    (item) => item.availability === "verfuegbar" && item.category !== "Accessoire" && item.category !== "Sonstiges"
  );

  if (availableItems.length < 3) {
    throw new Error("Füge mindestens drei verfügbare Kleidungsstücke hinzu, damit die KI sinnvoll kombinieren kann.");
  }

  if (!config.openAiApiKey) {
    throw new Error("OpenAI API-Key fehlt. Setze EXPO_PUBLIC_OPENAI_API_KEY in deiner .env Datei.");
  }

  const compactWardrobe = availableItems.map((item) => ({
    id: item.id,
    name: item.name,
    category: item.category,
    color: item.color,
    season: item.season,
    occasion: item.occasion,
    notes: item.notes
  }));

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.openAiApiKey}`
    },
    body: JSON.stringify({
      model: config.openAiModel,
      input: [
        {
          role: "system",
          content:
            "Du bist eine persönliche Styling-Assistentin. Nutze ausschließlich Kleidungsstücke aus dem Kleiderschrank. Nutze keine Accessoires und keine Kategorie Sonstiges. Antworte nur als valides JSON ohne Markdown."
        },
        {
          role: "user",
          content: JSON.stringify({
            aufgabe:
              "Erstelle genau ein Outfit. Wähle 3 bis 6 item_ids aus Oberteil, Unterteil, Kleid, Jacke und Schuhe aus. Erfinde keine IDs und keine Kleidungsstücke.",
            wunsch: prompt,
            kleiderschrank: compactWardrobe,
            schema: {
              title: "string",
              item_ids: ["string"],
              reasoning: "string",
              occasion: "string",
              season: "string",
              confidence: "number zwischen 0 und 1"
            }
          })
        }
      ],
      text: {
        format: {
          type: "json_schema",
          name: "outfit_recommendation",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            properties: {
              title: { type: "string" },
              item_ids: {
                type: "array",
                minItems: 1,
                items: { type: "string" }
              },
              reasoning: { type: "string" },
              occasion: { type: "string" },
              season: { type: "string" },
              confidence: { type: "number" }
            },
            required: ["title", "item_ids", "reasoning", "occasion", "season", "confidence"]
          }
        }
      }
    })
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`OpenAI konnte kein Outfit erstellen (${response.status}). ${body.slice(0, 180)}`);
  }

  const payload = await response.json();
  const text = extractOutputText(payload);
  const parsed = JSON.parse(text) as OpenAiStructuredOutput;
  const validItemIds = new Set(availableItems.map((item) => item.id));
  const itemIds = parsed.item_ids.filter((id) => validItemIds.has(id));

  if (itemIds.length === 0) {
    throw new Error("Die KI hat kein Outfit mit vorhandenen Kleidungsstücken erstellt. Versuche einen konkreteren Wunsch.");
  }

  return {
    title: parsed.title,
    prompt,
    reasoning: parsed.reasoning,
    occasion: parsed.occasion,
    season: parsed.season,
    confidence: Math.max(0, Math.min(1, parsed.confidence)),
    item_ids: itemIds
  } satisfies GeneratedOutfit;
}

export async function analyzeClothingImage(imageBase64: string, mimeType = "image/jpeg") {
  if (!config.openAiApiKey) {
    throw new Error("OpenAI API-Key fehlt. Setze EXPO_PUBLIC_OPENAI_API_KEY in deiner .env Datei.");
  }

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.openAiApiKey}`
    },
    body: JSON.stringify({
      model: config.openAiModel,
      input: [
        {
          role: "system",
          content:
            "Du analysierst Kleidungsfotos für eine deutsche Kleiderschrank-App. Antworte nur als valides JSON ohne Markdown. Nutze korrekte deutsche Umlaute."
        },
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text:
                "Fülle Metadaten für dieses Kleidungsstück aus. Saison darf mehrere Werte enthalten, z.B. 'Sommer, Frühling'. Kategorie muss eine der erlaubten Kategorien sein."
            },
            {
              type: "input_image",
              image_url: `data:${mimeType};base64,${imageBase64}`
            }
          ]
        }
      ],
      text: {
        format: {
          type: "json_schema",
          name: "clothing_image_analysis",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            properties: {
              name: { type: "string" },
              category: {
                type: "string",
                enum: ["Oberteil", "Unterteil", "Kleid", "Schuhe", "Jacke", "Accessoire", "Sonstiges"]
              },
              color: { type: "string" },
              season: { type: "string" },
              occasion: { type: "string" },
              notes: { type: "string" }
            },
            required: ["name", "category", "color", "season", "occasion", "notes"]
          }
        }
      }
    })
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`OpenAI konnte das Foto nicht auswerten (${response.status}). ${body.slice(0, 180)}`);
  }

  const payload = await response.json();
  return JSON.parse(extractOutputText(payload)) as ClothingImageAnalysis;
}

export async function removeClothingBackground(imageUri: string, mimeType = "image/jpeg") {
  if (!config.openAiApiKey) {
    throw new Error("OpenAI API-Key fehlt. Setze EXPO_PUBLIC_OPENAI_API_KEY in deiner .env Datei.");
  }

  const formData = new FormData();
  formData.append("model", config.openAiImageModel);
  formData.append(
    "prompt",
    "Entferne den Hintergrund vollständig. Behalte nur das Kleidungsstück realistisch, sauber freigestellt und ohne Schattenreste. Keine neuen Gegenstände hinzufügen."
  );
  formData.append("background", "transparent");
  formData.append("output_format", "png");
  formData.append("quality", "low");
  formData.append("size", "1024x1024");
  formData.append("image", {
    uri: imageUri,
    name: `clothing-photo.${getUploadExtension(mimeType)}`,
    type: normalizeUploadMimeType(mimeType)
  } as unknown as Blob);

  const payload = await postOpenAiImageEdit(formData);
  const imageBase64 = extractImageBase64(payload);
  return {
    base64: imageBase64,
    uri: `data:image/png;base64,${imageBase64}`,
    mimeType: "image/png"
  };
}

function postOpenAiImageEdit(formData: FormData) {
  return new Promise<ImageEditResponse>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", "https://api.openai.com/v1/images/edits");
    request.setRequestHeader("Authorization", `Bearer ${config.openAiApiKey}`);
    request.onload = () => {
      const body = String(request.responseText ?? "");
      if (request.status < 200 || request.status >= 300) {
        reject(new Error(`OpenAI konnte den Hintergrund nicht entfernen (${request.status}). ${body.slice(0, 180)}`));
        return;
      }

      try {
        resolve(JSON.parse(body) as ImageEditResponse);
      } catch {
        reject(new Error("OpenAI Antwort für Hintergrundentfernung war kein gültiges JSON."));
      }
    };
    request.onerror = () => reject(new Error("Upload zur Hintergrundentfernung ist fehlgeschlagen."));
    request.ontimeout = () => reject(new Error("Hintergrundentfernung hat zu lange gedauert."));
    request.timeout = 60000;
    request.send(formData);
  });
}

function normalizeUploadMimeType(mimeType: string) {
  const lower = mimeType.toLowerCase();
  if (lower.includes("png")) return "image/png";
  if (lower.includes("webp")) return "image/webp";
  return "image/jpeg";
}

function getUploadExtension(mimeType: string) {
  const normalized = normalizeUploadMimeType(mimeType);
  if (normalized === "image/png") return "png";
  if (normalized === "image/webp") return "webp";
  return "jpg";
}

function extractOutputText(payload: unknown) {
  if (
    typeof payload === "object" &&
    payload !== null &&
    "output_text" in payload &&
    typeof payload.output_text === "string"
  ) {
    return payload.output_text;
  }

  const response = payload as {
    output?: Array<{ content?: Array<{ text?: string }> }>;
  };
  const text = response.output?.flatMap((entry) => entry.content ?? []).find((entry) => entry.text)?.text;

  if (!text) throw new Error("OpenAI Antwort enthielt keinen lesbaren Outfit-Text.");
  return text;
}

function extractImageBase64(payload: ImageEditResponse) {
  const fromData = payload.data?.find((entry) => entry.b64_json)?.b64_json;
  if (fromData) return fromData;

  const fromOutput = payload.output?.find((entry) => entry.b64_json || entry.result)?.b64_json ?? payload.output?.find((entry) => entry.result)?.result;
  if (fromOutput) return fromOutput;

  const fromContent = payload.output?.flatMap((entry) => entry.content ?? []).find((entry) => entry.b64_json)?.b64_json;
  if (fromContent) return fromContent;

  throw new Error("OpenAI Antwort enthielt kein freigestelltes Bild.");
}
