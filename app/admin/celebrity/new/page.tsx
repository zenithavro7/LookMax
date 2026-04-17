import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { BrandHeader } from "@/components/brand";
import { createCelebrityAction } from "./actions";

export default async function NewCelebrityPage({
  searchParams,
}: {
  searchParams: { error?: string };
}) {
  await requireAdmin();
  return (
    <div className="min-h-screen flex flex-col">
      <BrandHeader />
      <main className="flex-1 max-w-xl w-full mx-auto px-6 pb-14">
        <Link href="/admin" className="text-sm muted hover:underline">← Admin</Link>
        <h1 className="text-2xl font-semibold mt-2 mb-6">Add celebrity</h1>

        {searchParams.error && (
          <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700 dark:bg-rose-500/10 dark:border-rose-500/30 dark:text-rose-300">
            {searchParams.error}
          </div>
        )}

        <form action={createCelebrityAction} className="card p-6 space-y-4">
          <div className="space-y-1">
            <label className="label">Name</label>
            <input name="name" required className="input" />
          </div>
          <div className="space-y-1">
            <label className="label">Gender</label>
            <select name="gender" required className="input">
              <option value="FEMALE">Female</option>
              <option value="MALE">Male</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          <button type="submit" className="btn-primary">Create</button>
        </form>

        <p className="muted text-xs mt-4">
          After creating, you&apos;ll be taken to the celebrity page to upload up to 5 photos.
        </p>
      </main>
    </div>
  );
}
