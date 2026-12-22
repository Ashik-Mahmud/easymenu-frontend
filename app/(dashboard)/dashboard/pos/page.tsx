"use client";

import { LoadingCards } from "@/components/dashboard/loading-cards";
import { EmptyState } from "@/components/shared/empty-state";
import { MenuItemDetailModal } from "@/components/shared/menu-item-detail-modal";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useDebounce } from "@/hooks/use-debounce";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import { normalizePaginatedResponse } from "@/types/pagination.types";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock, Eye, Minus, Plus, Search, SearchX, ShoppingCart, UtensilsCrossed } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { useState } from "react";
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
  preparationTime?: number | null;
  imageUrl?: string | null;
}
interface MenuCategory { id: string; name: string }
interface TableItem { id: string; name: string; isOpenForOrdering?: boolean; isOccupied?: boolean }

export default function PosPage() {
  const t = useTranslations("liveOps");
  const shared = useTranslations("shared");
  const empty = useTranslations("emptyState");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const role = useAuthStore((state) => state.user?.role);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const accessToken = useAuthStore((state) => state.accessToken);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartCatalog, setCartCatalog] = useState<Record<string, MenuItem>>({});
  const [orderType, setOrderType] = useState<"DINE_IN" | "TAKEAWAY">("DINE_IN");
  const [tableId, setTableId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerNote, setCustomerNote] = useState("");
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const debouncedSearch = useDebounce(search);

  const menuQuery = useQuery({
    queryKey: ["pos-menu-items", 1, 50, true, debouncedSearch, category],
    enabled: isHydrated && Boolean(accessToken),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const params: Record<string, string | number | boolean> = {
        page: 1,
        limit: 50,
        isAvailable: true,
      };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (category !== "ALL") params.categoryId = category;
      const response = await api.get<unknown>("/menu/items", { params });
      return normalizePaginatedResponse<MenuItem>(response.data, 1, 50);
    },
  });
  const categoriesQuery = useQuery({
    queryKey: ["menu-categories", 1, 100],
    enabled: isHydrated && Boolean(accessToken),
    queryFn: async () => {
      const response = await api.get<unknown>("/menu/categories", { params: { page: 1, limit: 100 } });
      return normalizePaginatedResponse<MenuCategory>(response.data, 1, 100);
    },
  });
  const supportQuery = useQuery({
    queryKey: ["pos-support-data", 1, 100],
    enabled: isHydrated && Boolean(accessToken),
    queryFn: async () => {
      const [tablesResponse, hotelResponse] = await Promise.all([
        api.get<unknown>("/tables", { params: { page: 1, limit: 100 } }),
        api.get<unknown>("/hotels/me").catch(() => ({ data: null })),
      ]);
      const hotelPayload = hotelResponse.data as { vatPercentage?: number } | null;
      return {
        tables: normalizePaginatedResponse<TableItem>(tablesResponse.data, 1, 100).items,
        vatPercentage: Number(hotelPayload?.vatPercentage ?? 0),
      };
    },
  });

  const items = menuQuery.data?.items ?? [];
  const categories = categoriesQuery.data?.items ?? [];
  const visibleItems = items;
  const cartItems = Object.entries(cart)
    .filter(([, quantity]) => quantity > 0)
    .map(([itemId]) => cartCatalog[itemId])
    .filter((item): item is MenuItem => Boolean(item));
  const subtotal = cartItems.reduce((sum, item) => sum + item.price * (cart[item.id] ?? 0), 0);
  const vatPercentage = supportQuery.data?.vatPercentage ?? 0;
  const vatAmount = subtotal * (vatPercentage / 100);
  const grandTotal = subtotal + vatAmount;
  const cartCount = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
  const hasMenuFilters = Boolean(search.trim()) || category !== "ALL";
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
  if (menuQuery.isPending || categoriesQuery.isPending || supportQuery.isPending) return <div className="space-y-5"><h1 className="text-2xl font-semibold">{t("manualPosTitle")}</h1><LoadingCards count={6} /></div>;
  if (menuQuery.isError || categoriesQuery.isError || supportQuery.isError) return <Alert variant="destructive"><AlertTitle>{t("loadErrorTitle")}</AlertTitle><AlertDescription>{t("loadErrorDescription")}</AlertDescription></Alert>;

  const setQuantity = (item: MenuItem, quantity: number) => {
    setCartCatalog((current) => ({ ...current, [item.id]: item }));
    setCart((current) => ({ ...current, [item.id]: Math.max(0, quantity) }));
  };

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
            {(supportQuery.data?.tables ?? []).filter((table) => table.isOpenForOrdering !== false).map((table) => (
              <option key={table.id} value={table.id}>{table.name}</option>
            ))}
          </select>
        </div>
      )}
      <div className="grid gap-3">
        <div className="space-y-2"><Label htmlFor="customer-name">{t("customerNameOptional")}</Label><Input id="customer-name" value={customerName} onChange={(event) => setCustomerName(event.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="customer-phone">{t("customerPhoneOptional")}</Label><Input id="customer-phone" type="tel" value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} /><p className="text-xs text-muted-foreground">{t("smsPhoneOptional")}</p></div>
        <div className="space-y-2"><Label htmlFor="customer-note">{t("customerNoteOptional")}</Label><textarea id="customer-note" rows={2} value={customerNote} onChange={(event) => setCustomerNote(event.target.value)} className="w-full resize-y rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none dark:bg-input/30" /></div>
      </div>
      <div className="max-h-40 space-y-2 overflow-y-auto border-t pt-3">
        {cartItems.map((item) => (
          <div key={item.id} className="flex items-center justify-between gap-2 text-sm">
            <span className="min-w-0 truncate">{cart[item.id]}× {item.name}</span>
            <span className="shrink-0">{money.format(item.price * cart[item.id])}</span>
          </div>
        ))}
        {!cartItems.length && (
          <EmptyState
            compact
            icon={ShoppingCart}
            title={t("emptyPosCart")}
            description={empty("cartEmptyDescription")}
          />
        )}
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
            {categories.map((menuCategory) => <Button key={menuCategory.id} type="button" size="sm" variant={category === menuCategory.id ? "secondary" : "ghost"} onClick={() => setCategory(menuCategory.id)}>{menuCategory.name}</Button>)}
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleItems.map((item) => {
              const quantity = cart[item.id] ?? 0;
              return (
                <Card
                  key={item.id}
                  onClick={() => setQuantity(item, quantity + 1)}
                  className={cn(
                    "group relative cursor-pointer overflow-hidden rounded-xl border bg-card transition-all duration-200 hover:shadow-sm",
                    quantity > 0
                      ? "border-primary/50 ring-1 ring-primary/25"
                      : "border-border/80 hover:border-primary/40"
                  )}
                >
                  {/* Subtle Right-Side Blended Image Overlap (No Extra Height) */}
                  {item.imageUrl && (
                    <div className="pointer-events-none absolute inset-y-0 right-0 w-28 overflow-hidden">
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        loading="lazy"
                        className="h-full w-full object-cover opacity-35 transition-all duration-300 group-hover:scale-105 group-hover:opacity-50 dark:opacity-25 dark:group-hover:opacity-40"
                      />
                      {/* Smooth Left & Bottom Blend into Card Surface */}
                      <div className="absolute inset-0 bg-linear-to-r from-card via-card/70 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 h-10 bg-linear-to-t from-card/90 to-transparent" />
                    </div>
                  )}

                  <div className="relative z-10 flex h-full flex-col justify-between p-3.5">
                    {/* Top: Name, Category/Prep Meta & Description */}
                    <div className={cn(item.imageUrl && "pr-14")}>
                      <div className="flex items-center gap-1.5">
                        <h3 className="truncate text-sm font-semibold tracking-tight text-foreground">
                          {item.name}
                        </h3>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          className="h-7 w-7 shrink-0 text-muted-foreground"
                          aria-label={`${shared("viewDetails")}: ${item.name}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelectedItem(item);
                            setDetailOpen(true);
                          }}
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                      </div>

                      {(item.category?.name || item.preparationTime) && (
                        <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-foreground">
                          {item.category?.name && (
                            <span className="truncate">{item.category.name}</span>
                          )}
                          {item.category?.name && item.preparationTime ? <span>•</span> : null}
                          {item.preparationTime ? (
                            <span className="inline-flex shrink-0 items-center gap-0.5">
                              <Clock className="h-3 w-3" />
                              {item.preparationTime}m
                            </span>
                          ) : null}
                        </div>
                      )}

                      {item.description && (
                        <p className="mt-1.5 line-clamp-2 min-h-8 text-xs text-muted-foreground">
                          {item.description}
                        </p>
                      )}
                    </div>

                    {/* Bottom: Price & Quantity Control */}
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-foreground">
                        {money.format(item.price)}
                      </span>

                      <div onClick={(event) => event.stopPropagation()}>
                        {quantity > 0 ? (
                          <div className="inline-flex items-center gap-1 rounded-lg border border-primary/30 bg-background/90 p-0.5 backdrop-blur-sm">
                            <Button
                              type="button"
                              size="icon-sm"
                              variant="ghost"
                              className="h-6 w-6 rounded-md text-primary hover:bg-primary/15"
                              aria-label={t("decrease")}
                              onClick={() => setQuantity(item, quantity - 1)}
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </Button>
                            <span className="w-5 text-center text-xs font-semibold text-primary">
                              {quantity}
                            </span>
                            <Button
                              type="button"
                              size="icon-sm"
                              variant="ghost"
                              className="h-6 w-6 rounded-md text-primary hover:bg-primary/15"
                              aria-label={t("increase")}
                              onClick={() => setQuantity(item, quantity + 1)}
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 gap-1 rounded-lg bg-background/85 px-2.5 text-xs backdrop-blur-sm hover:bg-primary hover:text-primary-foreground"
                            onClick={() => setQuantity(item, 1)}
                          >
                            <Plus className="h-3.5 w-3.5" />
                            {t("add")}
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
          {!visibleItems.length && (
            <EmptyState
              icon={hasMenuFilters ? SearchX : UtensilsCrossed}
              title={hasMenuFilters ? empty("noMatchesTitle") : empty("menuEmptyTitle")}
              description={hasMenuFilters ? empty("noMatchesDescription") : empty("menuEmptyDescription")}
              action={hasMenuFilters ? {
                label: empty("clearFilters"),
                onClick: () => { setSearch(""); setCategory("ALL"); },
              } : undefined}
            />
          )}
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
      {selectedItem && (
        <MenuItemDetailModal
          item={selectedItem}
          open={detailOpen}
          onOpenChange={setDetailOpen}
          currency="BDT"
          mode="pos"
          quantityInCart={cart[selectedItem.id] ?? 0}
          onAddToCart={() => setQuantity(selectedItem, 1)}
          onUpdateQuantity={(quantity) => setQuantity(selectedItem, Math.min(quantity, 20))}
        />
      )}
    </div>
  );
}
