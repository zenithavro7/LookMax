import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { readSessionUserId } from "@/lib/session";

export type CurrentUser = {
  id: string;
  email: string;
  name: string;
  role: "PARTICIPANT" | "ADMIN";
  gender: "MALE" | "FEMALE" | "OTHER";
  age: number;
  nationality: string;
};

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const userId = readSessionUserId();
  if (!userId) return null;
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      gender: true,
      age: true,
      nationality: true,
    },
  });
  if (!user) return null;
  return user as CurrentUser;
}

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/dashboard");
  return user;
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}
