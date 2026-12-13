import { Platform, TurboModuleRegistry } from 'react-native';
import { GoogleAuthProvider, signInWithCredential, UserCredential } from 'firebase/auth';
import { getAuthErrorMessage } from '@community/firebase';
import { canOfferGoogleSignIn } from '@community/types';
import { appleSignInAvailable } from './appleSignIn';
import { auth } from './config';

/**
 * Google sign-in for the phone app.
 * Google's own screen picks the account and hands back a token, which
 * Firebase then accepts as the sign-in. The browser uses `googleSignIn.ts`.
 *
 * Needs a development or store build, and the client IDs in the environment.
 * See "Sign in options" in `docs/STORE_LAUNCH.md`.
 */

type GoogleSignInLibrary = typeof import('@react-native-google-signin/google-signin');

const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim();
const IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim();

/** True when "Continue with Google" will work in this copy of the app */
export const googleSignInAvailable = canOfferGoogleSignIn({
  platform: Platform.OS,
  // Expo Go has no Google sign-in library built in
  libraryInstalled: TurboModuleRegistry.get('RNGoogleSignin') != null,
  webClientId: WEB_CLIENT_ID,
  iosClientId: IOS_CLIENT_ID,
  // On an iPhone, Apple's rule is that Google is never offered on its own
  appleOffered: appleSignInAvailable,
});

let configured = false;

/**
 * Loaded on first use, not at the top of the file: the library stops the
 * whole app from opening when it isn't built in, as in Expo Go.
 */
const loadGoogleSignIn = (): GoogleSignInLibrary => {
  const library: GoogleSignInLibrary = require('@react-native-google-signin/google-signin');
  if (!configured) {
    library.GoogleSignin.configure({
      webClientId: WEB_CLIENT_ID,
      iosClientId: IOS_CLIENT_ID,
    });
    configured = true;
  }
  return library;
};

/**
 * Sign in with Google.
 * Resolves with null when the person backs out, which is not an error.
 */
export const signInWithGoogle = async (): Promise<UserCredential | null> => {
  if (!googleSignInAvailable) {
    throw new Error("Google sign-in isn't set up in this copy of the app. Use your email instead.");
  }

  const { GoogleSignin, isErrorWithCode, isSuccessResponse, statusCodes } = loadGoogleSignIn();

  let idToken: string | null;
  try {
    // Android only; on an iPhone this is always fine
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });

    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) {
      return null;
    }
    idToken = response.data.idToken;
  } catch (error: any) {
    if (isErrorWithCode(error)) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED || error.code === statusCodes.IN_PROGRESS) {
        return null;
      }
      if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        throw new Error(
          'Google Play services is missing or out of date on this phone. Update it, or use your email instead.',
        );
      }
    }
    console.error('Error signing in with Google:', error);
    throw new Error("We couldn't sign you in with Google. Try again, or use your email instead.");
  }

  if (!idToken) {
    console.error('Google sign-in returned no ID token. Check the web client ID.');
    throw new Error("We couldn't sign you in with Google. Try again, or use your email instead.");
  }

  try {
    return await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
  } catch (error: any) {
    console.error('Error signing in with Google:', error);
    throw new Error(getAuthErrorMessage(error.code));
  }
};

/**
 * Forget the Google account chosen on this phone, so the next person to tap
 * "Continue with Google" is asked which account to use.
 */
export const signOutOfGoogle = async (): Promise<void> => {
  if (!googleSignInAvailable) return;
  try {
    await loadGoogleSignIn().GoogleSignin.signOut();
  } catch (error) {
    // Signing out of the app itself must not fail because of this
    console.error('Error signing out of Google:', error);
  }
};
