/**
 * Adds to `app.json` the one setting that comes from the environment.
 *
 * An iPhone returns from Google's sign-in screen through an address made
 * from the iOS client ID, written back to front. It has to be built into
 * the app, so it is worked out here from the same value the app reads.
 * Android needs nothing built in. See "Sign in options" in
 * `docs/STORE_LAUNCH.md`.
 */
const CLIENT_ID_ENDING = '.apps.googleusercontent.com';

module.exports = ({ config }) => {
  const iosClientId = (process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? '').trim();

  // Not set yet: the app hides the Google button on an iPhone
  if (!iosClientId.endsWith(CLIENT_ID_ENDING) || iosClientId === CLIENT_ID_ENDING) {
    return config;
  }

  const iosUrlScheme = `com.googleusercontent.apps.${iosClientId.slice(0, -CLIENT_ID_ENDING.length)}`;

  return {
    ...config,
    plugins: [
      ...(config.plugins ?? []),
      ['@react-native-google-signin/google-signin', { iosUrlScheme }],
    ],
  };
};
