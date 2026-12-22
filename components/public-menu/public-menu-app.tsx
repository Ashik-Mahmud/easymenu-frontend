"use client";

import { LanguageToggle } from "@/components/layout/language-toggle";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { CartCheckoutSheet } from "@/components/public-menu/cart-checkout-sheet";
import { FeedbackSheet } from "@/components/public-menu/feedback-sheet";
import { MenuItemCard } from "@/components/public-menu/menu-item-card";
import { OrderTrackerSheet } from "@/components/public-menu/order-tracker-sheet";
import { ServiceRequestSheet } from "@/components/public-menu/service-request-sheet";
import { EmptyState } from "@/components/shared/empty-state";
import { MenuItemDetailModal } from "@/components/shared/menu-item-detail-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import {
    formatMenuPrice,
    getActiveOrdersSnapshot,
    getActiveOrdersStorageKey,
    notifyActiveOrderChanges,
    subscribeToActiveOrderChanges,
} from "@/lib/public-menu";
import { useCartStore, type CartItem } from "@/stores/cart.store";
import type { PublicMenuItem, PublicMenuResponse, PublicOrder } from "@/types/public-menu.types";
import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  MessageSquareHeart,
  Search,
  SearchX,
  ShoppingBag,
  UtensilsCrossed,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";

const EMPTY_CART: CartItem[] = [];
const EMPTY_ORDER_IDS: string[] = [];
const EMPTY_ORDER_SNAPSHOT = () => "[]";
type PublicMenuItemWithCategory = PublicMenuItem & { category?: { name: string } };

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

