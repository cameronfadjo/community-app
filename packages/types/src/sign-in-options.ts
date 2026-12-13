/**
 * When "Sign in with Apple" and "Continue with Google" can be offered, so
 * a screen never shows a button that can't work.
 *
 * A browser signs in to Google with a popup and needs nothing more. A phone
 * needs the Google sign-in library built into the app, and the client IDs
 * that the Google project hands out for it. Apple sign-in is for iPhone only.
 */

export interface AppleSignInSetup {
  /** `web`, `ios`, or `android` */
  platform: string;
  /** Apple sign-in is turned on in Firebase, and the app's settings say so */
  switchedOn: boolean;
  /** Running inside Expo Go, where Apple signs people in to Expo Go and not this app */
  inExpoGo: boolean;
}

/** True when the Apple button will work */
export const canOfferAppleSignIn = ({
  platform,
  switchedOn,
  inExpoGo,
}: AppleSignInSetup): boolean => platform === 'ios' && switchedOn && !inExpoGo;

const CLIENT_ID_ENDING = '.apps.googleusercontent.com';

/** True for a client ID copied from the Google project, false for a blank or a placeholder */
export const isGoogleClientId = (value: string | undefined): boolean => {
  const id = value?.trim() ?? '';
  return id.endsWith(CLIENT_ID_ENDING) && id.length > CLIENT_ID_ENDING.length;
};

export interface GoogleSignInSetup {
  /** `web`, `ios`, or `android` */
  platform: string;
  /** The Google sign-in library is built into this copy of the app. Expo Go has none. */
  libraryInstalled: boolean;
  /** The "Web client" ID. Phones pass it on so the sign-in is accepted by Firebase. */
  webClientId?: string;
  /** The iOS client ID. Only an iPhone needs it. */
  iosClientId?: string;
  /** Sign in with Apple is on the same screen. Only an iPhone needs it. */
  appleOffered?: boolean;
}

/** True when the Google button will work, and is allowed */
export const canOfferGoogleSignIn = ({
  platform,
  libraryInstalled,
  webClientId,
  iosClientId,
  appleOffered = false,
}: GoogleSignInSetup): boolean => {
  if (platform === 'web') return true;
  if (!libraryInstalled || !isGoogleClientId(webClientId)) return false;
  if (platform === 'android') return true;
  // App Store guideline 4.8: an iPhone app that offers Google must offer
  // Sign in with Apple, or an equal, beside it
  if (platform === 'ios') return isGoogleClientId(iosClientId) && appleOffered;
  return false;
};
