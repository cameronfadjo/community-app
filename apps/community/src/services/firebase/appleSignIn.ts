import { UserCredential } from 'firebase/auth';

/**
 * Sign in with Apple is offered in the iPhone app only, where
 * `appleSignIn.ios.ts` takes the place of this file.
 */

/** True when the Apple button will work here. It never does off an iPhone. */
export const appleSignInAvailable = false;

export const signInWithApple = async (): Promise<UserCredential | null> => {
  throw new Error('Sign in with Apple is only in the iPhone app. Use your email instead.');
};
