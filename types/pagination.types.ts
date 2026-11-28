export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  meta: PaginationMeta;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function finiteNumber(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export function normalizePaginatedResponse<T>(
  raw: unknown,
  fallbackPage = 1,
  fallbackLimit = 10,
): PaginatedResponse<T> {
  if (Array.isArray(raw)) {
    const items = raw as T[];
    const limit = Math.max(fallbackLimit, items.length, 1);
    return {
      items,
      meta: {
        total: items.length,
        page: 1,
        limit,
        totalPages: items.length ? 1 : 0,
      },
    };
  }

  const items = isRecord(raw) && Array.isArray(raw.items) ? (raw.items as T[]) : [];
  const rawMeta = isRecord(raw) && isRecord(raw.meta) ? raw.meta : {};
  const total = Math.max(0, finiteNumber(rawMeta.total, items.length));
  const page = Math.max(1, finiteNumber(rawMeta.page, fallbackPage));
  const limit = Math.max(1, finiteNumber(rawMeta.limit, fallbackLimit));
  const totalPages = Math.max(
    0,
    finiteNumber(rawMeta.totalPages, Math.ceil(total / limit)),
  );

  return {
    items,
    meta: { total, page, limit, totalPages },
  };
}
