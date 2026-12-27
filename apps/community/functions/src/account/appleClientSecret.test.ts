import { generateKeyPairSync, verify } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { buildAppleClientSecret } from './appleClientSecret';

// A throwaway key of the kind Apple hands out, made fresh for each run
const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const PRIVATE_KEY = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();

const NOW_MS = 1_800_000_000_000;

const build = () =>
  buildAppleClientSecret({
    teamId: 'TEAM123456',
    keyId: 'KEY1234567',
    clientId: 'com.example.app',
    privateKey: PRIVATE_KEY,
    nowMs: NOW_MS,
  });

const decode = (part: string) => JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));

describe('buildAppleClientSecret', () => {
  it('names the signing method and the key Apple should check it with', () => {
    const [header] = build().split('.');
    expect(decode(header)).toEqual({ alg: 'ES256', kid: 'KEY1234567' });
  });

  it('says who is asking, for which app, and that it is meant for Apple', () => {
    const [, claims] = build().split('.');
    expect(decode(claims)).toMatchObject({
      iss: 'TEAM123456',
      sub: 'com.example.app',
      aud: 'https://appleid.apple.com',
    });
  });

  it('is good for five minutes, far inside the six months Apple allows', () => {
    const [, claims] = build().split('.');
    const { iat, exp } = decode(claims);
    expect(iat).toBe(NOW_MS / 1000);
    expect(exp - iat).toBe(300);
  });

  it('is signed so that the matching public key accepts it', () => {
    const [header, claims, signature] = build().split('.');
    const accepted = verify(
      'sha256',
      Buffer.from(`${header}.${claims}`),
      { key: publicKey, dsaEncoding: 'ieee-p1363' },
      Buffer.from(signature, 'base64url'),
    );
    expect(accepted).toBe(true);
    // The plain two-number form Apple expects, not the longer wrapped form
    expect(Buffer.from(signature, 'base64url')).toHaveLength(64);
  });
});
