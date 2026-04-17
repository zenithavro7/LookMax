import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ensureRatingSession, parseQueue } from "@/lib/rating-session";
import { TARGET_RATINGS } from "@/lib/batch";
import { BrandHeader } from "@/components/brand";
import { logoutAction } from "../(auth)/login/actions";
import { startBatchAction } from "./actions";

export default async function DashboardPage() {
  const user = await requireUser();
  const session = await ensureRatingSession(user.id, user.gender);
  const queue = parseQueue(session.queue);

  const totalRated = await db.rating.count({
    where: { userId: user.id, skipped: false },
  });
  const predictions = await db.prediction.count({ where: { userId: user.id } });

  const queueRemaining = Math.max(0, queue.length - session.currentIndex);
  const ratingRemaining = Math.max(0, TARGET_RATINGS - totalRated);
  const pct = Math.min(100, Math.round((totalRated / TARGET_RATINGS) * 100));

  const batchChoices = [5, 10, 25, 50].filter((n) => n <= Math.min(ratingRemaining, queueRemaining));
  const firstName = user.name.split(" ")[0];

  return (
    <div className="min-h-screen flex flex-col">
      <BrandHeader
        right={
          <form action={logoutAction}>
            <button className="text-sm muted hover:underline">Sign out</button>
          </form>
        }
      />
      <main className="flex-1 max-w-3xl w-full mx-auto px-6 pb-14 space-y-6">
        <div className="space-y-1">
          <p className="muted text-sm">Signed in as {user.email}</p>
          <h1 className="text-3xl font-semibold tracking-tight">Hi {firstName} 👋</h1>
        </div>

        <section className="card p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">Your contribution</h2>
              <p className="muted text-sm">
                Goal: {TARGET_RATINGS} ratings. You&apos;ve submitted {totalRated}.
              </p>
            </div>
            <span className="text-2xl font-bold bg-gradient-to-r from-violet-600 to-fuchsia-600 bg-clip-text text-transparent">
              {pct}%
            </span>
          </div>
          <div className="h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-violet-500 to-fuchsia-500 transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>

          {ratingRemaining === 0 ? (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 dark:bg-emerald-500/10 dark:border-emerald-500/30 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
              🎉 You hit your {TARGET_RATINGS} ratings. Thanks for contributing!
            </div>
          ) : queueRemaining === 0 ? (
            <p className="muted text-sm">
              No more images available to rate right now. Ask an admin to upload more.
            </p>
          ) : (
            <div className="space-y-2">
              <p className="muted text-sm">
                How many would you like to rate now? ({ratingRemaining} left to goal)
              </p>
              <div className="flex flex-wrap gap-2">
                {batchChoices.map((n) => (
                  <form key={n} action={startBatchAction}>
                    <input type="hidden" name="size" value={n} />
                    <button type="submit" className="btn-secondary">Rate {n}</button>
                  </form>
                ))}
                <form action={startBatchAction}>
                  <input
                    type="hidden"
                    name="size"
                    value={Math.min(ratingRemaining, queueRemaining)}
                  />
                  <button type="submit" className="btn-primary">
                    Rate remaining ({Math.min(ratingRemaining, queueRemaining)})
                  </button>
                </form>
              </div>
            </div>
          )}
        </section>

        <section className="card p-6 space-y-3">
          <h2 className="text-lg font-semibold">Beauty predictor</h2>
          <p className="muted text-sm">
            Upload your own photo and get a score. Used {predictions} time{predictions === 1 ? "" : "s"}.
          </p>
          <Link href="/predict" className="btn-secondary">Try predictor →</Link>
        </section>
      </main>
    </div>
  );
}
