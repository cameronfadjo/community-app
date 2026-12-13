import { describe, expect, it } from 'vitest';
import { canOfferAppleSignIn, canOfferGoogleSignIn, isGoogleClientId } from './sign-in-options';

const WEB_ID = '1234-web.apps.googleusercontent.com';
const IOS_ID = '1234-ios.apps.googleusercontent.com';

describe('isGoogleClientId', () => {
  it('accepts a client ID from the Google project', () => {
    expect(isGoogleClientId(WEB_ID)).toBe(true);
    expect(isGoogleClientId(`  ${WEB_ID}  `)).toBe(true);
  });

  it('rejects a blank, a placeholder, and a bare ending', () => {
    expect(isGoogleClientId(undefined)).toBe(false);
    expect(isGoogleClientId('')).toBe(false);
    expect(isGoogleClientId('your_client_id_here')).toBe(false);
    expect(isGoogleClientId('.apps.googleusercontent.com')).toBe(false);
  });
});

describe('canOfferGoogleSignIn', () => {
  it('is always offered in a browser, which signs in with a popup', () => {
    expect(canOfferGoogleSignIn({ platform: 'web', libraryInstalled: false })).toBe(true);
  });

  it('is offered on Android once the web client ID is set', () => {
    expect(
      canOfferGoogleSignIn({ platform: 'android', libraryInstalled: true, webClientId: WEB_ID }),
    ).toBe(true);
    expect(canOfferGoogleSignIn({ platform: 'android', libraryInstalled: true })).toBe(false);
  });

  it('needs the iOS client ID as well on an iPhone', () => {
    const iphone = { platform: 'ios', libraryInstalled: true, appleOffered: true };
    expect(canOfferGoogleSignIn({ ...iphone, webClientId: WEB_ID, iosClientId: IOS_ID })).toBe(
      true,
    );
    expect(canOfferGoogleSignIn({ ...iphone, webClientId: WEB_ID })).toBe(false);
    expect(canOfferGoogleSignIn({ ...iphone, iosClientId: IOS_ID })).toBe(false);
  });

  it('is hidden on an iPhone unless Sign in with Apple is offered beside it', () => {
    const ready = {
      platform: 'ios',
      libraryInstalled: true,
      webClientId: WEB_ID,
      iosClientId: IOS_ID,
    };
    expect(canOfferGoogleSignIn({ ...ready, appleOffered: false })).toBe(false);
    expect(canOfferGoogleSignIn(ready)).toBe(false);
  });

  it('does not need Sign in with Apple on Android or in a browser', () => {
    expect(
      canOfferGoogleSignIn({
        platform: 'android',
        libraryInstalled: true,
        webClientId: WEB_ID,
        appleOffered: false,
      }),
    ).toBe(true);
    expect(
      canOfferGoogleSignIn({ platform: 'web', libraryInstalled: false, appleOffered: false }),
    ).toBe(true);
  });

  it('is hidden on a phone when the sign-in library is not built into the app', () => {
    expect(
      canOfferGoogleSignIn({
        platform: 'ios',
        libraryInstalled: false,
        webClientId: WEB_ID,
        iosClientId: IOS_ID,
      }),
    ).toBe(false);
    expect(
      canOfferGoogleSignIn({ platform: 'android', libraryInstalled: false, webClientId: WEB_ID }),
    ).toBe(false);
  });

  it('is hidden anywhere else', () => {
    expect(
      canOfferGoogleSignIn({
        platform: 'windows',
        libraryInstalled: true,
        webClientId: WEB_ID,
        iosClientId: IOS_ID,
      }),
    ).toBe(false);
  });
});

describe('canOfferAppleSignIn', () => {
  it('is offered on an iPhone once it has been switched on', () => {
    expect(canOfferAppleSignIn({ platform: 'ios', switchedOn: true, inExpoGo: false })).toBe(true);
  });

  it('is hidden until it has been switched on', () => {
    expect(canOfferAppleSignIn({ platform: 'ios', switchedOn: false, inExpoGo: false })).toBe(
      false,
    );
  });

  it('is hidden in Expo Go, where Apple signs people in to Expo Go and not this app', () => {
    expect(canOfferAppleSignIn({ platform: 'ios', switchedOn: true, inExpoGo: true })).toBe(false);
  });

  it('is hidden on Android and in a browser', () => {
    expect(canOfferAppleSignIn({ platform: 'android', switchedOn: true, inExpoGo: false })).toBe(
      false,
    );
    expect(canOfferAppleSignIn({ platform: 'web', switchedOn: true, inExpoGo: false })).toBe(false);
  });
});
