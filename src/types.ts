export type ClothingCategory =
  | "Oberteil"
  | "Unterteil"
  | "Kleid"
  | "Schuhe"
  | "Jacke"
  | "Accessoire"
  | "Sonstiges";

export type Availability = "verfuegbar" | "waesche" | "eingelagert" | "nicht_verfuegbar";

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
  availability: Availability;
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

export const availabilityOptions: Availability[] = [
  "verfuegbar",
  "waesche",
  "eingelagert",
  "nicht_verfuegbar"
];