export function PublicMenuApp({ qrToken }: { qrToken: string }) {
  const t = useTranslations("publicMenu");
  const empty = useTranslations("emptyState");
  const reviews = useTranslations("reviews");
  const locale = useLocale();
  const cartItems = useCartStore((state) => state.carts[qrToken] ?? EMPTY_CART);
  const setCart = useCartStore((state) => state.setCart);
  const clearCart = useCartStore((state) => state.clearCart);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [cartOpen, setCartOpen] = useState(false);
  const [serviceOpen, setServiceOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<PublicMenuItemWithCategory | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const finishedOrderIds = useRef(new Set<string>());
  const subscribeToOrders = useCallback(
    (onChange: () => void) => subscribeToActiveOrderChanges(onChange),
    [],
  );
  const getOrdersSnapshot = useCallback(() => getActiveOrdersSnapshot(qrToken), [qrToken]);
  const storedOrderIds = useSyncExternalStore(
    subscribeToOrders,
    getOrdersSnapshot,
    EMPTY_ORDER_SNAPSHOT,
  );
  const activeOrderIds = useMemo(() => {
    try {
      const parsed: unknown = JSON.parse(storedOrderIds);
      return isStringArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }, [storedOrderIds]);
  const safeActiveOrderIds = activeOrderIds ?? EMPTY_ORDER_IDS;

  const menuQuery = useQuery({
    queryKey: ["public-menu", qrToken],
    queryFn: async () => {
      const response = await api.get<PublicMenuResponse>(`/public/menu/${encodeURIComponent(qrToken)}`);
      return response.data;
    },
    retry: false,
  });
  const menu = menuQuery.data;
  const checkoutItems = useMemo(
    () => cartItems.map((item) => ({ ...item, quantity: Math.min(Math.max(Math.floor(item.quantity), 1), 20) })),
    [cartItems],
    
  );


  useEffect(() => {
    if (activeOrderIds === null) toast.error(t("orderHistoryCouldNotLoad"));
  }, [activeOrderIds, t]);

  const visibleCategories = useMemo(() => {
    if (!menu) return [];
    const query = search.trim().toLocaleLowerCase(locale);
    return [...menu.categories]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((category) => ({
        ...category,
        items: category.items.filter((item) => {
          if (!query) return true;
          return `${item.name} ${item.description ?? ""}`.toLocaleLowerCase(locale).includes(query);
        }),
      }))
      .filter((category) => category.items.length > 0);
  }, [locale, menu, search]);

  const itemCount = checkoutItems.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = checkoutItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const updateCartQuantity = useCallback(
    (itemId: string, quantity: number) => {
      const currentItems = useCartStore.getState().carts[qrToken] ?? EMPTY_CART;
      if (quantity <= 0) {
        setCart(qrToken, currentItems.filter((item) => item.id !== itemId));
        return;
      }
      setCart(
        qrToken,
        currentItems.map((item) => (item.id === itemId ? { ...item, quantity: Math.min(quantity, 20) } : item)),
      );
    },
    [qrToken, setCart],
  );

  function addToCart(item: PublicMenuResponse["categories"][number]["items"][number]) {
    if (!menu?.canOrder) {
      toast.info(t("tableLocked"));
      return;
    }
    if (!item.isAvailable) return;
    const currentItems = useCartStore.getState().carts[qrToken] ?? EMPTY_CART;
    const existing = currentItems.find((cartItem) => cartItem.id === item.id);
    if (existing) {
      updateCartQuantity(item.id, existing.quantity + 1);
      return;
    }
    setCart(qrToken, [
      ...currentItems,
      { id: item.id, name: item.name, price: item.price, quantity: 1 },
    ]);
  }

  const updateActiveOrders = useCallback((nextIds: string[]) => {
    try {
      window.localStorage.setItem(getActiveOrdersStorageKey(qrToken), JSON.stringify(nextIds));
      notifyActiveOrderChanges();
    } catch {
      toast.error(t("orderTrackSaveFailed"));
    }
  }, [qrToken, t]);

  function handleOrderCreated(order: PublicOrder) {
    updateActiveOrders([order.id, ...safeActiveOrderIds.filter((id) => id !== order.id)]);
    clearCart(qrToken);
    setCartOpen(false);
    setSelectedOrderId(order.id);
    setTrackerOpen(true);
  }

  const finishOrder = useCallback((orderId: string) => {
    if (trackerOpen && selectedOrderId === orderId) {
      finishedOrderIds.current.add(orderId);
      return;
    }
    const nextOrders = safeActiveOrderIds.filter((id) => id !== orderId);
    if (nextOrders.length !== safeActiveOrderIds.length) updateActiveOrders(nextOrders);
    if (selectedOrderId === orderId) setSelectedOrderId(null);
  }, [safeActiveOrderIds, selectedOrderId, trackerOpen, updateActiveOrders]);

  const handleTrackerOpenChange = useCallback((open: boolean) => {
    setTrackerOpen(open);
    if (open) return;

    const finishedIds = finishedOrderIds.current;
    const nextOrders = safeActiveOrderIds.filter((id) => !finishedIds.has(id));
    if (nextOrders.length !== safeActiveOrderIds.length) updateActiveOrders(nextOrders);
    setSelectedOrderId((current) => current && finishedIds.has(current) ? null : current);
    finishedOrderIds.current = new Set();
  }, [safeActiveOrderIds, updateActiveOrders]);

  function openTracker(orderId?: string) {
    setSelectedOrderId(orderId ?? safeActiveOrderIds[0] ?? null);
    setTrackerOpen(true);
  }

  if (menuQuery.isPending) {
    return (
      <main className="min-h-dvh bg-background p-4">
        <div className="space-y-5">
          <div className="flex items-center gap-3">
            <Skeleton className="size-11 rounded-xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/3" />
            </div>
            <Skeleton className="size-8 rounded-lg" />
          </div>
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-9 w-full rounded-xl" />
          {[0, 1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-32 w-full rounded-xl" />
          ))}
        </div>
      </main>
    );
  }

  if (menuQuery.isError || !menu) {
    return (
      <main className="grid min-h-dvh place-items-center p-5">
        <EmptyState
          icon={UtensilsCrossed}
          title={t("unavailableTitle")}
          description={t("unavailableDescription")}
          className="max-w-md"
        />
      </main>
    );
  }

  return (
    <main className="min-h-dvh overflow-x-clip bg-background pb-32">
      <header className="sticky top-0 z-30 border-b bg-background/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-3">
          {menu.hotel.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={menu.hotel.logoUrl}
              alt=""
              className="size-11 shrink-0 rounded-xl border bg-card object-cover"
            />
          ) : (
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 font-bold text-primary">
              {menu.hotel.name.trim().charAt(0).toUpperCase()}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-bold">{menu.hotel.name}</h1>
            <Badge variant="secondary" className="mt-1 max-w-full truncate text-[10px]">
              {menu.table.name}
            </Badge>
          </div>
          <div className="flex shrink-0 items-center gap-0.5">
            <LanguageToggle />
            <ThemeToggle />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={reviews("feedbackTitle")}
              title={reviews("feedbackTitle")}
              onClick={() => setFeedbackOpen(true)}
            >
              <MessageSquareHeart />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t("serviceButton")}
              title={t("serviceButton")}
              onClick={() => setServiceOpen(true)}
            >
              <Bell />
            </Button>
          </div>
        </div>
        {menu.hotel.slogan && (
          <p className="mt-2 truncate text-xs text-muted-foreground">{menu.hotel.slogan}</p>
        )}
      </header>

      {!menu.canOrder && (
        <div className="mx-4 mt-3 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2.5 text-xs leading-relaxed text-amber-900 dark:text-amber-200">
          {t("tableLocked")}
        </div>
      )}

      <div className="px-4 pt-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setSelectedCategory("all");
            }}
            placeholder={t("searchPlaceholder")}
            aria-label={t("searchPlaceholder")}
            className="h-10 rounded-xl pl-9"
          />
        </div>
      </div>

      <nav className="sticky top-18 z-20 mt-3 border-b bg-background/95 px-4 py-2 backdrop-blur">
        <div className="flex gap-2 overflow-x-auto scroll-smooth">
          <Button
            type="button"
            variant={selectedCategory === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setSelectedCategory("all");
              document.getElementById("menu-top")?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            {t("allCategories")}
          </Button>
          {visibleCategories.map((category) => (
            <Button
              key={category.id}
              type="button"
              variant={selectedCategory === category.id ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setSelectedCategory(category.id);
                document.getElementById(`category-${category.id}`)?.scrollIntoView({
                  behavior: "smooth",
                  block: "start",
                });
              }}
            >
              {category.name}
            </Button>
          ))}
        </div>
      </nav>

      <div id="menu-top" className="space-y-6 px-4 pb-8 pt-5">
        {visibleCategories.map((category) => (
          <section key={category.id} id={`category-${category.id}`} className="scroll-mt-32 space-y-3">
            <h2 className="text-base font-bold">{category.name}</h2>
            <div className="space-y-3">
              {category.items.map((item) => {
                const quantity = checkoutItems.find((cartItem) => cartItem.id === item.id)?.quantity ?? 0;
                return (
                  <MenuItemCard
                    key={item.id}
                    item={item}
                    quantity={quantity}
                    currency={menu.hotel.currency}
                    locale={locale}
                    canOrder={menu.canOrder}
                    onViewDetails={() => {
                      setSelectedItem({ ...item, category: { name: category.name } });
                      setDetailOpen(true);
                    }}
                    onAdd={() => addToCart(item)}
                    onDecrement={() => updateCartQuantity(item.id, quantity - 1)}
                    onIncrement={() => updateCartQuantity(item.id, quantity + 1)}
                  />
                );
              })}
            </div>
          </section>
        ))}
        {visibleCategories.length === 0 && (
          <EmptyState
            icon={search.trim() ? SearchX : UtensilsCrossed}
            title={search.trim() ? empty("noMatchesTitle") : t("emptyMenuTitle")}
            description={search.trim() ? empty("noMatchesDescription") : t("emptyMenuDescription")}
            action={search.trim() ? {
              label: empty("clearFilters"),
              onClick: () => { setSearch(""); setSelectedCategory("all"); },
            } : undefined}
          />
        )}
      </div>

      {(safeActiveOrderIds.length > 0 || (trackerOpen && selectedOrderId)) && (
        <div className={`fixed left-1/2 z-40 w-[min(calc(100%-2rem),28rem)] -translate-x-1/2 ${itemCount > 0 && menu.canOrder ? "bottom-20" : "bottom-4"}`}>
          <Button
            type="button"
            variant="secondary"
            className="w-full justify-between rounded-full border bg-card/95 shadow-lg backdrop-blur"
            onClick={() => openTracker()}
          >
            <span className="flex min-w-0 items-center gap-2">
              <span className="relative size-2 shrink-0 rounded-full bg-emerald-500">
                <span className="absolute inset-0 animate-ping rounded-full bg-emerald-500/70" />
              </span>
              <span className="truncate">
                {t("trackOrder", { number: safeActiveOrderIds[0]?.slice(-6) ?? selectedOrderId?.slice(-6) ?? "" })}
              </span>
            </span>
            <span aria-hidden="true">→</span>
          </Button>
        </div>
      )}

      {itemCount > 0 && menu.canOrder && (
        <div className="fixed bottom-4 left-1/2 z-40 w-[min(calc(100%-2rem),28rem)] -translate-x-1/2">
          <Button
            type="button"
            className="h-12 w-full justify-between rounded-full px-5 shadow-lg"
            onClick={() => setCartOpen(true)}
          >
            <span className="flex items-center gap-2">
              <ShoppingBag className="size-4" />
              <span className="grid size-5 place-items-center rounded-full bg-primary-foreground/20 text-xs">
                {itemCount}
              </span>
              {t("viewCart")}
            </span>
            <span className="tabular-nums">{formatMenuPrice(cartSubtotal, menu.hotel.currency, locale)}</span>
          </Button>
        </div>
      )}

      <CartCheckoutSheet
        qrToken={qrToken}
        menu={menu}
        items={checkoutItems}
        open={cartOpen}
        onOpenChange={setCartOpen}
        onQuantityChange={updateCartQuantity}
        onOrderCreated={handleOrderCreated}
      />
      <ServiceRequestSheet
        qrToken={qrToken}
        canOrder={menu.canOrder}
        open={serviceOpen}
        onOpenChange={setServiceOpen}
      />
      <FeedbackSheet
        qrToken={qrToken}
        open={feedbackOpen}
        onOpenChange={setFeedbackOpen}
      />
      <OrderTrackerSheet
        qrToken={qrToken}
        currency={menu.hotel.currency}
        hotel={{
          name: menu.hotel.name,
          slogan: menu.hotel.slogan,
          address: menu.hotel.address,
          phone: menu.hotel.phone,
          tableName: menu.table.name,
        }}
        orderIds={safeActiveOrderIds}
        requestedOrderId={selectedOrderId}
        open={trackerOpen}
        onOpenChange={handleTrackerOpenChange}
        onSelectOrder={setSelectedOrderId}
        onOrderFinished={finishOrder}
      />
      {selectedItem && (
        <MenuItemDetailModal
          item={selectedItem}
          open={detailOpen}
          onOpenChange={setDetailOpen}
          currency={menu.hotel.currency}
          mode="public"
          qrToken={qrToken}
          canOrder={menu.canOrder}
          quantityInCart={checkoutItems.find((cartItem) => cartItem.id === selectedItem.id)?.quantity ?? 0}
          onAddToCart={() => addToCart(selectedItem)}
          onUpdateQuantity={(quantity) => updateCartQuantity(selectedItem.id, quantity)}
        />
      )}
    </main>
  );
}
