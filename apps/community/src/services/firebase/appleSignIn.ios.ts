import { Platform } from 'react-native';
import { isRunningInExpoGo } from 'expo';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import { OAuthProvider, signInWithCredential, updateProfile, UserCredential } from 'firebase/auth';
import { getAuthErrorMessage } from '@community/firebase';
import { canOfferAppleSignIn, shouldConfirmWithAppleToDelete } from '@community/types';
import type { AppleDeleteConfirmation } from './appleSignIn.types';
import { auth } from './config';

/**
 * Sign in with Apple, for the iPhone app.
 * Apple's own sheet confirms who the person is and hands back a token,
 * which Firebase then accepts as the sign-in.
 *
 * Needs a development or store build, and Apple turned on as a sign-in
 * provider in Firebase. See "Sign in options" in `docs/STORE_LAUNCH.md`.
 */

const FAILED = "We couldn't sign you in with Apple. Try again, or use your email instead.";

/** True when the Apple button will work in this copy of the app */
export const appleSignInAvailable = canOfferAppleSignIn({
  platform: Platform.OS,
  switchedOn: process.env.EXPO_PUBLIC_APPLE_SIGN_IN_ENABLED?.trim() === 'true',
  inExpoGo: isRunningInExpoGo(),
});

/**
 * Sign in with Apple.
 * Resolves with null when the person backs out, which is not an error.
 */
export const signInWithApple = async (): Promise<UserCredential | null> => {
  if (!appleSignInAvailable) {
    throw new Error(
      "Sign in with Apple isn't set up in this copy of the app. Use your email instead.",
    );
  }

  // A one-time code ties Apple's answer to this request. Apple is sent a
  // scrambled copy; Firebase is given the original and checks they match.
  const rawNonce = Crypto.randomUUID();
  const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);

  let apple: AppleAuthentication.AppleAuthenticationCredential;
  try {
    apple = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: hashedNonce,
    });
  } catch (error: any) {
    if (error?.code === 'ERR_REQUEST_CANCELED') {
      return null;
    }
    console.error('Error signing in with Apple:', error);
    throw new Error(FAILED);
  }

  if (!apple.identityToken) {
    console.error('Apple sign-in returned no identity token.');
    throw new Error(FAILED);
  }

  try {
    const credential = new OAuthProvider('apple.com').credential({
      idToken: apple.identityToken,
      rawNonce,
    });
    const result = await signInWithCredential(auth, credential);

    // Apple gives the name once, the first time, and not inside the token,
    // so it is kept on the account here
    const name = [apple.fullName?.givenName, apple.fullName?.familyName].filter(Boolean).join(' ');
    if (name && !result.user.displayName) {
      await updateProfile(result.user, { displayName: name });
    }

    return result;
  } catch (error: any) {
    console.error('Error signing in with Apple:', error);
    throw new Error(getAuthErrorMessage(error.code));
  }
};

/** True when deleting this account will first ask the person to confirm with Apple */
export const willConfirmWithAppleToDelete = (providerIds: string[]): boolean =>
  shouldConfirmWithAppleToDelete({
    providerIds,
    platform: Platform.OS,
    inExpoGo: isRunningInExpoGo(),
  });

/**
 * Before deleting an account made with Apple, ask the person to confirm
 * with Apple once more. Apple answers with a one-time code, which the
 * server uses to end the link on Apple's side. Nothing new is asked of the
 * person: no name, no email.
 *
 * Never throws. If Apple's sheet fails, the deletion still goes ahead and
 * the person is shown how to remove the link by hand.
 */
export const confirmWithAppleToDelete = async (
  providerIds: string[],
): Promise<AppleDeleteConfirmation> => {
  if (!willConfirmWithAppleToDelete(providerIds)) {
    return { status: 'not_needed' };
  }

  try {
    const apple = await AppleAuthentication.signInAsync();
    return apple.authorizationCode
      ? { status: 'confirmed', authorizationCode: apple.authorizationCode }
      : { status: 'unavailable' };
  } catch (error: any) {
    if (error?.code === 'ERR_REQUEST_CANCELED') {
      return { status: 'cancelled' };
    }
    console.error('Error confirming with Apple before deleting:', error);
    return { status: 'unavailable' };
  }
};
