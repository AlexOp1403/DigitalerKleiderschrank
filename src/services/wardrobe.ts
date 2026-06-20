import { decode } from "base64-arraybuffer";

import { config } from "../config";
import { supabase } from "../lib/supabase";
import type { ClothingItem, GeneratedOutfit, GeneratedPackingList, Outfit, TravelPackingList, WornOutfit } from "../types";

const CLOTHING_BUCKET = "clothing-photos";

export async function fetchClothingItems() {
  const { data, error } = await supabase
    .from("clothing_items")
    .select("*")
    .eq("owner_id", config.wardrobeOwnerId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as ClothingItem[];
}

export async function createClothingItem(input: Omit<ClothingItem, "id" | "owner_id" | "created_at">) {
  const { data, error } = await supabase
    .from("clothing_items")
    .insert({ ...input, owner_id: config.wardrobeOwnerId })
    .select()
    .single();

  if (error) throw error;
  return data as ClothingItem;
}

export async function updateClothingItem(id: string, input: Partial<Omit<ClothingItem, "id" | "owner_id" | "created_at">>) {
  const { data, error } = await supabase
    .from("clothing_items")
    .update(input)
    .eq("owner_id", config.wardrobeOwnerId)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data as ClothingItem;
}

export async function deleteClothingItem(id: string) {
  const { error } = await supabase
    .from("clothing_items")
    .delete()
    .eq("owner_id", config.wardrobeOwnerId)
    .eq("id", id);

  if (error) throw error;
}

export async function uploadClothingPhoto(uri: string) {
  const response = await fetch(uri);
  const blob = await response.blob();
  const base64 = await blobToBase64(blob);
  const extension = getFileExtension(uri);
  const path = `${config.wardrobeOwnerId}/items/${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;

  const { error } = await supabase.storage
    .from(CLOTHING_BUCKET)
    .upload(path, decode(base64), {
      contentType: blob.type || `image/${extension}`,
      upsert: false
    });

  if (error) throw error;

  const { data } = supabase.storage.from(CLOTHING_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

export async function uploadClothingPhotoBase64(base64: string, extension = "png", contentType = "image/png") {
  const safeExtension = extension === "jpeg" ? "jpg" : extension;
  const path = `${config.wardrobeOwnerId}/items/${Date.now()}-${Math.random().toString(36).slice(2)}.${safeExtension}`;

  const { error } = await supabase.storage
    .from(CLOTHING_BUCKET)
    .upload(path, decode(base64), {
      contentType,
      upsert: false
    });

  if (error) throw error;

  const { data } = supabase.storage.from(CLOTHING_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

export async function fetchFavoriteOutfits() {
  const { data, error } = await supabase
    .from("outfits")
    .select("*")
    .eq("owner_id", config.wardrobeOwnerId)
    .eq("is_favorite", true)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as Outfit[];
}

export async function saveFavoriteOutfit(outfit: GeneratedOutfit) {
  const { data, error } = await supabase
    .from("outfits")
    .insert({ ...outfit, owner_id: config.wardrobeOwnerId, is_favorite: true })
    .select()
    .single();

  if (error) throw error;
  return data as Outfit;
}

export async function fetchOutfitCalendar(limit = 30) {
  const { data, error } = await supabase
    .from("outfit_calendar")
    .select("*")
    .eq("owner_id", config.wardrobeOwnerId)
    .order("worn_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data ?? []) as WornOutfit[];
}

export async function fetchRecentlyWornOutfits(days = 14) {
  const since = new Date();
  since.setDate(since.getDate() - days);

  const { data, error } = await supabase
    .from("outfit_calendar")
    .select("*")
    .eq("owner_id", config.wardrobeOwnerId)
    .gte("worn_date", formatDate(since))
    .order("worn_date", { ascending: false });

  if (error) throw error;
  return (data ?? []) as WornOutfit[];
}

export async function saveWornOutfit(outfit: GeneratedOutfit | Outfit, wornDate = formatDate(new Date())) {
  const { data, error } = await supabase
    .from("outfit_calendar")
    .insert({
      title: outfit.title,
      prompt: outfit.prompt,
      reasoning: outfit.reasoning,
      occasion: outfit.occasion,
      season: outfit.season,
      confidence: outfit.confidence,
      item_ids: outfit.item_ids,
      worn_date: wornDate,
      owner_id: config.wardrobeOwnerId
    })
    .select()
    .single();

  if (error) throw error;
  return data as WornOutfit;
}

export async function fetchTravelPackingLists(limit = 20) {
  const { data, error } = await supabase
    .from("travel_packing_lists")
    .select("*")
    .eq("owner_id", config.wardrobeOwnerId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data ?? []) as TravelPackingList[];
}

export async function saveTravelPackingList(list: GeneratedPackingList) {
  const { data, error } = await supabase
    .from("travel_packing_lists")
    .insert({ ...list, owner_id: config.wardrobeOwnerId })
    .select()
    .single();

  if (error) throw error;
  return data as TravelPackingList;
}

export function buildRecentlyWornPrompt(wornOutfits: WornOutfit[]) {
  const itemIds = [...new Set(wornOutfits.flatMap((entry) => entry.item_ids))];
  if (itemIds.length === 0) return "";

  return ` Vermeide nach Möglichkeit diese kürzlich getragenen item_ids, damit Looks nicht zu oft wiederholt werden: ${itemIds.join(", ")}.`;
}

function getFileExtension(uri: string) {
  const cleanUri = uri.split("?")[0] ?? uri;
  const extension = cleanUri.split(".").pop()?.toLowerCase();
  if (!extension || extension.length > 5) return "jpg";
  return extension === "jpeg" ? "jpg" : extension;
}

function blobToBase64(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Foto konnte nicht gelesen werden."));
    reader.onload = () => {
      const result = String(reader.result ?? "");
      resolve(result.split(",")[1] ?? "");
    };
    reader.readAsDataURL(blob);
  });
}

function formatDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
