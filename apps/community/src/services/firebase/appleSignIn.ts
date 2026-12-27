import { UserCredential } from 'firebase/auth';
import type { AppleDeleteConfirmation } from './appleSignIn.types';

/**
 * Sign in with Apple is offered in the iPhone app only, where
 * `appleSignIn.ios.ts` takes the place of this file.
 */

/** True when the Apple button will work here. It never does off an iPhone. */
export const appleSignInAvailable = false;

export const signInWithApple = async (): Promise<UserCredential | null> => {
  throw new Error('Sign in with Apple is only in the iPhone app. Use your email instead.');
};

/** True when deleting this account will first ask the person to confirm with Apple */
export const willConfirmWithAppleToDelete = (_providerIds: string[]): boolean => false;

/** Apple's sheet is only on an iPhone, so there is nothing to ask with here */
export const confirmWithAppleToDelete = async (
  _providerIds: string[],
): Promise<AppleDeleteConfirmation> => ({ status: 'not_needed' });
