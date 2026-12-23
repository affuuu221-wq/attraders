/**
 * Admin panel second-factor helpers:
 * - Salted PBKDF2-HMAC-SHA256 passcode hashing/verification via Web Crypto API
 * - Real device biometric (Face ID / Touch ID / Fingerprint / Windows Hello)
 *   via standard WebAuthn platform authenticator API.
 */

export const PBKDF2_ITERATIONS = 120_000;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.replace(/[^0-9a-f]/gi, '');
  const out = new Uint8Array(Math.floor(clean.length / 2));
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function bufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(b64url: string): Uint8Array {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(b64url.length / 4) * 4, '=');
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function generateSaltHex(): string {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  return bytesToHex(salt);
}

export async function hashPasscode(
  passcode: string,
  saltHex: string,
  iterations: number = PBKDF2_ITERATIONS
): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(passcode),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const saltBytes = hexToBytes(saltHex);
  const saltCopy = new ArrayBuffer(saltBytes.byteLength);
  new Uint8Array(saltCopy).set(saltBytes);
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: new Uint8Array(saltCopy),
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return bytesToHex(new Uint8Array(bits));
}

export async function verifyPasscode(
  passcode: string,
  saltHex: string,
  iterations: number,
  expectedHashHex: string
): Promise<boolean> {
  const derivedHex = await hashPasscode(passcode, saltHex, iterations);
  const a = hexToBytes(derivedHex);
  const b = hexToBytes(expectedHashHex);
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export function isWebAuthnSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    typeof navigator.credentials?.create === 'function' &&
    typeof navigator.credentials?.get === 'function'
  );
}

export async function isPlatformBiometricAvailable(): Promise<boolean> {
  if (
    !isWebAuthnSupported() ||
    typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable !== 'function'
  ) {
    return false;
  }
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

export interface BiometricResult {
  ok: boolean;
  credentialId?: string;
  error?: string;
  blockedByContext?: boolean;
}

export type BiometricKind = 'fingerprint' | 'face' | 'biometric';

function biometricLabel(kind: BiometricKind): string {
  if (kind === 'fingerprint') return 'Fingerprint';
  if (kind === 'face') return 'Face ID';
  return 'Face / Fingerprint';
}

export async function registerDeviceBiometric(
  adminEmail: string,
  kind: BiometricKind = 'biometric'
): Promise<BiometricResult> {
  const label = biometricLabel(kind);
  if (!isWebAuthnSupported()) {
    return {
      ok: false,
      blockedByContext: true,
      error: `This browser does not support passkey / ${label.toLowerCase()} registration. Please use an updated Chrome, Edge, Safari, or Firefox window.`,
    };
  }

  try {
    const challenge = new Uint8Array(32);
    crypto.getRandomValues(challenge);
    const userId = new TextEncoder()
      .encode(`${adminEmail.toLowerCase()}:${kind}`)
      .slice(0, 64);

    // Omit authenticatorAttachment so laptops can register via built-in biometrics
    // (Windows Hello / Touch ID / Face) OR a paired phone/tablet via QR code.
    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: {
          name: 'AT TRADERS Admin',
        },
        user: {
          id: userId,
          name: `${adminEmail} (${label})`,
          displayName: `AT TRADERS Admin — ${label}`,
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 }, // ES256
          { type: 'public-key', alg: -257 }, // RS256
        ],
        authenticatorSelection: {
          userVerification: 'required',
          residentKey: 'preferred',
        },
        timeout: 90_000,
      },
    })) as PublicKeyCredential | null;

    if (!credential) {
      return { ok: false, error: `${label} setup was cancelled.` };
    }
    return {
      ok: true,
      credentialId: bufferToBase64Url(credential.rawId),
    };
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    const msg = err instanceof Error ? err.message : String(err);
    const lower = msg.toLowerCase();
    const isIframeBlock =
      lower.includes('permission') ||
      lower.includes('publickey-credentials') ||
      lower.includes('iframe') ||
      lower.includes('feature') ||
      name === 'SecurityError';
    const isUnsupported = name === 'NotSupportedError';
    const blocked = isIframeBlock || isUnsupported;
    return {
      ok: false,
      blockedByContext: blocked,
      error: isIframeBlock
        ? `This preview frame blocked the ${label} prompt. Click "Open in New Tab" below to register ${label} directly on your laptop or via your phone.`
        : isUnsupported
        ? `This browser does not support ${label} passkeys here. Try opening in Chrome, Edge, or Safari on your laptop or phone.`
        : `${label} setup was cancelled or timed out. Click the button again to retry with Windows Hello / Touch ID or a phone QR passkey.`,
    };
  }
}

