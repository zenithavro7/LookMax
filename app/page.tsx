import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { BrandHeader } from "@/components/brand";

export default async function LandingPage() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen flex flex-col">
      <BrandHeader />
      <main className="flex-1 flex items-center justify-center px-6 py-16">
        <div className="max-w-2xl text-center space-y-8 animate-fade-in">
          <span className="chip">Research · Beauty perception</span>
          <h1 className="text-5xl sm:text-6xl font-bold tracking-tight">
            Train a beauty model{" "}
            <span className="bg-gradient-to-r from-violet-500 via-fuchsia-500 to-pink-500 bg-clip-text text-transparent">
              one photo at a time.
            </span>
          </h1>
          <p className="muted text-lg">
            Rate celebrity photos on a 0–10 scale, then see how an aggregate
            model scores your own face. Scores are subjective averages — not a
            measure of worth.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            {user ? (
              <>
                <Link href={user.role === "ADMIN" ? "/admin" : "/dashboard"} className="btn-primary">
                  Go to {user.role === "ADMIN" ? "admin" : "dashboard"}
                </Link>
                <Link href="/predict" className="btn-secondary">Predict my score</Link>
              </>
            ) : (
              <>
                <Link href="/register" className="btn-primary">Get started</Link>
                <Link href="/login" className="btn-secondary">Sign in</Link>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
