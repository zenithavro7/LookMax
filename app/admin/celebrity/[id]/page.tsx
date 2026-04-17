import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { BrandHeader } from "@/components/brand";
import { addImageAction, deleteImageAction, deleteCelebrityAction } from "./actions";

const SLOT_COUNT = 5;

export default async function CelebrityDetailPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { error?: string; ok?: string };
}) {
  await requireAdmin();
  const celeb = await db.celebrity.findUnique({
    where: { id: params.id },
    include: {
      images: {
        orderBy: { createdAt: "asc" },
        include: {
          ratings: { where: { skipped: false }, select: { overallAppeal: true } },
        },
      },
    },
  });
  if (!celeb) notFound();

  const slots = Array.from({ length: SLOT_COUNT }, (_, i) => celeb.images[i] ?? null);
  const filled = celeb.images.length;

  return (
    <div className="min-h-screen flex flex-col">
      <BrandHeader />
      <main className="flex-1 max-w-5xl w-full mx-auto px-6 pb-14 space-y-6">
        <Link href="/admin" className="text-sm muted hover:underline">← Admin</Link>

        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">{celeb.name}</h1>
            <p className="muted text-sm">{celeb.gender} · {filled} / {SLOT_COUNT} photos</p>
          </div>
          <form action={deleteCelebrityAction}>
            <input type="hidden" name="celebrityId" value={celeb.id} />
            <button
              type="submit"
              className="rounded-xl border border-rose-300 text-rose-600 dark:border-rose-500/40 dark:text-rose-400 px-4 py-2 text-sm hover:bg-rose-50 dark:hover:bg-rose-500/10"
            >
              Delete celebrity
            </button>
          </form>
        </div>

        {searchParams.error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700 dark:bg-rose-500/10 dark:border-rose-500/30 dark:text-rose-300">
            {searchParams.error}
          </div>
        )}
        {searchParams.ok && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-sm text-emerald-700 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:text-emerald-300">
            Saved.
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {slots.map((img, idx) => {
            if (!img) {
              return (
                <form
                  key={`empty-${idx}`}
                  action={addImageAction}
                  className="card p-4 space-y-3"
                  encType="multipart/form-data"
                >
                  <input type="hidden" name="celebrityId" value={celeb.id} />
                  <div className="aspect-[4/5] rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-400 text-sm">
                    Slot {idx + 1}
                  </div>
                  <div className="space-y-2">
                    <input
                      type="file"
                      name="photo"
                      accept="image/*"
                      className="block w-full text-sm"
                    />
                    <input
                      type="url"
                      name="photoUrl"
                      placeholder="…or paste image URL"
                      className="input"
                    />
                    <button type="submit" className="btn-primary w-full text-xs">
                      Upload to slot {idx + 1}
                    </button>
                  </div>
                </form>
              );
            }
            const scores = img.ratings.map((r) => r.overallAppeal);
            const avg =
              scores.length === 0
                ? null
                : scores.reduce((a, b) => a + b, 0) / scores.length;
            return (
              <div key={img.id} className="card p-4 space-y-3">
                <div className="aspect-[4/5] rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.url} alt="" className="w-full h-full object-cover" />
                </div>
                <div className="flex items-center justify-between">
                  <span className="chip">Slot {idx + 1}</span>
                  <span className="text-sm">
                    {avg === null ? (
                      <span className="muted">No votes</span>
                    ) : (
                      <>
                        <span className="font-semibold">{avg.toFixed(1)}</span>
                        <span className="muted"> · {scores.length} vote{scores.length === 1 ? "" : "s"}</span>
                      </>
                    )}
                  </span>
                </div>
                <form action={deleteImageAction}>
                  <input type="hidden" name="imageId" value={img.id} />
                  <input type="hidden" name="celebrityId" value={celeb.id} />
                  <button
                    type="submit"
                    className="text-xs muted hover:text-rose-600 hover:underline"
                  >
                    Remove image
                  </button>
                </form>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
