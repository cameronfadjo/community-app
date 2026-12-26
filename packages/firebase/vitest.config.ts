import { createRequire } from 'node:module';
import path from 'node:path';
import { defineConfig } from 'vitest/config';

const require = createRequire(import.meta.url);

const firebaseDir = path.dirname(require.resolve('firebase/package.json'));
const authDir = path.dirname(
  createRequire(path.join(firebaseDir, 'package.json')).resolve('@firebase/auth/package.json'),
);

/** The build of one part of Firebase that a phone app is bundled with. */
const phoneBuild = (part: string) => path.join(firebaseDir, part, 'dist', 'index.cjs.js');

// Firebase ships a separate build of sign-in for phones, and it is the only one
// that can keep someone signed in there. Node would pick its own build, so the
// tests are pointed at the phone one, and at matching builds of the other parts.
export default defineConfig({
  resolve: {
    alias: {
      'firebase/auth': path.join(authDir, 'dist', 'rn', 'index.js'),
      'firebase/app': phoneBuild('app'),
      'firebase/firestore': phoneBuild('firestore'),
      'firebase/storage': phoneBuild('storage'),
      'firebase/functions': phoneBuild('functions'),
    },
  },
});
