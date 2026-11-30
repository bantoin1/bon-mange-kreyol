import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const COOKIE_NAME = "token";
const ONE_WEEK = 60 * 60 * 24 * 7; // seconds

export type CurrentUser = {
  customerId: number;
  name: string;
};

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is missing from .env.local");
  return new TextEncoder().encode(secret);
}

// Create a signed token containing the customer's id and name
export async function createToken(user: CurrentUser): Promise<string> {
  return new SignJWT(user)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

// Check a token's signature and expiry; returns null if it's invalid
export async function verifyToken(token: string): Promise<CurrentUser | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret(), { algorithms: ["HS256"] });
    return { customerId: Number(payload.customerId), name: String(payload.name) };
  } catch {
    return null;
  }
}

export async function setAuthCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,                                  // JavaScript in the browser can't read it
    secure: process.env.NODE_ENV === "production",   // HTTPS only in production
    sameSite: "lax",
    path: "/",
    maxAge: ONE_WEEK,
  });
}

export async function clearAuthCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

// Who is logged in right now? null = nobody (guest)
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}