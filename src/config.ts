export const config = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "",
  openAiApiKey: process.env.EXPO_PUBLIC_OPENAI_API_KEY ?? "",
  openAiModel: process.env.EXPO_PUBLIC_OPENAI_MODEL ?? "gpt-4.1-mini",
  openAiImageModel: process.env.EXPO_PUBLIC_OPENAI_IMAGE_MODEL ?? "gpt-image-1",
  wardrobeOwnerId: process.env.EXPO_PUBLIC_WARDROBE_OWNER_ID ?? "00000000-0000-0000-0000-000000000001"
};

export function getMissingConfig() {
  const missing: string[] = [];

  if (!config.supabaseUrl) missing.push("EXPO_PUBLIC_SUPABASE_URL");
  if (!config.supabaseAnonKey) missing.push("EXPO_PUBLIC_SUPABASE_ANON_KEY");
  if (!config.openAiApiKey) missing.push("EXPO_PUBLIC_OPENAI_API_KEY");

  return missing;
}
