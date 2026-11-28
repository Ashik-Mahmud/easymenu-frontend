import { PublicMenuApp } from "@/components/public-menu/public-menu-app";

export const instant = false;

export default async function PublicMenuPage({
  params,
}: {
  params: Promise<{ qrToken: string }>;
}) {
  const { qrToken } = await params;
  return <PublicMenuApp qrToken={qrToken} />;
}
