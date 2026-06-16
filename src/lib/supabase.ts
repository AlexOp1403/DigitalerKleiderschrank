import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";

import { config } from "../config";

const supabaseUrl = config.supabaseUrl || "https://missing-config.supabase.co";
const supabaseAnonKey = config.supabaseAnonKey || "missing-config";

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false
  }
});
