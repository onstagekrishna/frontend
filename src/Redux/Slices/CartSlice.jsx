
import { createSlice } from "@reduxjs/toolkit";

// Get consistent product ID
const getProductId = (item) =>
  item?.product_id ?? item?._id ?? item?.id ?? null;

// Load cart from localStorage
const loadCart = () => {
  try {
    const data = localStorage.getItem("cart");
    const parsedData = data ? JSON.parse(data) : [];

    if (!Array.isArray(parsedData)) return [];

    // Normalize product IDs and quantities
    const uniqueItems = new Map();

    parsedData.forEach((item) => {
      const id = getProductId(item);
      if (id === null) return;

      const stock = Number(
        item.Product_Quantity ?? item.stock ?? 0
      );

      let quantity = Math.max(1, Number(item.quantity) || 1);

      if (stock > 0) {
        quantity = Math.min(quantity, stock);
      }

      uniqueItems.set(String(id), {
        ...item,
        product_id: id,
        quantity,
      });
    });

    return Array.from(uniqueItems.values());
  } catch (error) {
    console.error("Cart loading error:", error);
    return [];
  }
};

// Save cart
const saveCart = (items) => {
  try {
    localStorage.setItem("cart", JSON.stringify(items));
  } catch (error) {
    console.error("Cart saving error:", error);
  }
};

// Get available stock
const getStock = (item) => {
  const value = item?.Product_Quantity ?? item?.stock;

  if (value === undefined || value === null || value === "") {
    return 0;
  }

  return Math.max(0, Number(value) || 0);
};

const initialState = {
  items: loadCart(),
};

const cartSlice = createSlice({
  name: "Cart",
  initialState,

  reducers: {
    addToCart: (state, action) => {
      const item = action.payload;
      if (!item) return;

      const productId = getProductId(item);
      if (productId === null) {
        console.warn("Cart: Product ID is missing", item);
        return;
      }

      const price = Number(
        item.Product_price ??
        item.Selling_price ??
        item.Sale_price ??
        item.price ??
        0
      );

      if (!Number.isFinite(price) || price <= 0) {
        console.warn("Cart: Invalid product price", item);
        return;
      }

      const requestedQty = Math.max(
        1,
        Number(item.quantity) || 1
      );

      const stock = getStock(item);

      // Avoid adding products with explicitly zero stock
      const stockValue =
        item.Product_Quantity ?? item.stock;

      if (
        stockValue !== undefined &&
        stockValue !== null &&
        stockValue !== "" &&
        stock === 0
      ) {
        return;
      }

      const existing = state.items.find(
        (product) =>
          String(getProductId(product)) === String(productId)
      );

      if (existing) {
        const currentQty = Math.max(
          1,
          Number(existing.quantity) || 1
        );

        const nextQty = currentQty + requestedQty;

        existing.quantity =
          stock > 0 ? Math.min(nextQty, stock) : nextQty;
      } else {
        state.items.push({
          ...item,
          product_id: productId,
          Product_price: price,
          Product_Quantity: stock,
          quantity:
            stock > 0
              ? Math.min(requestedQty, stock)
              : requestedQty,
        });
      }

      saveCart(state.items);
    },

    remove: (state, action) => {
      state.items = state.items.filter(
        (item) =>
          String(getProductId(item)) !== String(action.payload)
      );

      saveCart(state.items);
    },

    increaseQty: (state, action) => {
      const item = state.items.find(
        (product) =>
          String(getProductId(product)) === String(action.payload)
      );

      if (!item) return;

      const stock = getStock(item);
      const currentQty = Math.max(
        1,
        Number(item.quantity) || 1
      );

      if (stock > 0 && currentQty >= stock) return;

      item.quantity = currentQty + 1;
      saveCart(state.items);
    },

    decreaseQty: (state, action) => {
      const item = state.items.find(
        (product) =>
          String(getProductId(product)) === String(action.payload)
      );

      if (!item) return;

      const currentQty = Math.max(
        1,
        Number(item.quantity) || 1
      );

      if (currentQty > 1) {
        item.quantity = currentQty - 1;
        saveCart(state.items);
      }
    },

    clearCart: (state) => {
      state.items = [];
      saveCart([]);
    },
  },
});

export const {
  addToCart,
  remove,
  increaseQty,
  decreaseQty,
  clearCart,
} = cartSlice.actions;

export default cartSlice.reducer;
