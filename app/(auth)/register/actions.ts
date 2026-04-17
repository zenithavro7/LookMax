"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { createSessionCookie } from "@/lib/session";

const schema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email().toLowerCase(),
  password: z.string().min(6).max(200),
  age: z.coerce.number().int().min(13).max(120),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]),
  nationality: z.string().max(100).optional().default(""),
});

export async function registerAction(formData: FormData) {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "Invalid input";
    redirect(`/register?error=${encodeURIComponent(msg)}`);
  }
  const { name, email, password, age, gender, nationality } = parsed.data;

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    redirect(`/register?error=${encodeURIComponent("Email already registered")}`);
  }

  const user = await db.user.create({
    data: {
      name,
      email,
      age,
      gender,
      nationality,
      passwordHash: await hashPassword(password),
    },
  });
  createSessionCookie(user.id);
  redirect("/dashboard");
}
