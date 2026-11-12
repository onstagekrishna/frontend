
import { createSlice } from "@reduxjs/toolkit";

const STORAGE_KEY = "wishlist";

const getProductId = (item) => {
  const product = item?.product ?? item;

  return (
    product?.product_id ??
    product?._id ??
    product?.id ??
    product?.Product_id ??
    product?.productId ??
    product?.sku ??
    null
  );
};

const loadWishlist = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];

    if (!Array.isArray(parsed)) return [];

    const uniqueItems = new Map();

    parsed.forEach((item) => {
      const id = getProductId(item);

      if (id == null) return;

      uniqueItems.set(String(id), {
        ...item,
        product_id: id,
      });
    });

    return Array.from(uniqueItems.values());
  } catch (error) {
    console.error("Could not load wishlist:", error);
    return [];
  }
};

const saveWishlist = (items) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (error) {
    console.error("Could not save wishlist:", error);
  }
};

const initialState = {
  items: loadWishlist(),
};

const wishlistSlice = createSlice({
  name: "wishlist",
  initialState,
  reducers: {
    addToWishlist: (state, action) => {
      const product = action.payload;

      if (!product) return;

      const id = getProductId(product);

      if (id == null) {
        console.error("Wishlist: Product ID missing.", product);
        return;
      }

      const exists = state.items.some(
        (item) => String(getProductId(item)) === String(id)
      );

      if (!exists) {
        state.items.push({
          ...product,
          product_id: id,
        });
      }

      saveWishlist(state.items);
    },

    removeFromWishlist: (state, action) => {
      const id =
        typeof action.payload === "object"
          ? getProductId(action.payload)
          : action.payload;

      if (id == null) return;

      state.items = state.items.filter(
        (item) => String(getProductId(item)) !== String(id)
      );

      saveWishlist(state.items);
    },

    clearWishlist: (state) => {
      state.items = [];
      saveWishlist([]);
    },
  },
});

export const {
  addToWishlist,
  removeFromWishlist,
  clearWishlist,
} = wishlistSlice.actions;

export default wishlistSlice.reducer;
