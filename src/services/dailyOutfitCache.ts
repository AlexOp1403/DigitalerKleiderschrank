import AsyncStorage from "@react-native-async-storage/async-storage";

import { config } from "../config";
import type { DailyOutfitCacheEntry } from "../types";

export async function loadDailyOutfit(date = new Date()) {
  const value = await AsyncStorage.getItem(getDailyOutfitCacheKey(date));
  return value ? (JSON.parse(value) as DailyOutfitCacheEntry) : null;
}

export async function saveDailyOutfit(entry: DailyOutfitCacheEntry, date = new Date()) {
  await AsyncStorage.setItem(getDailyOutfitCacheKey(date), JSON.stringify(entry));
}

export async function clearDailyOutfit(date = new Date()) {
  await AsyncStorage.removeItem(getDailyOutfitCacheKey(date));
}

export function getTodayKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getDailyOutfitCacheKey(date: Date) {
  return `@digitaler-kleiderschrank:daily-outfit:${config.wardrobeOwnerId}:${getTodayKey(date)}`;
}
