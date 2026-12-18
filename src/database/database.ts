import * as SQLite from 'expo-sqlite';
import * as SecureStore from 'expo-secure-store';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import * as schema from './schema';
import { generateUuid } from '@/utils/uuid';

const DB_NAME = 'shukuchi.db';
const LOCAL_PROFILE_KEY = 'shukuchi_local_profile_id';

// Optional SQLCipher native build hook:
// When building with a custom dev client / EAS prebuild that includes SQLCipher,
// PRAGMA key can be applied here using a key stored in Expo SecureStore.
const expoDb = SQLite.openDatabaseSync(DB_NAME);

export const db = drizzle(expoDb, { schema });
export { expoDb };

/**
 * Ensures a persistent local profile UUID exists in SecureStore.
 * In Phase 5, this local profile ID maps to the authenticated user's account ID.
 */
export async function getOrCreateLocalProfileId(): Promise<string> {
  try {
    const existing = await SecureStore.getItemAsync(LOCAL_PROFILE_KEY);
    if (existing) return existing;
    const created = generateUuid();
    await SecureStore.setItemAsync(LOCAL_PROFILE_KEY, created);
    return created;
  } catch {
    return 'local-default-user';
  }
}
