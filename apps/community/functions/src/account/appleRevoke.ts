import { buildAppleClientSecret } from './appleClientSecret';

/**
 * Ends the link between a person's Apple account and this app when they
 * delete their account, so the app no longer shows in their list of apps
 * using Sign in with Apple. App Store Review Guideline 5.1.1(v) expects it.
 *
 * Firebase keeps nothing from Apple that could be used for this. So the
 * phone asks the person to confirm with Apple once more, which gives a
 * one-time code. Here the code is swapped for a token, and Apple is told
 * to end that token.
 *
 * Apple's guides: "Generate and validate tokens" and "Revoke tokens" in the
 * Sign in with Apple REST API, and technical note TN3194.
 */

const TOKEN_URL = 'https://appleid.apple.com/auth/token';
const REVOKE_URL = 'https://appleid.apple.com/auth/revoke';

export interface AppleSetup {
  teamId: string;
  keyId: string;
  clientId: string;
  privateKey: string;
}

/**
 * `none`: the account was not made with Apple.
 * `removed`: Apple confirmed the link is ended.
 * `left`: the link could not be ended, and the person has to remove it.
 */
export type AppleLinkOutcome = 'none' | 'removed' | 'left';

interface AppleResponse {
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}

export type AppleFetch = (
  url: string,
  init: { method: string; headers: Record<string, string>; body: string },
) => Promise<AppleResponse>;

/** The Apple settings, or null while any part is missing */
export const readAppleSetup = (
  raw: Partial<Record<keyof AppleSetup, string | undefined>>,
): AppleSetup | null => {
  const teamId = raw.teamId?.trim() ?? '';
  const keyId = raw.keyId?.trim() ?? '';
  const clientId = raw.clientId?.trim() ?? '';
  const privateKey = raw.privateKey?.trim() ?? '';

  // A deploy asks for the key even before there is one, so a stand-in may
  // have been typed. A real key file always carries this line.
  if (!teamId || !keyId || !clientId || !privateKey.includes('PRIVATE KEY')) {
    return null;
  }
  return { teamId, keyId, clientId, privateKey };
};

const post = (fetchImpl: AppleFetch, url: string, form: Record<string, string>) =>
  fetchImpl(url, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(form).toString(),
  });

/** Who Apple says the tokens belong to. Read from the middle part of its identity token. */
const readAppleUserId = (idToken: unknown): string | null => {
  if (typeof idToken !== 'string') return null;
  try {
    const claims = JSON.parse(
      Buffer.from(idToken.split('.')[1] ?? '', 'base64url').toString('utf8'),
    );
    return typeof claims?.sub === 'string' ? claims.sub : null;
  } catch {
    return null;
  }
};

export interface RemoveAppleLinkInput {
  /** The Apple ID the account was made with, or null if it was not made with Apple */
  appleUserId: string | null;
  /** The one-time code from the person confirming with Apple just now */
  authorizationCode?: string;
  setup: AppleSetup | null;
  fetchImpl: AppleFetch;
  nowMs: number;
  /** Told why the link was left. Carries nothing that identifies the person. */
  onProblem?: (reason: string) => void;
}

/**
 * Never throws: a deletion goes ahead whatever happens here, as Apple's
 * note says it must.
 */
export const removeAppleLink = async ({
  appleUserId,
  authorizationCode,
  setup,
  fetchImpl,
  nowMs,
  onProblem = () => undefined,
}: RemoveAppleLinkInput): Promise<AppleLinkOutcome> => {
  if (!appleUserId) return 'none';

  const code = authorizationCode?.trim();
  if (!code) {
    onProblem('no confirmation from Apple was sent');
    return 'left';
  }
  if (!setup) {
    onProblem('the Apple key is not set up');
    return 'left';
  }

  try {
    const clientSecret = buildAppleClientSecret({ ...setup, nowMs });

    const exchange = await post(fetchImpl, TOKEN_URL, {
      client_id: setup.clientId,
      client_secret: clientSecret,
      code,
      grant_type: 'authorization_code',
    });
    if (!exchange.ok) {
      onProblem(`Apple turned the code down (${exchange.status})`);
      return 'left';
    }

    const tokens = (await exchange.json()) as Record<string, unknown>;

    // The code comes from whichever Apple account is on the phone. Only
    // end the link if that is the account this sign-in was made with.
    if (readAppleUserId(tokens.id_token) !== appleUserId) {
      onProblem('the confirmation was for a different Apple account');
      return 'left';
    }

    const refreshToken = typeof tokens.refresh_token === 'string' ? tokens.refresh_token : '';
    const accessToken = typeof tokens.access_token === 'string' ? tokens.access_token : '';
    if (!refreshToken && !accessToken) {
      onProblem('Apple sent no token to end');
      return 'left';
    }

    const revoke = await post(fetchImpl, REVOKE_URL, {
      client_id: setup.clientId,
      client_secret: clientSecret,
      token: refreshToken || accessToken,
      token_type_hint: refreshToken ? 'refresh_token' : 'access_token',
    });
    if (!revoke.ok) {
      onProblem(`Apple turned the ending down (${revoke.status})`);
      return 'left';
    }

    return 'removed';
  } catch (error) {
    onProblem(error instanceof Error ? error.message : 'unknown error');
    return 'left';
  }
};
