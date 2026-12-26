import { initializeApp, getApps, type FirebaseApp, type FirebaseOptions } from 'firebase/app';
import { getAuth, initializeAuth, type Auth, type Persistence } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import { getFunctions, type Functions } from 'firebase/functions';

export interface FirebaseClient {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  storage: FirebaseStorage;
  functions: Functions;
}

export interface FirebaseClientOptions {
  /**
   * Where to keep the sign-in so it outlives the app being closed.
   *
   * A browser needs nothing here: Firebase keeps the sign-in by itself. A
   * phone has to be handed its storage, or the sign-in is held in memory and
   * lost each time the app closes.
   */
  authPersistence?: Persistence;
}

/**
 * Initialize Firebase and return the core service instances.
 *
 * Each app reads its own env vars (Expo's `EXPO_PUBLIC_*` or Next.js's
 * `NEXT_PUBLIC_*`) and passes the resulting config here. The factory is
 * idempotent — if a Firebase app is already initialized, it reuses it
 * (important for Next.js HMR and React Native fast refresh).
 *
 * The phone app also passes `authPersistence`, so people stay signed in.
 *
 * @example
 * ```ts
 * // apps/admin-dashboard/lib/firebase/config.ts
 * import { createFirebaseClient } from '@community/firebase';
 *
 * const { auth, db } = createFirebaseClient({
 *   apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
 *   // ...
 * });
 * export { auth, db };
 * ```
 */
export function createFirebaseClient(
  config: FirebaseOptions,
  options: FirebaseClientOptions = {},
): FirebaseClient {
  const existing = getApps();
  const firstTime = existing.length === 0;
  const app = firstTime ? initializeApp(config) : existing[0]!;

  // The storage can only be handed over once. When the setup runs again, as it
  // does on a code reload, `getAuth` returns the sign-in already set up.
  const auth =
    firstTime && options.authPersistence
      ? initializeAuth(app, { persistence: options.authPersistence })
      : getAuth(app);

  return {
    app,
    auth,
    db: getFirestore(app),
    storage: getStorage(app),
    functions: getFunctions(app),
  };
}
