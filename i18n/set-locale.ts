"use server";

import { cookies } from "next/headers";
import type { Locale } from "./request";

export async function setLocale(locale: Locale) {
  const cookieStore = await cookies();
  cookieStore.set("EASYMENU_LOCALE", locale, {
    path: "/",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
  });
}
