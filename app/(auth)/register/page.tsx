import Link from "next/link";
import { BrandHeader } from "@/components/brand";
import { registerAction } from "./actions";

export default function RegisterPage({
  searchParams,
}: {
  searchParams: { error?: string };
}) {
  return (
    <div className="min-h-screen flex flex-col">
      <BrandHeader />
      <main className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-md card p-8 space-y-6 animate-fade-in">
          <div>
            <h1 className="text-2xl font-semibold">Create your account</h1>
            <p className="muted text-sm mt-1">
              We use your gender to choose which photos you rate.
            </p>
          </div>
          {searchParams.error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700 dark:bg-rose-500/10 dark:border-rose-500/30 dark:text-rose-300">
              {searchParams.error}
            </div>
          )}
          <form action={registerAction} className="space-y-4">
            <Field label="Name" name="name" required />
            <Field label="Email" name="email" type="email" required />
            <Field label="Password" name="password" type="password" required minLength={6} />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Age" name="age" type="number" required min={13} max={120} />
              <div className="space-y-1">
                <label className="label">Gender</label>
                <select name="gender" required className="input">
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            </div>
            <Field label="Nationality (optional)" name="nationality" />
            <button type="submit" className="btn-primary w-full">Create account</button>
          </form>
          <p className="text-sm muted text-center">
            Already have one? <Link href="/login" className="text-violet-600 dark:text-violet-400 hover:underline">Sign in</Link>
          </p>
        </div>
      </main>
    </div>
  );
}

function Field({ label, ...inputProps }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <div className="space-y-1">
      <label className="label">{label}</label>
      <input {...inputProps} className="input" />
    </div>
  );
}
