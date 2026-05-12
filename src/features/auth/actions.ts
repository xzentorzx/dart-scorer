"use server";

import { hash } from "bcryptjs";
import { redirect } from "next/navigation";

import { db } from "@/lib/db";
import { signUpSchema } from "@/lib/validations/auth";

export async function signUpAction(formData: FormData) {
  const parsed = signUpSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    displayName: formData.get("displayName"),
    handle: formData.get("handle"),
    bio: formData.get("bio") || "",
  });

  if (!parsed.success) {
    return;
  }

  const { email, password, displayName, handle, bio } = parsed.data;

  const existing = await db.user.findFirst({
    where: {
      OR: [{ email }, { handle }],
    },
  });

  if (existing) {
    return;
  }

  const passwordHash = await hash(password, 12);

  await db.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email,
        passwordHash,
        displayName,
        handle,
      },
    });

    await tx.profile.create({
      data: {
        userId: user.id,
        bio,
      },
    });
  });

  redirect("/sign-in?created=1");
}
