import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { BrandHeader } from "@/components/brand";
import { logoutAction } from "../(auth)/login/actions";

export default async function AdminPage() {
  const admin = await requireAdmin();

  const [totalImages, totalUsers, totalRatings, celebrities] = await Promise.all([
    db.image.count(),
    db.user.count({ where: { role: "PARTICIPANT" } }),
    db.rating.count({ where: { skipped: false } }),
    db.celebrity.findMany({
      include: {
        images: {
          include: { ratings: { where: { skipped: false }, select: { overallAppeal: true } } },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const avgPerImage = totalImages === 0 ? "—" : (totalRatings / totalImages).toFixed(1);

  return (
    <div className="min-h-screen flex flex-col">
      <BrandHeader
        right={
          <form action={logoutAction}>
            <button className="text-sm muted hover:underline">Sign out</button>
          </form>
        }
      />
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 pb-14 space-y-8">
        <div>
          <p className="muted text-sm">Admin · {admin.email}</p>
          <h1 className="text-3xl font-semibold tracking-tight">Celebrities</h1>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Stat label="Celebrities" value={celebrities.length} />
          <Stat label="Images" value={totalImages} />
          <Stat label="Participants" value={totalUsers} />
          <Stat label="Avg / image" value={avgPerImage} />
        </div>

        <div className="flex flex-wrap gap-3">
          <Link href="/admin/celebrity/new" className="btn-primary">+ Add celebrity</Link>
          <Link href="/admin/image-editor" className="btn-secondary">🎨 Image editor</Link>
          <a href="/api/admin/export" className="btn-secondary">Export CSV</a>
        </div>

        <section>
          <h2 className="text-lg font-semibold mb-4">
            Celebrity roster{" "}
            <span className="muted text-sm font-normal">({celebrities.length} / 20 recommended)</span>
          </h2>

          {celebrities.length === 0 ? (
            <div className="card p-10 text-center space-y-3">
              <p className="muted">No celebrities yet.</p>
              <Link href="/admin/celebrity/new" className="btn-primary">Add your first celebrity</Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {celebrities.map((c) => {
                const ratings = c.images.flatMap((i) => i.ratings.map((r) => r.overallAppeal));
                const avg = ratings.length
                  ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1)
                  : "—";
                const cover = c.images[0]?.url;
                return (
                  <Link
                    key={c.id}
                    href={`/admin/celebrity/${c.id}`}
                    className="card p-4 hover:shadow-md hover:-translate-y-0.5 transition-all"
                  >
                    <div className="aspect-[4/5] w-full rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 mb-3">
                      {cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={cover} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">
                          No photo yet
                        </div>
                      )}
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-medium">{c.name}</div>
                        <div className="muted text-xs">{c.gender}</div>
                      </div>
                      <span className="chip">{c.images.length} / 5</span>
                    </div>
                    <div className="muted text-xs mt-2">
                      Avg rating: <span className="font-medium">{avg}</span>
                      {ratings.length > 0 && (
                        <span> · {ratings.length} vote{ratings.length === 1 ? "" : "s"}</span>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="card p-4">
      <div className="text-xs uppercase tracking-wide muted">{label}</div>
      <div className="text-2xl font-semibold mt-1">{value}</div>
    </div>
  );
}
