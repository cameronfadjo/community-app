import { GoogleAuthProvider, signInWithPopup, UserCredential } from 'firebase/auth';
import { getAuthErrorMessage } from '@community/firebase';
import { auth } from './config';

/**
 * Google sign-in for the browser, which opens a popup.
 * Phones use `googleSignIn.native.ts` instead; the bundler picks the file.
 */

/** True when "Continue with Google" will work here. A browser needs no setup. */
export const googleSignInAvailable = true;

/**
 * Sign in with Google.
 * Resolves with null when the person backs out, which only a phone reports.
 */
export const signInWithGoogle = async (): Promise<UserCredential | null> => {
  try {
    const provider = new GoogleAuthProvider();
    provider.addScope('profile');
    provider.addScope('email');

    return await signInWithPopup(auth, provider);
  } catch (error: any) {
    console.error('Error signing in with Google:', error);
    throw new Error(getAuthErrorMessage(error.code));
  }
};

/** Forget the Google account chosen on this device. A browser keeps none. */
export const signOutOfGoogle = async (): Promise<void> => undefined;
