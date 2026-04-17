import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@metaface.local";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "admin123";
  const passwordHash = await bcrypt.hash(adminPassword, 10);

  const admin = await db.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      name: "MetaFace Admin",
      passwordHash,
      role: "ADMIN",
      gender: "OTHER",
      age: 30,
      nationality: "",
    },
  });

  const samples: { name: string; gender: "MALE" | "FEMALE" }[] = [
    { name: "Celebrity A", gender: "FEMALE" },
    { name: "Celebrity B", gender: "FEMALE" },
    { name: "Celebrity C", gender: "FEMALE" },
    { name: "Celebrity D", gender: "FEMALE" },
    { name: "Celebrity E", gender: "FEMALE" },
    { name: "Celebrity F", gender: "MALE" },
    { name: "Celebrity G", gender: "MALE" },
    { name: "Celebrity H", gender: "MALE" },
    { name: "Celebrity I", gender: "MALE" },
    { name: "Celebrity J", gender: "MALE" },
  ];

  for (const c of samples) {
    const celeb = await db.celebrity.upsert({
      where: { name_gender: { name: c.name, gender: c.gender } },
      update: {},
      create: c,
    });
    const existing = await db.image.count({ where: { celebrityId: celeb.id } });
    if (existing >= 5) continue;
    for (let i = existing + 1; i <= 5; i++) {
      await db.image.create({
        data: {
          celebrityId: celeb.id,
          url: `https://picsum.photos/seed/${celeb.id}-${i}/600/800`,
          width: 600,
          height: 800,
          uploadedById: admin.id,
          status: "APPROVED",
        },
      });
    }
  }

  console.log(`Seeded admin=${admin.email} and ${samples.length} celebrities × 5 images.`);
  console.log(`Login: ${adminEmail} / ${adminPassword}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
