import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

const MAX_COMPARE_ITEMS = 3;
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

const sanitizeStoredItems = (items) => {
  if (!Array.isArray(items)) {
    return [];
  }

  const seenIds = new Set();
  const sanitized = [];
  let categoryId = "";

  for (const item of items) {
    const id = typeof item?.id === "string" ? item.id.toLowerCase() : "";
    const itemCategory =
      typeof item?.categoryId === "string" ? item.categoryId.toLowerCase() : "";
    if (
      !OBJECT_ID_PATTERN.test(id) ||
      !OBJECT_ID_PATTERN.test(itemCategory) ||
      seenIds.has(id) ||
      (categoryId && categoryId !== itemCategory)
    ) {
      continue;
    }

    seenIds.add(id);
    categoryId = itemCategory;
    sanitized.push({
      id,
      categoryId: itemCategory,
      title: typeof item.title === "string" ? item.title.slice(0, 180) : "",
      image: typeof item.image === "string" ? item.image.slice(0, 500) : "",
    });

    if (sanitized.length === MAX_COMPARE_ITEMS) {
      break;
    }
  }

  return sanitized;
};

const compareStore = create(
  persist(
    (set, get) => ({
      items: [],

      add: (product) => {
        const id =
          typeof product?._id === "string"
            ? product._id.toLowerCase()
            : String(product?._id || "").toLowerCase();
        const categoryId = String(product?.category_id || "").toLowerCase();
        const items = get().items;

        if (
          !OBJECT_ID_PATTERN.test(id) ||
          !OBJECT_ID_PATTERN.test(categoryId)
        ) {
          return { ok: false, reason: "invalid" };
        }
        if (items.some((item) => item.id === id)) {
          return { ok: false, reason: "already" };
        }
        if (items.length >= MAX_COMPARE_ITEMS) {
          return { ok: false, reason: "full" };
        }
        if (items[0] && items[0].categoryId !== categoryId) {
          return { ok: false, reason: "category" };
        }

        set({
          items: sanitizeStoredItems([
            ...items,
            {
              id,
              categoryId,
              title: product?.title,
              image: product?.images?.[0],
            },
          ]),
        });
        return { ok: true };
      },

      remove: (id) =>
        set((state) => ({
          items: state.items.filter((item) => item.id !== String(id)),
        })),

      clear: () => set({ items: [] }),
    }),
    {
      name: "instrument-product-comparison",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
      migrate: (persistedState) => ({
        items: sanitizeStoredItems(persistedState?.items),
      }),
      merge: (persistedState, currentState) => ({
        ...currentState,
        items: sanitizeStoredItems(persistedState?.items),
      }),
    }
  )
);

export default compareStore;
