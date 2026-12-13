import AsyncStorage from '@react-native-async-storage/async-storage';
import * as firebaseAuth from 'firebase/auth';
import type { Persistence } from 'firebase/auth';

// Only Firebase's build for phones has this. Its types are the ones for
// browsers, which leave it out, so it is described here.
const { getReactNativePersistence } = firebaseAuth as unknown as {
  getReactNativePersistence(storage: typeof AsyncStorage): Persistence;
};

/**
 * Where the sign-in is kept between visits.
 *
 * On a phone Firebase has nowhere to keep it unless it is handed the phone's
 * storage. Without this, people are signed out each time the app closes.
 */
export const authPersistence: Persistence | undefined = getReactNativePersistence(AsyncStorage);
