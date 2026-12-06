import { z } from "zod";
import type { WorkspaceProfile } from "@/lib/models";

const ACCOUNTS_KEY = "udyam-demo-accounts-v1";
const ITERATIONS = 120_000;

const accountSchema = z.object({
  name: z.string(),
  email: z.string().email(),
  role: z.enum(["student", "partner", "reviewer"]),
  organization: z.string().optional(),
  salt: z.string(),
  passwordHash: z.string(),
});
const accountsSchema = z.array(accountSchema);
type Account = z.infer<typeof accountSchema>;
type NewAccount = Pick<Account, "name" | "email" | "role" | "salt" | "passwordHash"> & { organization?: string };

function readAccounts(): Account[] {
  const raw = window.localStorage.getItem(ACCOUNTS_KEY);
  if (!raw) return [];
  const result = accountsSchema.safeParse(JSON.parse(raw));
  return result.success ? result.data : [];
}

function toHex(bytes: Uint8Array) {
  return Array.from(bytes, value => value.toString(16).padStart(2, "0")).join("");
}

function fromHex(value: string) {
  return new Uint8Array(value.match(/.{2}/g)?.map(pair => Number.parseInt(pair, 16)) ?? []);
}

function asArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.slice().buffer as ArrayBuffer;
}

async function hashPassword(password: string, salt: Uint8Array) {
  if (!window.crypto?.subtle) {
    throw new Error("Password sign-in needs a modern browser on localhost or a secure connection.");
  }
  const key = await window.crypto.subtle.importKey(
    "raw",
    asArrayBuffer(new TextEncoder().encode(password)),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await window.crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: asArrayBuffer(salt), iterations: ITERATIONS, hash: "SHA-256" },
    key,
    256,
  );
  return toHex(new Uint8Array(bits));
}

function sameHash(left: string, right: string) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

function toProfile(account: Pick<Account, "name" | "email" | "role" | "organization">): WorkspaceProfile {
  return {
    name: account.name,
    email: account.email,
    role: account.role,
    organization: account.organization,
  };
}

export async function createLocalAccount(input: {
  name: string;
  email: string;
  password: string;
  role: "student" | "partner" | "reviewer";
  organization?: string;
}): Promise<{ profile?: WorkspaceProfile; error?: string }> {
  try {
    const accounts = readAccounts();
    if (accounts.some(account => account.email === input.email)) {
      return { error: "An account already exists for this email. Log in instead." };
    }

    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const account: NewAccount = {
      name: input.name,
      email: input.email,
      role: input.role,
      organization: input.organization || undefined,
      salt: toHex(salt),
      passwordHash: await hashPassword(input.password, salt),
    };
    window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([...accounts, account]));
    return { profile: toProfile(account) };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "We could not create your account in this browser." };
  }
}

export async function signInLocalAccount(email: string, password: string): Promise<WorkspaceProfile | null> {
  const account = readAccounts().find(item => item.email === email);
  if (!account) return null;
  const hash = await hashPassword(password, fromHex(account.salt));
  return sameHash(account.passwordHash, hash) ? toProfile(account) : null;
}
