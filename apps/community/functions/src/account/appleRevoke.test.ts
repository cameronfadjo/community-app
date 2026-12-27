import { generateKeyPairSync } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { readAppleSetup, removeAppleLink } from './appleRevoke';

const PRIVATE_KEY = generateKeyPairSync('ec', { namedCurve: 'P-256' })
  .privateKey.export({ type: 'pkcs8', format: 'pem' })
  .toString()
  .trim();

const SETUP = {
  teamId: 'TEAM123456',
  keyId: 'KEY1234567',
  clientId: 'com.example.app',
  privateKey: PRIVATE_KEY,
};

const APPLE_PERSON = '001234.abcdef.5678';

// What Apple sends back with the tokens: who the code belonged to
const idTokenFor = (sub: string) =>
  ['e30', Buffer.from(JSON.stringify({ sub })).toString('base64url'), 'sig'].join('.');

interface Call {
  url: string;
  method: string;
  contentType: string;
  form: Record<string, string>;
}

type Reply = { status: number; body?: unknown } | Error;

/** Stands in for Apple, answering each request in turn and noting what was sent */
const fakeApple = (...replies: Reply[]) => {
  const calls: Call[] = [];
  const fetchImpl = async (
    url: string,
    init: { method: string; headers: Record<string, string>; body: string },
  ) => {
    calls.push({
      url,
      method: init.method,
      contentType: init.headers['content-type'],
      form: Object.fromEntries(new URLSearchParams(init.body)),
    });
    const reply = replies[calls.length - 1];
    if (!reply) throw new Error('Apple was asked more than expected');
    if (reply instanceof Error) throw reply;
    return {
      ok: reply.status >= 200 && reply.status < 300,
      status: reply.status,
      json: async () => reply.body,
    };
  };
  return { calls, fetchImpl };
};

const TOKENS = {
  access_token: 'access-1',
  refresh_token: 'refresh-1',
  id_token: idTokenFor(APPLE_PERSON),
};

const remove = (apple: ReturnType<typeof fakeApple>, overrides = {}) =>
  removeAppleLink({
    appleUserId: APPLE_PERSON,
    authorizationCode: 'code-1',
    setup: SETUP,
    fetchImpl: apple.fetchImpl,
    nowMs: 1_800_000_000_000,
    ...overrides,
  });

describe('readAppleSetup', () => {
  it('reads a full setup, trimming stray spaces', () => {
    expect(
      readAppleSetup({
        teamId: ' TEAM123456 ',
        keyId: 'KEY1234567\n',
        clientId: 'com.example.app',
        privateKey: `\n${PRIVATE_KEY}\n`,
      }),
    ).toEqual(SETUP);
  });

  it('is not set up while any part is blank', () => {
    expect(readAppleSetup({ ...SETUP, teamId: '' })).toBeNull();
    expect(readAppleSetup({ ...SETUP, keyId: '  ' })).toBeNull();
    expect(readAppleSetup({ ...SETUP, clientId: undefined })).toBeNull();
    expect(readAppleSetup({ ...SETUP, privateKey: undefined })).toBeNull();
  });

  it('is not set up while the key is a stand-in typed to get a deploy through', () => {
    expect(readAppleSetup({ ...SETUP, privateKey: 'not-set' })).toBeNull();
  });
});

describe('removeAppleLink', () => {
  it('has nothing to do for an account that was not made with Apple', async () => {
    const apple = fakeApple();
    expect(await remove(apple, { appleUserId: null })).toBe('none');
    expect(apple.calls).toHaveLength(0);
  });

  it('swaps the code for a token, then tells Apple to end that token', async () => {
    const apple = fakeApple({ status: 200, body: TOKENS }, { status: 200 });

    expect(await remove(apple)).toBe('removed');

    const [exchange, revoke] = apple.calls;
    expect(apple.calls).toHaveLength(2);

    expect(exchange.url).toBe('https://appleid.apple.com/auth/token');
    expect(exchange.method).toBe('POST');
    expect(exchange.contentType).toBe('application/x-www-form-urlencoded');
    expect(exchange.form).toMatchObject({
      client_id: 'com.example.app',
      code: 'code-1',
      grant_type: 'authorization_code',
    });
    // The phone app asked Apple without a return address, so none is sent here
    expect(exchange.form).not.toHaveProperty('redirect_uri');
    expect(exchange.form.client_secret.split('.')).toHaveLength(3);

    expect(revoke.url).toBe('https://appleid.apple.com/auth/revoke');
    expect(revoke.method).toBe('POST');
    expect(revoke.contentType).toBe('application/x-www-form-urlencoded');
    expect(revoke.form).toMatchObject({
      client_id: 'com.example.app',
      token: 'refresh-1',
      token_type_hint: 'refresh_token',
    });
    expect(revoke.form.client_secret.split('.')).toHaveLength(3);
  });

  it('ends the shorter-lived token when Apple sends no long-lived one', async () => {
    const apple = fakeApple(
      { status: 200, body: { ...TOKENS, refresh_token: undefined } },
      { status: 200 },
    );

    expect(await remove(apple)).toBe('removed');
    expect(apple.calls[1].form).toMatchObject({
      token: 'access-1',
      token_type_hint: 'access_token',
    });
  });

  it('leaves the link when the person did not confirm with Apple', async () => {
    const apple = fakeApple();
    expect(await remove(apple, { authorizationCode: undefined })).toBe('left');
    expect(await remove(apple, { authorizationCode: '   ' })).toBe('left');
    expect(apple.calls).toHaveLength(0);
  });

  it('leaves the link while the Apple key is not set up', async () => {
    const apple = fakeApple();
    expect(await remove(apple, { setup: null })).toBe('left');
    expect(apple.calls).toHaveLength(0);
  });

  it("never ends someone else's link: the code must belong to the account's own Apple ID", async () => {
    const apple = fakeApple({
      status: 200,
      body: { ...TOKENS, id_token: idTokenFor('someone.else') },
    });

    expect(await remove(apple)).toBe('left');
    expect(apple.calls).toHaveLength(1);
  });

  it('leaves the link when Apple does not say whose code it was', async () => {
    const missing = fakeApple({ status: 200, body: { ...TOKENS, id_token: undefined } });
    expect(await remove(missing)).toBe('left');
    expect(missing.calls).toHaveLength(1);

    const garbled = fakeApple({ status: 200, body: { ...TOKENS, id_token: 'not-a-token' } });
    expect(await remove(garbled)).toBe('left');
    expect(garbled.calls).toHaveLength(1);
  });

  it('leaves the link when Apple turns the code down', async () => {
    const apple = fakeApple({ status: 400, body: { error: 'invalid_grant' } });
    expect(await remove(apple)).toBe('left');
    expect(apple.calls).toHaveLength(1);
  });

  it('leaves the link when Apple turns the ending down', async () => {
    const apple = fakeApple(
      { status: 200, body: TOKENS },
      { status: 400, body: { error: 'invalid_client' } },
    );
    expect(await remove(apple)).toBe('left');
  });

  it('leaves the link, and does not throw, when Apple cannot be reached', async () => {
    const apple = fakeApple(new Error('socket hang up'));
    expect(await remove(apple)).toBe('left');
  });

  it('leaves the link, and does not throw, when the key cannot be used to sign', async () => {
    const apple = fakeApple();
    const brokenKey = '-----BEGIN PRIVATE KEY-----\nnot a key\n-----END PRIVATE KEY-----';
    expect(await remove(apple, { setup: { ...SETUP, privateKey: brokenKey } })).toBe('left');
    expect(apple.calls).toHaveLength(0);
  });
});
