import type { Persistence } from 'firebase/auth';

/**
 * Where the sign-in is kept between visits.
 *
 * In a browser Firebase keeps it by itself, so there is nothing to hand over.
 * Phones use `authPersistence.native.ts`.
 */
export const authPersistence: Persistence | undefined = undefined;
