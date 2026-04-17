import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { BrandHeader } from "@/components/brand";
import { predictAction } from "./actions";
import { PhotoPreview } from "./preview";

type Band = {
  min: number;
  label: string;
  blurb: string;
};

const OVERALL_BANDS: Band[] = [
  { min: 90, label: "Exceptional", blurb: "A rare, magazine-editorial presence — balanced features and striking proportion." },
  { min: 80, label: "Striking", blurb: "High aesthetic impact. Features align with classical ideals and photograph beautifully." },
  { min: 70, label: "Attractive", blurb: "Clearly above average. Strong bone structure, clean skin, or memorable features." },
  { min: 60, label: "Pleasant", blurb: "Warm, approachable, and well-proportioned. A face that reads as welcoming." },
  { min: 50, label: "Average", blurb: "Balanced and unremarkable in the statistical sense — squarely in the middle of the distribution." },
  { min: 0,  label: "Untypical", blurb: "Falls outside classical ideal ratios. Distinctive features can still photograph uniquely well." },
];

const SUB_DESCRIPTIONS: Record<string, { label: string; bands: Band[] }> = {
  symmetry: {
    label: "Symmetry",
    bands: [
      { min: 85, label: "Highly symmetrical", blurb: "Left and right halves mirror closely — rare in natural faces." },
      { min: 70, label: "Well aligned", blurb: "Minor natural asymmetry; reads as balanced on camera." },
      { min: 55, label: "Moderately aligned", blurb: "Noticeable asymmetry, still within typical human range." },
      { min: 0,  label: "Asymmetrical", blurb: "Pronounced asymmetry — can be distinctive rather than unflattering." },
    ],
  },
  skin: {
    label: "Skin quality",
    bands: [
      { min: 85, label: "Luminous", blurb: "Clear, even tone with healthy reflectance." },
      { min: 70, label: "Clear", blurb: "Generally smooth with mild texture variation." },
      { min: 55, label: "Fair", blurb: "Some texture, unevenness, or lighting artifacts." },
      { min: 0,  label: "Textured", blurb: "Visible texture or tonal variation — lighting and camera matter a lot here." },
    ],
  },
  appeal: {
    label: "Overall appeal",
    bands: [
      { min: 85, label: "Magnetic", blurb: "Strong overall charisma and draw." },
      { min: 70, label: "Charming", blurb: "Warmth and presence come through." },
      { min: 55, label: "Pleasant", blurb: "Agreeable, approachable impression." },
      { min: 0,  label: "Neutral", blurb: "Doesn't strongly pull attention — often a lighting or expression issue." },
    ],
  },
};

function bandFor(score: number, bands: Band[]): Band {
  return bands.find((b) => score >= b.min) ?? bands[bands.length - 1];
}

export default async function PredictPage({
  searchParams,
}: {
  searchParams: { id?: string; error?: string };
}) {
  const user = await requireUser();

  const latest = searchParams.id
    ? await db.prediction.findFirst({
        where: { id: searchParams.id, userId: user.id },
      })
    : null;

  const history = await db.prediction.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  return (
    <div className="min-h-screen flex flex-col">
      <BrandHeader />
      <main className="flex-1 max-w-3xl w-full mx-auto px-6 pb-14 space-y-6">
        <Link href="/dashboard" className="text-sm muted hover:underline">← Dashboard</Link>

        <div className="text-center space-y-2">
          <h1 className="text-4xl font-serif text-gold-gradient">Beauty Predictor</h1>
          <div className="divider-gold mx-auto" />
          <p className="muted text-sm max-w-xl mx-auto">
            An aesthetic estimate trained on human ratings. The score is subjective and
            decorative — not a judgement of your worth.
          </p>
        </div>

        {searchParams.error && (
          <div className="card px-4 py-3 text-sm text-rose-700 dark:text-rose-300 border-rose-300/60 dark:border-rose-500/40">
            {searchParams.error}
          </div>
        )}

        <form action={predictAction} className="card p-6 space-y-5">
          <PhotoPreview />
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="consent" value="1" className="mt-1 accent-gold-500" />
            <span className="muted">
              Save my photo to my account history (deletable later). Otherwise it's scored in
              memory and discarded.
            </span>
          </label>
          <button type="submit" className="btn-primary w-full">
            Reveal my score
          </button>
        </form>

        {latest && <Result latest={latest} />}

        {history.length > 0 && (
          <section className="card p-5">
            <h2 className="text-sm uppercase tracking-[0.2em] muted mb-3">Recent readings</h2>
            <ul className="divide-y divide-onyx-900/10 dark:divide-ivory-50/10">
              {history.map((p) => (
                <li key={p.id} className="py-2 text-sm flex items-center justify-between">
                  <span className="muted">{new Date(p.createdAt).toLocaleString()}</span>
                  <span className="font-serif text-lg text-gold-gradient">{p.overallScore.toFixed(1)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}

function Result({ latest }: { latest: { overallScore: number; percentile: number; modelVersion: string; subScores: string; imageUrl: string | null } }) {
  let sub: Record<string, number> = {};
  try { sub = JSON.parse(latest.subScores); } catch {}
  const overallBand = bandFor(latest.overallScore, OVERALL_BANDS);

  return (
    <section className="card p-6 space-y-5 animate-fade-in">
      <div className="flex items-center gap-5 flex-wrap">
        {latest.imageUrl && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={latest.imageUrl}
            alt="Your submission"
            className="h-28 w-24 rounded-md object-cover border border-gold-500/40"
          />
        )}
        <div className="flex-1 min-w-[180px]">
          <p className="text-xs uppercase tracking-[0.22em] muted">Aesthetic index</p>
          <div className="font-serif text-6xl leading-none text-gold-gradient mt-1">
            {latest.overallScore.toFixed(1)}
          </div>
          <p className="text-sm mt-1">
            <span className="chip">{overallBand.label}</span>
            <span className="muted ml-2">{latest.percentile.toFixed(0)}th percentile</span>
          </p>
        </div>
      </div>

      <p className="text-sm italic muted leading-relaxed border-l-2 border-gold-500/60 pl-3">
        {overallBand.blurb}
      </p>

      <div className="grid sm:grid-cols-3 gap-3">
        {Object.entries(sub).map(([k, v]) => {
          const meta = SUB_DESCRIPTIONS[k];
          const band = meta ? bandFor(v, meta.bands) : null;
          return (
            <div key={k} className="rounded-md border border-gold-500/25 bg-gradient-to-b from-white/60 to-transparent dark:from-onyx-700/40 p-3">
              <div className="text-[10px] uppercase tracking-[0.2em] muted">{meta?.label ?? k}</div>
              <div className="font-serif text-2xl text-gold-gradient mt-0.5">{Number(v).toFixed(1)}</div>
              {band && (
                <>
                  <div className="text-xs font-medium mt-1">{band.label}</div>
                  <div className="text-xs muted leading-snug mt-0.5">{band.blurb}</div>
                </>
              )}
            </div>
          );
        })}
      </div>

      <p className="text-[11px] muted">Model: {latest.modelVersion}</p>
    </section>
  );
}
