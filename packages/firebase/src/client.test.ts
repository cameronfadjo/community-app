import { afterEach, describe, expect, it, vi } from 'vitest';
import { deleteApp, getApps } from 'firebase/app';
import * as firebaseAuth from 'firebase/auth';
import type { Persistence } from 'firebase/auth';
import { createFirebaseClient } from './client';

/** The part of AsyncStorage that Firebase uses. */
interface PhoneStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

// Only Firebase's build for phones has this, and the types this package is
// checked against are the ones for browsers.
const { getReactNativePersistence } = firebaseAuth as unknown as {
  getReactNativePersistence(storage: PhoneStorage): Persistence;
};

const config = {
  apiKey: 'test-api-key',
  authDomain: 'test.firebaseapp.com',
  projectId: 'test-project',
  appId: '1:1:web:1',
};

/** Stands in for the phone's storage, which outlives the app being closed. */
const phoneStorage = (saved: Record<string, string> = {}): PhoneStorage => {
  const items = new Map(Object.entries(saved));
  return {
    getItem: async (key) => items.get(key) ?? null,
    setItem: async (key, value) => {
      items.set(key, value);
    },
    removeItem: async (key) => {
      items.delete(key);
    },
  };
};

/** What Firebase leaves in storage once someone has signed in. */
const savedSignIn = (uid: string): Record<string, string> => ({
  [`firebase:authUser:${config.apiKey}:[DEFAULT]`]: JSON.stringify({
    uid,
    email: 'someone@example.com',
    emailVerified: true,
    isAnonymous: false,
    providerData: [],
    stsTokenManager: {
      refreshToken: 'refresh-token',
      accessToken: 'access-token',
      expirationTime: Date.now() + 60 * 60 * 1000,
    },
    createdAt: '1700000000000',
    lastLoginAt: '1700000000000',
    apiKey: config.apiKey,
    appName: '[DEFAULT]',
  }),
});

/** Closing the app: everything held in memory goes, the storage stays. */
const closeTheApp = async () => {
  await Promise.all(getApps().map((app) => deleteApp(app)));
};

describe('createFirebaseClient', () => {
  afterEach(async () => {
    await closeTheApp();
    vi.unstubAllGlobals();
  });

  it('still has someone signed in when the app opens again', async () => {
    // No connection, so nothing but the storage can say who is signed in
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Network request failed')));
    const storage = phoneStorage(savedSignIn('person-1'));

    const { auth } = createFirebaseClient(config, {
      authPersistence: getReactNativePersistence(storage),
    });
    await auth.authStateReady();

    expect(auth.currentUser?.uid).toBe('person-1');
  });

  it('has nobody signed in when the storage holds no sign-in', async () => {
    const { auth } = createFirebaseClient(config, {
      authPersistence: getReactNativePersistence(phoneStorage()),
    });
    await auth.authStateReady();

    expect(auth.currentUser).toBeNull();
  });

  it('hands back the same sign-in when it is set up a second time', async () => {
    const storage = phoneStorage();
    const first = createFirebaseClient(config, {
      authPersistence: getReactNativePersistence(storage),
    });

    // A code reload on a phone runs the setup again, with a new storage wrapper
    const second = createFirebaseClient(config, {
      authPersistence: getReactNativePersistence(storage),
    });

    expect(second.auth).toBe(first.auth);
  });

  it('works without any storage, as the dashboards use it', async () => {
    const { auth } = createFirebaseClient(config);
    await auth.authStateReady();

    expect(auth.currentUser).toBeNull();
  });
});
