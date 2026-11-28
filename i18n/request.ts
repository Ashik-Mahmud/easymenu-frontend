import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";

export const locales = ["bn", "en"] as const;
export type Locale = (typeof locales)[number];

export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const localeCookie = cookieStore.get("EASYMENU_LOCALE")?.value;
  const locale: Locale = locales.includes(localeCookie as Locale)
    ? (localeCookie as Locale)
    : "bn";

  return {
    locale,
    messages: (await import(`@/messages/${locale}.json`)).default,
  };
});
