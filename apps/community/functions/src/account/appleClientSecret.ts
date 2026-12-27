import { createPrivateKey, sign } from 'node:crypto';

/**
 * The signed note that proves to Apple a request comes from this app's
 * developer account. Apple calls it a client secret.
 *
 * Apple's guide: "Creating a client secret" in its developer documentation.
 */

export interface AppleClientSecretInput {
  /** The 10-character Team ID of the Apple developer account */
  teamId: string;
  /** The 10-character ID of the Sign in with Apple key */
  keyId: string;
  /** The app's bundle identifier, which is what an iPhone app signs in as */
  clientId: string;
  /** The contents of the `.p8` key file downloaded from Apple */
  privateKey: string;
  nowMs: number;
}

// Apple allows up to six months. Each one is made, used and thrown away
// inside one request, so minutes are plenty.
const LIFETIME_SECONDS = 300;

const AUDIENCE = 'https://appleid.apple.com';

const encode = (value: object): string => Buffer.from(JSON.stringify(value)).toString('base64url');

export const buildAppleClientSecret = ({
  teamId,
  keyId,
  clientId,
  privateKey,
  nowMs,
}: AppleClientSecretInput): string => {
  const issuedAt = Math.floor(nowMs / 1000);
  const unsigned = [
    encode({ alg: 'ES256', kid: keyId }),
    encode({
      iss: teamId,
      iat: issuedAt,
      exp: issuedAt + LIFETIME_SECONDS,
      aud: AUDIENCE,
      sub: clientId,
    }),
  ].join('.');

  // Apple expects the signature as two plain numbers side by side, which
  // is what `ieee-p1363` asks for
  const signature = sign('sha256', Buffer.from(unsigned), {
    key: createPrivateKey(privateKey),
    dsaEncoding: 'ieee-p1363',
  });

  return `${unsigned}.${signature.toString('base64url')}`;
};
