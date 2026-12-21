import "server-only";
import { cookies } from "next/headers";

// Each visitor gets an anonymous workspace id in a cookie, so plans they add are
// visible only to them. No login is needed for the public demo.
export const COOKIE = "piq_ws";

export async function sessionId(): Promise<string | undefined> {
  const v = (await cookies()).get(COOKIE)?.value;
  return v && /^[a-f0-9-]{36}$/.test(v) ? v : undefined;
}
