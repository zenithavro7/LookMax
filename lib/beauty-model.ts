import crypto from "node:crypto";

export type BeautyScore = {
  overall: number;
  subScores: { symmetry: number; skin: number; appeal: number };
  modelVersion: string;
};

/**
 * Deterministic pseudo-scorer. Hashes the bytes, maps the digest into the
 * 55-90 range so scores feel plausible, then perturbs sub-scores ±10%.
 * Swap this module for a real backend later.
 */
export async function scoreImage(bytes: Buffer): Promise<BeautyScore> {
  const hash = crypto.createHash("sha256").update(bytes).digest();
  const n = (hash.readUInt32BE(0) / 0xffffffff); // 0..1

  const overall = Math.round((55 + n * 35) * 10) / 10;
  const jitter = (offset: number) => {
    const v = hash.readUInt32BE(offset) / 0xffffffff;
    const delta = (v - 0.5) * 0.2 * overall;
    return Math.max(0, Math.min(100, Math.round((overall + delta) * 10) / 10));
  };

  return {
    overall,
    subScores: {
      symmetry: jitter(4),
      skin: jitter(8),
      appeal: jitter(12),
    },
    modelVersion: "mock-v1",
  };
}

export function percentile(score: number, distribution: number[]): number {
  if (distribution.length === 0) return 50;
  const below = distribution.filter((s) => s < score).length;
  return Math.round((below / distribution.length) * 1000) / 10;
}
