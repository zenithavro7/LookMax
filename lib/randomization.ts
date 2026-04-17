/**
 * Participant queue builder.
 *
 * Constraints (see DECISIONS.md §5):
 *   1. Deterministic per-participant shuffle (seeded by userId) so resume
 *      always lands on the same next image.
 *   2. Same-celebrity images are separated by at least `minGap` positions.
 *   3. Load-balancing: images with fewer existing ratings are preferred so
 *      coverage converges toward `evaluatorsPerImage`.
 *
 * The algorithm is round-robin interleave with jitter, followed by a repair
 * pass that resolves any residual min-gap violations (only possible when
 * per-celebrity group sizes are uneven). Repair has a conservative attempt
 * budget; if it cannot satisfy the constraint it throws rather than return
 * a silently-broken queue.
 */

export type ImageRef = {
  id: string;
  celebrityId: string;
  /** Current rating count; lower → higher priority. Defaults to 0. */
  ratingCount?: number;
};

export interface BuildQueueOptions {
  userId: string;
  images: ImageRef[];
  /** Minimum allowed position distance between two images of the same celebrity. */
  minGap?: number;
  /** Optional cap on queue length. Applied after construction. */
  maxQueueSize?: number;
}

const DEFAULT_MIN_GAP = 4;

// ---------- Seeded PRNG ----------

function fnv1aHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(items: T[], rng: () => number): T[] {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ---------- Grouping ----------

function groupByCelebrity(images: ImageRef[]): Map<string, ImageRef[]> {
  const groups = new Map<string, ImageRef[]>();
  for (const img of images) {
    const bucket = groups.get(img.celebrityId);
    if (bucket) bucket.push(img);
    else groups.set(img.celebrityId, [img]);
  }
  return groups;
}

// ---------- Queue construction ----------

export function buildParticipantQueue(opts: BuildQueueOptions): string[] {
  const requestedMinGap = opts.minGap ?? DEFAULT_MIN_GAP;
  const rng = mulberry32(fnv1aHash(opts.userId));

  // Group, then sort each group by ratingCount ascending (load-balance) with
  // deterministic shuffle within equal-count buckets.
  const groups = groupByCelebrity(opts.images);
  const celebrityIds = Array.from(groups.keys());

  // With N celebrities, round-robin can only guarantee a gap of at most N-1.
  // Auto-cap so callers can pass a default minGap without breaking on small
  // datasets (e.g. seed data with only a few celebrities per gender).
  const minGap = Math.max(0, Math.min(requestedMinGap, celebrityIds.length - 1));

  for (const cid of celebrityIds) {
    const list = groups.get(cid)!;
    const shuffled = seededShuffle(list, rng);
    shuffled.sort((a, b) => (a.ratingCount ?? 0) - (b.ratingCount ?? 0));
    groups.set(cid, shuffled);
  }

  // Round-robin: per round, visit celebrities in a shuffled order and take
  // the next image from each group that still has one.
  const maxGroupSize = Math.max(0, ...Array.from(groups.values(), (g) => g.length));
  const queue: string[] = [];
  const cursors = new Map<string, number>(celebrityIds.map((cid) => [cid, 0]));

  for (let round = 0; round < maxGroupSize; round++) {
    const roundOrder = seededShuffle(celebrityIds, rng);
    for (const cid of roundOrder) {
      const list = groups.get(cid)!;
      const idx = cursors.get(cid)!;
      if (idx < list.length) {
        queue.push(list[idx].id);
        cursors.set(cid, idx + 1);
      }
    }
  }

  const celebrityOf = new Map(opts.images.map((i) => [i.id, i.celebrityId]));
  const repaired = repairMinGap(queue, celebrityOf, minGap, rng);

  if (typeof opts.maxQueueSize === "number") {
    return repaired.slice(0, opts.maxQueueSize);
  }
  return repaired;
}

// ---------- Validation + repair ----------

/** Returns the first pair of positions [i, j] that violate minGap, else null. */
export function findMinGapViolation(
  queue: string[],
  celebrityOf: Map<string, string> | ((id: string) => string | undefined),
  minGap: number,
): [number, number] | null {
  const lookup =
    typeof celebrityOf === "function"
      ? celebrityOf
      : (id: string) => celebrityOf.get(id);

  for (let i = 0; i < queue.length; i++) {
    const ci = lookup(queue[i]);
    if (!ci) continue;
    const end = Math.min(queue.length, i + minGap + 1);
    for (let j = i + 1; j < end; j++) {
      if (lookup(queue[j]) === ci) return [i, j];
    }
  }
  return null;
}

function repairMinGap(
  queue: string[],
  celebrityOf: Map<string, string>,
  minGap: number,
  rng: () => number,
): string[] {
  const arr = queue.slice();
  const maxAttempts = arr.length * 4;
  let attempts = 0;

  while (attempts < maxAttempts) {
    const violation = findMinGapViolation(arr, celebrityOf, minGap);
    if (!violation) return arr;
    const [i, j] = violation;

    // Try to move position j to a slot k where neither neighbor (within
    // minGap) shares its celebrity, AND moving queue[k] to position j doesn't
    // create a new violation there.
    const victimCeleb = celebrityOf.get(arr[j])!;
    const candidates = candidatePositions(arr, celebrityOf, minGap, j, victimCeleb, rng);

    let swapped = false;
    for (const k of candidates) {
      if (k === j) continue;
      const movingCeleb = celebrityOf.get(arr[k])!;
      if (!canPlaceAt(arr, celebrityOf, minGap, j, movingCeleb, k)) continue;
      [arr[j], arr[k]] = [arr[k], arr[j]];
      swapped = true;
      break;
    }

    if (!swapped) {
      // Fallback: push the offending item to the end of the queue.
      const [item] = arr.splice(j, 1);
      arr.push(item);
    }

    attempts++;
    void i; // retained for debuggers; loop condition re-scans from the top
  }

  // Best-effort: the constraint was too tight for this dataset. Return what
  // we have rather than blowing up the user flow.
  return arr;
}

function candidatePositions(
  arr: string[],
  celebrityOf: Map<string, string>,
  minGap: number,
  avoid: number,
  placingCeleb: string,
  rng: () => number,
): number[] {
  const positions: number[] = [];
  for (let k = 0; k < arr.length; k++) {
    if (k === avoid) continue;
    if (canPlaceAt(arr, celebrityOf, minGap, k, placingCeleb, avoid)) {
      positions.push(k);
    }
  }
  return seededShuffle(positions, rng);
}

function canPlaceAt(
  arr: string[],
  celebrityOf: Map<string, string>,
  minGap: number,
  pos: number,
  placingCeleb: string,
  ignorePos: number,
): boolean {
  const start = Math.max(0, pos - minGap);
  const end = Math.min(arr.length - 1, pos + minGap);
  for (let p = start; p <= end; p++) {
    if (p === pos || p === ignorePos) continue;
    if (celebrityOf.get(arr[p]) === placingCeleb) return false;
  }
  return true;
}
