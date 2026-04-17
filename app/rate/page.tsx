import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ensureRatingSession, parseQueue } from "@/lib/rating-session";
import { readBatchRemaining, TARGET_RATINGS } from "@/lib/batch";
import { RatingSlider } from "./slider";
import { submitRatingAction, skipRatingAction } from "./actions";

export default async function RatePage() {
  const user = await requireUser();
  const session = await ensureRatingSession(user.id, user.gender);
  const queue = parseQueue(session.queue);

  const totalRated = await db.rating.count({
    where: { userId: user.id, skipped: false },
  });
  if (totalRated >= TARGET_RATINGS) redirect("/dashboard");

  if (queue.length === 0 || session.currentIndex >= queue.length) redirect("/dashboard");

  const imageId = queue[session.currentIndex];
  const image = await db.image.findUnique({
    where: { id: imageId },
    include: { celebrity: { select: { name: true } } },
  });
  if (!image) redirect("/dashboard");

  const batchRemaining = readBatchRemaining();
  const pct = Math.min(100, Math.round((totalRated / TARGET_RATINGS) * 100));

  return (
    <main className="min-h-screen flex flex-col">
      <header className="border-b border-slate-200 dark:border-slate-800 px-6 py-3 flex items-center justify-between bg-white/50 dark:bg-slate-950/60 backdrop-blur">
        <div className="text-sm muted">
          {totalRated} / {TARGET_RATINGS}
          {batchRemaining > 0 && (
            <span className="ml-3 chip">{batchRemaining} left in batch</span>
          )}
        </div>
        <div className="flex-1 mx-6 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden max-w-md">
          <div
            className="h-full bg-gradient-to-r from-violet-500 to-fuchsia-500"
            style={{ width: `${pct}%` }}
          />
        </div>
        <Link href="/dashboard" className="text-sm muted hover:underline">
          Exit &amp; save
        </Link>
      </header>

      <div className="flex-1 grid md:grid-cols-[1fr_420px]">
        <div className="flex items-center justify-center p-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image.url}
            alt={`Photo of ${image.celebrity.name}`}
            className="max-h-[80vh] w-auto rounded-2xl shadow-lg ring-1 ring-slate-200 dark:ring-slate-800 object-contain animate-fade-in"
          />
        </div>

        <form
          action={submitRatingAction}
          className="p-6 md:p-8 space-y-6 border-t md:border-t-0 md:border-l border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-950/40"
        >
          <input type="hidden" name="imageId" value={image.id} />

          <div>
            <p className="text-xs uppercase tracking-wide muted">Now rating</p>
            <p className="font-medium">{image.celebrity.name}</p>
          </div>

          <RatingSlider />

          <div className="space-y-1">
            <label className="label">Comment (optional)</label>
            <textarea
              name="comment"
              maxLength={280}
              rows={2}
              className="input"
              placeholder="Anything you noticed…"
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button type="submit" className="btn-primary flex-1">Submit & next →</button>
            <button
              type="submit"
              formAction={skipRatingAction}
              className="btn-secondary"
            >
              Skip
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
