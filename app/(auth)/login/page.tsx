import Link from "next/link";
import { BrandHeader } from "@/components/brand";
import { loginAction } from "./actions";

export default function LoginPage({
  searchParams,
}: {
  searchParams: { error?: string };
}) {
  return (
    <div className="min-h-screen flex flex-col">
      <BrandHeader />
      <main className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-sm card p-8 space-y-6 animate-fade-in">
          <h1 className="text-2xl font-semibold">Sign in</h1>
          {searchParams.error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700 dark:bg-rose-500/10 dark:border-rose-500/30 dark:text-rose-300">
              {searchParams.error}
            </div>
          )}
          <form action={loginAction} className="space-y-4">
            <div className="space-y-1">
              <label className="label">Email</label>
              <input name="email" type="email" required className="input" />
            </div>
            <div className="space-y-1">
              <label className="label">Password</label>
              <input name="password" type="password" required className="input" />
            </div>
            <button type="submit" className="btn-primary w-full">Sign in</button>
          </form>
          <p className="text-sm muted text-center">
            Don&apos;t have an account? <Link href="/register" className="text-violet-600 dark:text-violet-400 hover:underline">Create one</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
