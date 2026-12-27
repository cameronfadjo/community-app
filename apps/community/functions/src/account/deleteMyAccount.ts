import * as functions from 'firebase-functions/v1';
import * as admin from 'firebase-admin';
import { defineSecret } from 'firebase-functions/params';
import { readAppleSetup, removeAppleLink } from './appleRevoke';
import { isStorageNotSetUp } from './storageErrors';

// The contents of the Sign in with Apple key file. Kept in Secret Manager,
// never in the repo. The three IDs that go with it are not secret and come
// from `functions/.env`. See "Sign in with Apple" in `docs/STORE_LAUNCH.md`.
const APPLE_SIGN_IN_KEY = defineSecret('APPLE_SIGN_IN_KEY');

const APPLE_PROVIDER = 'apple.com';

// Collections holding records tied to one person by a `userId` field.
// Reviews and check-ins were removed from the app, but records from earlier
// versions may remain, so they are still cleared here.
const PERSONAL_COLLECTIONS = ['perkRedemptions', 'reviews', 'checkIns'];

// Firestore allows at most 500 writes in one batch
const BATCH_SIZE = 400;

const deleteWhereUserIs = async (collection: string, uid: string): Promise<number> => {
  const db = admin.firestore();
  let deleted = 0;

  // Repeat until nothing is left, in case there are more than one batch's worth
  for (;;) {
    const snapshot = await db
      .collection(collection)
      .where('userId', '==', uid)
      .limit(BATCH_SIZE)
      .get();
    if (snapshot.empty) {
      return deleted;
    }

    const batch = db.batch();
    snapshot.docs.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
    deleted += snapshot.size;
  }
};

const deleteUploadedFiles = async (uid: string): Promise<void> => {
  try {
    await admin
      .storage()
      .bucket()
      .deleteFiles({ prefix: `users/${uid}/` });
  } catch (error) {
    if (!isStorageNotSetUp(error)) {
      throw error;
    }
    functions.logger.info('File storage is not set up, so there are no files to remove');
  }
};

/** The Apple ID an account was made with, or null if it was not made with Apple */
const findAppleUserId = async (uid: string): Promise<string | null> => {
  const record = await admin.auth().getUser(uid);
  return (
    record.providerData.find((provider) => provider.providerId === APPLE_PROVIDER)?.uid ?? null
  );
};

/**
 * Cloud Function for someone to delete their own account
 * Callable function. Removes their records, their profile, their uploaded
 * photo, and finally their sign-in.
 *
 * Runs on the server so every record is removed together, and so it works
 * without asking the person to sign in again first.
 *
 * For an account made with Apple, the phone sends the one-time code from
 * the person confirming with Apple, and the link on Apple's side is ended
 * too. The answer says how that went (`appleLink`), so the app can tell the
 * person how to remove it by hand if it could not be done here.
 */
export const deleteMyAccount = functions
  .runWith({ secrets: [APPLE_SIGN_IN_KEY] })
  .https.onCall(async (data, context) => {
    if (!context.auth) {
      throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
    }

    const uid = context.auth.uid;
    const role = context.auth.token.role;

    // Partner and admin accounts own events and access, so they are closed by hand
    if (role === 'partner' || role === 'admin') {
      throw new functions.https.HttpsError(
        'failed-precondition',
        'Partner and admin accounts are closed by contacting support',
      );
    }

    try {
      // First, while the one-time code is fresh. It never stops the deletion.
      const authorizationCode = data?.appleAuthorizationCode;
      const appleLink = await removeAppleLink({
        appleUserId: await findAppleUserId(uid),
        authorizationCode: typeof authorizationCode === 'string' ? authorizationCode : undefined,
        setup: readAppleSetup({
          teamId: process.env.APPLE_TEAM_ID,
          keyId: process.env.APPLE_KEY_ID,
          clientId: process.env.APPLE_BUNDLE_ID,
          privateKey: APPLE_SIGN_IN_KEY.value(),
        }),
        fetchImpl: (url, init) => fetch(url, init),
        nowMs: Date.now(),
        onProblem: (reason) => functions.logger.warn('Apple link left in place', { reason }),
      });

      const counts: Record<string, number> = {};
      for (const collection of PERSONAL_COLLECTIONS) {
        counts[collection] = await deleteWhereUserIs(collection, uid);
      }

      await admin.firestore().collection('users').doc(uid).delete();
      await deleteUploadedFiles(uid);

      // Last, so a failure above can be retried while they can still sign in
      await admin.auth().deleteUser(uid);

      // Logs the counts only, nothing that identifies the person
      functions.logger.info('Account deleted', { counts, appleLink });

      return { success: true, appleLink };
    } catch (error) {
      functions.logger.error('Error deleting account:', error);
      throw new functions.https.HttpsError('internal', 'Failed to delete account');
    }
  });
