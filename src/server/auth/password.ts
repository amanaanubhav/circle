import "server-only";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const LOG_N = 17;
const R = 8;
const P = 1;
const KEY_BYTES = 64;
const FORMAT = /^\$scrypt\$ln=(\d{1,2}),r=(\d{1,2}),p=(\d{1,2})\$([A-Za-z0-9+/]+)\$([A-Za-z0-9+/]+)$/;

function derive(password: string, salt: Buffer, logN: number, r: number, p: number, length: number) {
  const N = 2 ** logN;
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password.normalize("NFKC"), salt, length, { N, r, p, maxmem: 256 * N * r * p }, (error, key) =>
      error ? reject(error) : resolve(key),
    );
  });
}

function encode(logN: number, r: number, p: number, salt: Buffer, key: Buffer) {
  const b64 = (bytes: Buffer) => bytes.toString("base64").replace(/=+$/, "");
  return `$scrypt$ln=${logN},r=${r},p=${p}$${b64(salt)}$${b64(key)}`;
}

// Verified when the email is unknown, so that path costs the same scrypt run as a real one.
const DUMMY_HASH = encode(LOG_N, R, P, randomBytes(16), randomBytes(KEY_BYTES));

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return encode(LOG_N, R, P, salt, await derive(password, salt, LOG_N, R, P, KEY_BYTES));
}

// stored is null for an account that only signs in with Google or Facebook; that costs the same as an unknown email.
export async function verifyPassword(password: string, stored: string | null | undefined): Promise<boolean> {
  const match = FORMAT.exec(stored ?? DUMMY_HASH);
  if (!match) return false;
  const [, logN, r, p, salt, hash] = match;
  const expected = Buffer.from(hash, "base64");
  const actual = await derive(password, Buffer.from(salt, "base64"), Number(logN), Number(r), Number(p), expected.length);
  return timingSafeEqual(actual, expected) && stored != null;
}
