import { cookies } from "next/headers";

const BATCH_COOKIE = "mf_batch";
export const TARGET_RATINGS = 100;

export function readBatchRemaining(): number {
  const raw = cookies().get(BATCH_COOKIE)?.value;
  const n = raw ? parseInt(raw, 10) : NaN;
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function setBatchRemaining(n: number) {
  if (n <= 0) {
    cookies().delete(BATCH_COOKIE);
    return;
  }
  cookies().set(BATCH_COOKIE, String(n), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24, // 1 day
  });
}

export function clearBatch() {
  cookies().delete(BATCH_COOKIE);
}
