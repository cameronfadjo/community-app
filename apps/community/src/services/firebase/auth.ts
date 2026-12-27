import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
  User as FirebaseUser,
  UserCredential,
} from 'firebase/auth';
import { httpsCallable } from 'firebase/functions';
import { getAuthErrorMessage } from '@community/firebase';
import { appleLinkWasLeft } from '@community/types';
import { auth, functions } from './config';
import { confirmWithAppleToDelete } from './appleSignIn';
import { signOutOfGoogle } from './googleSignIn';

// Each differs between the browser, an iPhone, and an Android phone
export { signInWithApple, willConfirmWithAppleToDelete } from './appleSignIn';
export { signInWithGoogle } from './googleSignIn';

/**
 * Register a new user with email and password
 */
export const registerWithEmail = async (
  email: string,
  password: string,
  displayName: string
): Promise<UserCredential> => {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);

    // Update user profile with display name
    if (userCredential.user) {
      await updateProfile(userCredential.user, { displayName });

      // Send email verification
      await sendEmailVerification(userCredential.user);
    }

    return userCredential;
  } catch (error: any) {
    console.error('Error registering user:', error);
    throw new Error(getAuthErrorMessage(error.code));
  }
};

/**
 * Sign in with email and password
 */
export const signInWithEmail = async (
  email: string,
  password: string
): Promise<UserCredential> => {
  try {
    return await signInWithEmailAndPassword(auth, email, password);
  } catch (error: any) {
    console.error('Error signing in:', error);
    throw new Error(getAuthErrorMessage(error.code));
  }
};

/**
 * Sign out the current user
 */
export const signOut = async (): Promise<void> => {
  try {
    await firebaseSignOut(auth);
    await signOutOfGoogle();
  } catch (error: any) {
    console.error('Error signing out:', error);
    throw new Error('Failed to sign out');
  }
};

/**
 * Send password reset email
 */
export const resetPassword = async (email: string): Promise<void> => {
  try {
    await sendPasswordResetEmail(auth, email);
  } catch (error: any) {
    console.error('Error sending password reset email:', error);
    throw new Error(getAuthErrorMessage(error.code));
  }
};

/**
 * `deleted`: the account is gone.
 * `deleted_apple_link_left`: the account is gone, but this app is still in
 * the person's list of apps using Sign in with Apple, and they need to be
 * shown how to remove it.
 * `cancelled`: the person backed out of confirming with Apple. Nothing was deleted.
 */
export type DeleteAccountOutcome = 'deleted' | 'deleted_apple_link_left' | 'cancelled';

/**
 * Delete the current user's account and everything tied to it.
 * The removal runs on the server; this then clears the local sign-in.
 *
 * An account made with Apple is first confirmed with Apple, so the server
 * can end the link on Apple's side too.
 */
export const deleteAccount = async (): Promise<DeleteAccountOutcome> => {
  const providerIds = auth.currentUser?.providerData.map((provider) => provider.providerId) ?? [];

  const confirmation = await confirmWithAppleToDelete(providerIds);
  if (confirmation.status === 'cancelled') {
    return 'cancelled';
  }

  let appleLink: unknown;
  try {
    const callDelete = httpsCallable<
      { appleAuthorizationCode?: string },
      { success: boolean; appleLink?: string }
    >(functions, 'deleteMyAccount');
    const result = await callDelete(
      confirmation.status === 'confirmed'
        ? { appleAuthorizationCode: confirmation.authorizationCode }
        : {}
    );
    appleLink = result.data?.appleLink;
  } catch (error: any) {
    console.error('Error deleting account:', error);
    if (error.code === 'functions/failed-precondition') {
      throw new Error('Partner and admin accounts are closed by contacting us.');
    }
    throw new Error("We couldn't delete your account. Check your connection and try again.");
  }

  // The account no longer exists, so a failure here only means the
  // sign-in was already cleared
  await firebaseSignOut(auth).catch(() => undefined);
  await signOutOfGoogle();

  return appleLinkWasLeft({ providerIds, appleLink }) ? 'deleted_apple_link_left' : 'deleted';
};

/**
 * Send email verification to current user
 */
export const sendVerificationEmail = async (): Promise<void> => {
  try {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('No user is currently signed in');
    }
    await sendEmailVerification(user);
  } catch (error: any) {
    console.error('Error sending verification email:', error);
    throw new Error('Failed to send verification email');
  }
};

/**
 * Update user profile
 */
export const updateUserProfile = async (
  displayName?: string,
  photoURL?: string
): Promise<void> => {
  try {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('No user is currently signed in');
    }

    const updates: { displayName?: string; photoURL?: string } = {};
    if (displayName !== undefined) updates.displayName = displayName;
    if (photoURL !== undefined) updates.photoURL = photoURL;

    await updateProfile(user, updates);
  } catch (error: any) {
    console.error('Error updating profile:', error);
    throw new Error('Failed to update profile');
  }
};

/**
 * Get current user
 */
export const getCurrentUser = (): FirebaseUser | null => {
  return auth.currentUser;
};

// `getAuthErrorMessage` now lives in `@community/firebase`.
