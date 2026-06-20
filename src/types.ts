export type ClothingCategory =
  | "Oberteil"
  | "Unterteil"
  | "Kleid"
  | "Schuhe"
  | "Jacke"
  | "Accessoire"
  | "Sonstiges";

export type ClothingItem = {
  id: string;
  owner_id?: string;
  created_at?: string;
  name: string;
  category: ClothingCategory;
  color: string;
  season: string;
  occasion: string;
  notes: string | null;
  image_url: string | null;
};

export type Outfit = {
  id: string;
  owner_id?: string;
  created_at?: string;
  title: string;
  prompt: string;
  reasoning: string;
  occasion: string;
  season: string;
  confidence: number;
  item_ids: string[];
  is_favorite: boolean;
};

export type GeneratedOutfit = Omit<Outfit, "id" | "owner_id" | "created_at" | "is_favorite">;

export type WornOutfit = {
  id: string;
  owner_id?: string;
  created_at?: string;
  worn_date: string;
  title: string;
  prompt: string;
  reasoning: string;
  occasion: string;
  season: string;
  confidence: number;
  item_ids: string[];
};

export type TravelPackingList = {
  id: string;
  owner_id?: string;
  created_at?: string;
  title: string;
  trip_prompt: string;
  destination: string;
  days: number;
  season: string;
  item_ids: string[];
  missing_items: string[];
  notes: string;
};

export type GeneratedPackingList = Omit<TravelPackingList, "id" | "owner_id" | "created_at">;

export type WeatherSnapshot = {
  latitude: number;
  longitude: number;
  temperature: number;
  apparentTemperature: number;
  rain: number;
  rainChance: number;
  weatherCode: number;
  windSpeed: number;
  eveningTemperature: number | null;
  generatedAt: string;
  hints: string[];
  summary: string;
};

export type WeatherOutfitContext = {
  snapshot?: WeatherSnapshot;
  prompt: string;
  hints: string[];
  fallback: boolean;
};

export type DailyOutfitCacheEntry = {
  date: string;
  ownerId: string;
  outfit: GeneratedOutfit;
  prompt: string;
  weather?: WeatherSnapshot;
  excludedItemIds?: string[];
  createdAt: string;
};

export const categories: ClothingCategory[] = [
  "Oberteil",
  "Unterteil",
  "Kleid",
  "Schuhe",
  "Jacke",
  "Accessoire",
  "Sonstiges"
];

export const outfitCategories: ClothingCategory[] = ["Oberteil", "Unterteil", "Kleid", "Schuhe", "Jacke"];