export async function verifyDeviceBiometric(
  credentialIds: string | string[],
  kind: BiometricKind = 'biometric'
): Promise<BiometricResult> {
  const label = biometricLabel(kind);
  if (!isWebAuthnSupported()) {
    return {
      ok: false,
      blockedByContext: true,
      error: `This browser does not support passkey / ${label.toLowerCase()} verification.`,
    };
  }

  const list = (Array.isArray(credentialIds) ? credentialIds : [credentialIds]).filter(
    (id): id is string => typeof id === 'string' && id.trim().length > 0
  );
  if (list.length === 0) {
    return { ok: false, error: `No ${label} passkey is registered yet.` };
  }

  try {
    const challenge = new Uint8Array(32);
    crypto.getRandomValues(challenge);
    const allowCredentials: PublicKeyCredentialDescriptor[] = list.map((b64) => {
      const rawIdBytes = base64UrlToBytes(b64);
      const idBuf = new ArrayBuffer(rawIdBytes.byteLength);
      new Uint8Array(idBuf).set(rawIdBytes);
      return {
        type: 'public-key',
        id: new Uint8Array(idBuf),
      };
    });

    const assertion = (await navigator.credentials.get({
      publicKey: {
        challenge,
        allowCredentials,
        userVerification: 'required',
        timeout: 90_000,
      },
    })) as PublicKeyCredential | null;

    if (!assertion) {
      return { ok: false, error: `${label} verification was cancelled.` };
    }
    return { ok: true, credentialId: bufferToBase64Url(assertion.rawId) };
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    const msg = err instanceof Error ? err.message : String(err);
    const lower = msg.toLowerCase();
    const blocked =
      lower.includes('permission') ||
      lower.includes('publickey-credentials') ||
      lower.includes('iframe') ||
      lower.includes('feature') ||
      name === 'SecurityError';
    return {
      ok: false,
      blockedByContext: blocked,
      error: blocked
        ? `This preview frame blocked the ${label} prompt. Click "Open in New Tab" below to verify directly on your laptop or via your phone.`
        : `${label} verification did not succeed or was cancelled. Please try again.`,
    };
  }
}

/* -------------------------------------------------------------------------- */
/* RFC 6238 TOTP (6-digit Authenticator OTP) helpers via Web Crypto HMAC-SHA1 */
/* -------------------------------------------------------------------------- */

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function generateTotpSecret(byteLength: number = 20): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  let bits = 0;
  let value = 0;
  let output = '';
  for (let i = 0; i < bytes.length; i += 1) {
    value = (value << 8) | bytes[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

export function formatTotpSecret(secret: string): string {
  return secret
    .replace(/[^A-Z2-7]/gi, '')
    .toUpperCase()
    .replace(/(.{4})/g, '$1 ')
    .trim();
}

function base32ToBytes(input: string): Uint8Array {
  const clean = input.replace(/[^A-Z2-7]/gi, '').toUpperCase();
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (let i = 0; i < clean.length; i += 1) {
    const idx = BASE32_ALPHABET.indexOf(clean[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

export function buildOtpAuthUri(accountEmail: string, secret: string, issuer: string = 'AT TRADERS'): string {
  const cleanSecret = secret.replace(/[^A-Z2-7]/gi, '').toUpperCase();
  const label = encodeURIComponent(`${issuer}:${accountEmail}`);
  const iss = encodeURIComponent(issuer);
  return `otpauth://totp/${label}?secret=${cleanSecret}&issuer=${iss}&algorithm=SHA1&digits=6&period=30`;
}

async function generateTotpAtCounter(secretBytes: Uint8Array, counter: number): Promise<string> {
  const keyBuf = new ArrayBuffer(secretBytes.byteLength);
  new Uint8Array(keyBuf).set(secretBytes);

  const key = await crypto.subtle.importKey(
    'raw',
    keyBuf,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );

  const counterBuf = new ArrayBuffer(8);
  const view = new DataView(counterBuf);
  const high = Math.floor(counter / 0x100000000);
  const low = counter >>> 0;
  view.setUint32(0, high, false);
  view.setUint32(4, low, false);

  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, counterBuf));
  const offset = sig[sig.length - 1] & 0x0f;
  const binary =
    ((sig[offset] & 0x7f) << 24) |
    ((sig[offset + 1] & 0xff) << 16) |
    ((sig[offset + 2] & 0xff) << 8) |
    (sig[offset + 3] & 0xff);

  return String(binary % 1_000_000).padStart(6, '0');
}

function timingSafeEqualStrings(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyTotpCode(
  secretBase32: string,
  candidateCode: string,
  windowSteps: number = 1
): Promise<boolean> {
  const cleanCode = candidateCode.replace(/\D/g, '');
  if (cleanCode.length !== 6) return false;
  const secretBytes = base32ToBytes(secretBase32);
  if (secretBytes.length < 10) return false;

  const currentStep = Math.floor(Date.now() / 1000 / 30);
  for (let delta = -windowSteps; delta <= windowSteps; delta += 1) {
    const expected = await generateTotpAtCounter(secretBytes, currentStep + delta);
    if (timingSafeEqualStrings(expected, cleanCode)) {
      return true;
    }
  }
  return false;
}

