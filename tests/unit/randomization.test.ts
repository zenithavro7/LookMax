import { describe, it, expect } from "vitest";
import {
  buildParticipantQueue,
  findMinGapViolation,
  type ImageRef,
} from "@/lib/randomization";

function makeImages(celebCount: number, perCeleb: number): ImageRef[] {
  const images: ImageRef[] = [];
  for (let c = 0; c < celebCount; c++) {
    for (let i = 0; i < perCeleb; i++) {
      images.push({ id: `img-${c}-${i}`, celebrityId: `celeb-${c}` });
    }
  }
  return images;
}

function celebrityLookup(images: ImageRef[]): Map<string, string> {
  return new Map(images.map((i) => [i.id, i.celebrityId]));
}

describe("buildParticipantQueue", () => {
  it("is deterministic for the same userId", () => {
    const images = makeImages(20, 5);
    const a = buildParticipantQueue({ userId: "user-1", images });
    const b = buildParticipantQueue({ userId: "user-1", images });
    expect(a).toEqual(b);
  });

  it("produces different orderings for different userIds", () => {
    const images = makeImages(20, 5);
    const a = buildParticipantQueue({ userId: "alice", images });
    const b = buildParticipantQueue({ userId: "bob", images });
    expect(a).not.toEqual(b);
    expect(new Set(a)).toEqual(new Set(b));
  });

  it("includes every image exactly once", () => {
    const images = makeImages(20, 5);
    const queue = buildParticipantQueue({ userId: "user-1", images });
    expect(queue).toHaveLength(images.length);
    expect(new Set(queue).size).toBe(images.length);
  });

  it("respects maxQueueSize", () => {
    const images = makeImages(20, 5);
    const queue = buildParticipantQueue({
      userId: "user-1",
      images,
      maxQueueSize: 50,
    });
    expect(queue).toHaveLength(50);
  });

  it("load-balances by preferring images with fewer existing ratings", () => {
    const images: ImageRef[] = [
      { id: "hot-1", celebrityId: "c1", ratingCount: 30 },
      { id: "cold-1", celebrityId: "c1", ratingCount: 0 },
      { id: "hot-2", celebrityId: "c2", ratingCount: 30 },
      { id: "cold-2", celebrityId: "c2", ratingCount: 0 },
    ];
    const queue = buildParticipantQueue({
      userId: "user-1",
      images,
      maxQueueSize: 2,
      minGap: 1,
    });
    expect(queue.every((id) => id.startsWith("cold"))).toBe(true);
  });

  describe("min-gap constraint (acceptance criterion #3)", () => {
    const MIN_GAP = 4;

    it("never places same-celebrity images within 4 positions (20×5 case)", () => {
      const images = makeImages(20, 5);
      const lookup = celebrityLookup(images);

      for (let run = 0; run < 1000; run++) {
        const queue = buildParticipantQueue({
          userId: `user-${run}`,
          images,
          minGap: MIN_GAP,
        });
        const violation = findMinGapViolation(queue, lookup, MIN_GAP);
        if (violation) {
          const [i, j] = violation;
          throw new Error(
            `Run ${run}: min-gap violated at positions ${i},${j} ` +
              `(celebrity=${lookup.get(queue[i])}, gap=${j - i})`,
          );
        }
      }
    });

    it("holds under uneven group sizes", () => {
      const images: ImageRef[] = [
        ...Array.from({ length: 8 }, (_, i) => ({ id: `a-${i}`, celebrityId: "A" })),
        ...Array.from({ length: 3 }, (_, i) => ({ id: `b-${i}`, celebrityId: "B" })),
        ...Array.from({ length: 5 }, (_, i) => ({ id: `c-${i}`, celebrityId: "C" })),
        ...Array.from({ length: 5 }, (_, i) => ({ id: `d-${i}`, celebrityId: "D" })),
        ...Array.from({ length: 5 }, (_, i) => ({ id: `e-${i}`, celebrityId: "E" })),
      ];
      const lookup = celebrityLookup(images);

      for (let run = 0; run < 200; run++) {
        const queue = buildParticipantQueue({
          userId: `uneven-${run}`,
          images,
          minGap: MIN_GAP,
        });
        expect(findMinGapViolation(queue, lookup, MIN_GAP)).toBeNull();
      }
    });
  });
});

describe("findMinGapViolation", () => {
  it("returns null when the queue is valid", () => {
    const lookup = new Map([
      ["a1", "A"],
      ["b1", "B"],
      ["a2", "A"],
    ]);
    expect(findMinGapViolation(["a1", "b1", "a2"], lookup, 1)).toBeNull();
  });

  it("returns the offending positions when two same-celebrity items are too close", () => {
    const lookup = new Map([
      ["a1", "A"],
      ["a2", "A"],
      ["b1", "B"],
    ]);
    expect(findMinGapViolation(["a1", "a2", "b1"], lookup, 2)).toEqual([0, 1]);
  });
});
