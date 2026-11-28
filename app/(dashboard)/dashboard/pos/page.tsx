"use client";

import { LoadingCards } from "@/components/dashboard/loading-cards";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth.store";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Minus, Plus, Search, ShoppingCart } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";

interface MenuItem {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  category?: { id: string; name: string } | null;
  categoryId?: string | null;
  categoryName?: string | null;
  isAvailable?: boolean;
}
interface TableItem { id: string; name: string; isOpenForOrdering?: boolean; isOccupied?: boolean }

export default function PosPage() {
  const t = useTranslations("liveOps");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const role = useAuthStore((state) => state.user?.role);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const accessToken = useAuthStore((state) => state.accessToken);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [orderType, setOrderType] = useState<"DINE_IN" | "TAKEAWAY">("DINE_IN");
  const [tableId, setTableId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerNote, setCustomerNote] = useState("");
  const [summaryOpen, setSummaryOpen] = useState(false);

  const posQuery = useQuery({
    queryKey: ["pos-menu-tables"],
    enabled: isHydrated && Boolean(accessToken),
    queryFn: async () => {
      const [menuResponse, tablesResponse, hotelResponse] = await Promise.all([
        api.get<unknown>("/menu/items", { params: { isAvailable: true } }),
        api.get<unknown>("/tables"),
        api.get<unknown>("/hotels/me").catch(() => ({ data: null })),
      ]);
      const menuPayload = menuResponse.data as unknown[] | { items?: unknown[] };
      const tablePayload = tablesResponse.data as unknown[] | { items?: unknown[] };
      const hotelPayload = hotelResponse.data as { vatPercentage?: number } | null;
      return {
        items: (Array.isArray(menuPayload) ? menuPayload : menuPayload.items ?? []) as MenuItem[],
        tables: (Array.isArray(tablePayload) ? tablePayload : tablePayload.items ?? []) as TableItem[],
        vatPercentage: Number(hotelPayload?.vatPercentage ?? 0),
      };
    },
  });

  const items = useMemo(() => posQuery.data?.items ?? [], [posQuery.data?.items]);
  const categories = useMemo(
    () => Array.from(new Map(items.map((item) => {
      const id = item.category?.id ?? item.categoryId ?? item.categoryName ?? "UNCATEGORIZED";
      const name = item.category?.name ?? item.categoryName ?? t("uncategorized");
      return [id, name] as const;
    })).entries()),
    [items, t],
  );
  const visibleItems = items.filter((item) => {
    const itemCategory = item.category?.id ?? item.categoryId ?? item.categoryName ?? "UNCATEGORIZED";
    return (category === "ALL" || itemCategory === category) &&
      item.name.toLowerCase().includes(search.trim().toLowerCase());
  });
  const cartItems = items.filter((item) => (cart[item.id] ?? 0) > 0);
  const subtotal = cartItems.reduce((sum, item) => sum + item.price * (cart[item.id] ?? 0), 0);
  const vatPercentage = posQuery.data?.vatPercentage ?? 0;
  const vatAmount = subtotal * (vatPercentage / 100);
  const grandTotal = subtotal + vatAmount;
  const cartCount = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
  const money = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 2,
  });

  const createOrder = useMutation({
    mutationFn: () =>
      api.post("/orders", {
        orderType,
        tableId: orderType === "DINE_IN" ? tableId : undefined,
        customerName: customerName.trim() || undefined,
        customerPhone: customerPhone.trim() || undefined,
        customerNote: customerNote.trim() || undefined,
        items: cartItems.map((item) => ({ menuItemId: item.id, quantity: cart[item.id] })),
      }),
    onSuccess: () => {
      toast.success(t("orderCreated"));
      setCart({});
      setTableId("");
      setCustomerName("");
      setCustomerPhone("");
      setCustomerNote("");
      setSummaryOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
      void queryClient.invalidateQueries({ queryKey: ["tables"] });
    },
    onError: () => toast.error(t("orderCreateFailed")),
  });
  const canUsePos = role === "OWNER" || role === "MANAGER" || role === "WAITER";

  if (!canUsePos) {
    return <Alert><AlertTitle>{t("accessRestricted")}</AlertTitle><AlertDescription>{t("accessRestrictedDescription")}</AlertDescription></Alert>;
  }
  if (posQuery.isPending) return <div className="space-y-5"><h1 className="text-2xl font-semibold">{t("manualPosTitle")}</h1><LoadingCards count={6} /></div>;
  if (posQuery.isError) return <Alert variant="destructive"><AlertTitle>{t("loadErrorTitle")}</AlertTitle><AlertDescription>{t("loadErrorDescription")}</AlertDescription></Alert>;

  const setQuantity = (itemId: string, quantity: number) =>
    setCart((current) => ({ ...current, [itemId]: Math.max(0, quantity) }));

  const summary = (
    <div className="space-y-4">
      <div className="grid grid-cols-2 rounded-lg border p-1">
        <Button type="button" size="sm" variant={orderType === "DINE_IN" ? "secondary" : "ghost"} onClick={() => setOrderType("DINE_IN")}>{t("dineIn")}</Button>
        <Button type="button" size="sm" variant={orderType === "TAKEAWAY" ? "secondary" : "ghost"} onClick={() => setOrderType("TAKEAWAY")}>{t("takeaway")}</Button>
      </div>
      {orderType === "DINE_IN" && (
        <div className="space-y-2">
          <Label htmlFor="pos-table">{t("tableRequired")}</Label>
          <select id="pos-table" className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm" value={tableId} onChange={(event) => setTableId(event.target.value)}>
            <option value="">{t("selectTable")}</option>
            {(posQuery.data?.tables ?? []).filter((table) => table.isOpenForOrdering !== false).map((table) => (
              <option key={table.id} value={table.id}>{table.name}</option>
            ))}
          </select>
        </div>
      )}
      <div className="grid gap-3">
        <div className="space-y-2"><Label htmlFor="customer-name">{t("customerNameOptional")}</Label><Input id="customer-name" value={customerName} onChange={(event) => setCustomerName(event.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="customer-phone">{t("customerPhoneOptional")}</Label><Input id="customer-phone" type="tel" value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="customer-note">{t("customerNoteOptional")}</Label><textarea id="customer-note" rows={2} value={customerNote} onChange={(event) => setCustomerNote(event.target.value)} className="w-full resize-y rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none dark:bg-input/30" /></div>
      </div>
      <div className="max-h-40 space-y-2 overflow-y-auto border-t pt-3">
        {cartItems.map((item) => (
          <div key={item.id} className="flex items-center justify-between gap-2 text-sm">
            <span className="min-w-0 truncate">{cart[item.id]}× {item.name}</span>
            <span className="shrink-0">{money.format(item.price * cart[item.id])}</span>
          </div>
        ))}
        {!cartItems.length && <p className="py-4 text-center text-xs text-muted-foreground">{t("emptyPosCart")}</p>}
      </div>
      <div className="space-y-2 border-t pt-3 text-sm">
        <div className="flex justify-between"><span className="text-muted-foreground">{t("subtotal")}</span><span>{money.format(subtotal)}</span></div>
        {vatPercentage > 0 && <div className="flex justify-between"><span className="text-muted-foreground">{t("vatPercentage", { percentage: vatPercentage })}</span><span>{money.format(vatAmount)}</span></div>}
        <div className="flex justify-between border-t pt-2 font-semibold"><span>{t("grandTotal")}</span><span>{money.format(grandTotal)}</span></div>
      </div>
      <Button className="w-full" disabled={cartCount === 0 || (orderType === "DINE_IN" && !tableId) || createOrder.isPending} onClick={() => createOrder.mutate()}>
        {createOrder.isPending ? t("creatingOrder") : t("createOrder")}
      </Button>
      {createOrder.isSuccess && <Link className="block text-center text-sm text-primary underline" href="/dashboard/orders">{t("viewLiveOrders")}</Link>}
    </div>
  );

  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-semibold">{t("manualPosTitle")}</h1><p className="mt-1 text-sm text-muted-foreground">{t("manualPosDescription")}</p></div>
      <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4 ">
          <div className="relative"><Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-8" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("searchMenu")} /></div>
          <div className="flex gap-1 overflow-x-auto rounded-lg border p-1">
            <Button type="button" size="sm" variant={category === "ALL" ? "secondary" : "ghost"} onClick={() => setCategory("ALL")}>{t("allCategories")}</Button>
            {categories.map(([id, name]) => <Button key={id} type="button" size="sm" variant={category === id ? "secondary" : "ghost"} onClick={() => setCategory(id)}>{name}</Button>)}
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleItems.map((item) => {
              const quantity = cart[item.id] ?? 0;
              return (
                <Card key={item.id} className="cursor-pointer" onClick={() => setQuantity(item.id, quantity + 1)}>
                  <CardHeader><CardTitle className="truncate">{item.name}</CardTitle></CardHeader>
                  <CardContent>
                    {item.description && <p className="mb-3 line-clamp-2 min-h-10 text-xs text-muted-foreground">{item.description}</p>}
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{money.format(item.price)}</span>
                      {quantity > 0 ? (
                        <div className="flex items-center gap-1" onClick={(event) => event.stopPropagation()}>
                          <Button type="button" size="icon-sm" variant="outline" aria-label={t("decrease")} onClick={() => setQuantity(item.id, quantity - 1)}><Minus /></Button>
                          <span className="w-6 text-center font-semibold">{quantity}</span>
                          <Button type="button" size="icon-sm" variant="outline" aria-label={t("increase")} onClick={() => setQuantity(item.id, quantity + 1)}><Plus /></Button>
                        </div>
                      ) : <Button type="button" size="sm" variant="outline" onClick={() => setQuantity(item.id, 1)}><Plus />{t("add")}</Button>}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          {!visibleItems.length && <p className="py-12 text-center text-sm text-muted-foreground">{t("noMenuItems")}</p>}
        </div>

        <Card className="hidden h-fit md:block ">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShoppingCart className="size-4" />{t("orderSummary")}</CardTitle>
          </CardHeader>
          <CardContent>{summary}</CardContent>
        </Card>
      </div>
      <div className="fixed right-4 bottom-20 z-30 md:hidden">
        <Sheet open={summaryOpen} onOpenChange={setSummaryOpen}>
          <SheetTrigger render={<Button size="lg" className="rounded-full shadow-lg"><ShoppingCart />{t("cart")} · {cartCount}</Button>} />
          <SheetContent side="bottom" className="max-h-[92dvh] overflow-y-auto rounded-t-2xl">
            <SheetHeader><SheetTitle>{t("orderSummary")}</SheetTitle></SheetHeader>
            <div className="px-4 pb-5">{summary}</div>
          </SheetContent>
        </Sheet>
      </div>
    </div>
  );
}
