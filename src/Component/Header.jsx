
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  FaHeart,
  FaShoppingCart,
  FaRegUser,
  FaSearch,
  FaBars,
  FaTimes,
  FaMapMarkerAlt,
  FaClock,
  FaEnvelope,
  FaPhoneAlt,
  FaArrowRight,
  FaClipboardList,
  FaTachometerAlt,
  FaSignOutAlt,
} from "react-icons/fa";
import "./Header.css";
import "./SearchBarAdvanced.css";

const LOGO =
  "https://res.cloudinary.com/dfilhi9ku/image/upload/v1758099093/Onstage-Logo-2019-2_2_hdpqa0.png";


const CATEGORIES = [
  {
    name: "Guitars",
    image: "https://pub-8fb728ccc32b4c72a6f05fff3cf3d811.r2.dev/store%20image/OMJM-John-Mayer_f.webp",
  },
  {
    name: "Drums & Drum Accessories",
    image: "https://pub-8fb728ccc32b4c72a6f05fff3cf3d811.r2.dev/store%20image/drum.webp",
  },
  {
    name: "Pro Audio & Studio",
    image: "https://pub-8fb728ccc32b4c72a6f05fff3cf3d811.r2.dev/store%20image/pro%20audio.jpg",
  },
  {
    name: "Piano & Keyboards",
    image: "https://pub-8fb728ccc32b4c72a6f05fff3cf3d811.r2.dev/store%20image/keyboard.jpg",
  },
  {
    name: "Accessories",
    image: "https://pub-8fb728ccc32b4c72a6f05fff3cf3d811.r2.dev/store%20image/accesries.jpg",
  },
  {
    name: "Effects & Pedals",
    image: "https://pub-8fb728ccc32b4c72a6f05fff3cf3d811.r2.dev/store%20image/pedal.jpg",
  },
  {
    name: "Ukuleles",
    image: "https://pub-8fb728ccc32b4c72a6f05fff3cf3d811.r2.dev/store%20image/ukelele.jpg",
  },
  {
    name: "Amplifiers",
    image: "https://pub-8fb728ccc32b4c72a6f05fff3cf3d811.r2.dev/store%20image/amplifier.jpg",
  },
  {
    name: "Harmonica",
    image: "https://pub-8fb728ccc32b4c72a6f05fff3cf3d811.r2.dev/store%20image/harmonica.jpg",
  },
];
const getCategoryHref = (parentCategory, subCategory = "") => {
  const params = new URLSearchParams();
  params.set("type", parentCategory);

  if (subCategory) {
    params.set("subCategory", subCategory);
  }

  params.set("page", "1");
  return `/category?${params.toString()}`;
};

const normalize = (value = "") =>
  String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

function readSavedUser() {
  if (typeof window === "undefined") return null;

  const keys = [
    "user",
    "authUser",
    "currentUser",
    "userInfo",
    "auth",
    "signupData",
  ];

  for (const key of keys) {
    try {
      const raw =
        window.localStorage.getItem(key) ||
        window.sessionStorage.getItem(key);

      if (!raw) continue;

      const parsed = JSON.parse(raw);
      const candidate =
        parsed?.user || parsed?.data?.user || parsed?.data || parsed;

      if (candidate && typeof candidate === "object") {
        const name =
          candidate.fullName ||
          candidate.full_name ||
          candidate.name ||
          [
            candidate.firstName || candidate.first_name,
            candidate.lastName || candidate.last_name,
          ]
            .filter(Boolean)
            .join(" ");

        if (name || candidate.email) {
          return { ...candidate, name: name || candidate.email };
        }
      }
    } catch {
      // Ignore invalid storage values.
    }
  }

  return null;
}

function getDisplayName(user) {
  if (!user) return "";

  const rawName = String(
    user.fullName ||
      user.full_name ||
      user.name ||
      [
        user.firstName || user.first_name,
        user.lastName || user.last_name,
      ]
        .filter(Boolean)
        .join(" ") ||
      user.username ||
      ""
  ).trim();

  if (!rawName) return "";

  const parts = rawName.split(/\s+/).filter(Boolean);

  if (parts.length <= 2) return parts.join(" ");

  return `${parts[0]} ${parts[parts.length - 1]}`;
}

function getInitials(user) {
  const name = getDisplayName(user);

  if (name) {
    const parts = name.split(/\s+/).filter(Boolean);

    if (parts.length > 1) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }

    return parts[0].slice(0, 2).toUpperCase();
  }

  const email = String(user?.email || "").trim();

  return email ? email.slice(0, 2).toUpperCase() : "U";
}

/* SEARCH FORM */
function SearchForm({ products = [] }) {
  const [search, setSearch] = useState("");
  const [focused, setFocused] = useState(false);
  const [apiProducts, setApiProducts] = useState([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const searchRef = useRef(null);
  const cacheRef = useRef(new Map());
  const requestRef = useRef(null);

  const BASE_URL = "https://api.onstage.co.in/api/v1";

  const getName = (p = {}) =>
    p.name ||
    p.title ||
    p.productName ||
    p.product_name ||
    p.Product_Name ||
    p.ProductName ||
    "";

  const getBrand = (p = {}) =>
    p.brand ||
    p.brandName ||
    p.Brand_Name ||
    p.brand_name ||
    p.manufacturer ||
    "";

  const getId = (p = {}) =>
    p._id ||
    p.id ||
    p.productId ||
    p.product_id ||
    p.Product_ID ||
    p.sku ||
    "";

  const getPrice = (p = {}) =>
    p.price ??
    p.sale_price ??
    p.selling_price ??
    p.Product_Price ??
    p.product_price;

  const getImage = (p = {}) =>
    p.image ||
    p.image_url ||
    p.product_image ||
    p.Product_Image ||
    p.thumbnail ||
    p.images?.[0] ||
    p.product_images?.[0] ||
    "";

  const editDistance = (a, b) => {
    if (a === b) return 0;
    if (!a) return b.length;
    if (!b) return a.length;

    let prev = Array.from(
      { length: b.length + 1 },
      (_, i) => i
    );

    for (let i = 1; i <= a.length; i++) {
      const cur = [i];

      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(
          cur[j - 1] + 1,
          prev[j] + 1,
          prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
        );
      }

      prev = cur;
    }

    return prev[b.length];
  };

  const rankedProducts = useMemo(() => {
    const rawQuery = search.trim();
    const q = normalize(rawQuery);

    if (!q) return [];

    const unique = new Map();

    [...apiProducts, ...products].forEach((p) => {
      const key = String(getId(p) || getName(p));

      if (key && !unique.has(key)) {
        unique.set(key, p);
      }
    });

    return [...unique.values()]
      .map((product) => {
        const name = normalize(getName(product));
        const brand = normalize(getBrand(product));
        const id = normalize(getId(product));

        const category = normalize(
          product.Product_Subcategory ||
            product.subcategory ||
            product.category ||
            product.Category_Name ||
            ""
        );

        const haystack = `${name} ${brand} ${id} ${category}`;

        let score = 0;

        if (name === q || brand === q || id === q) {
          score = 100;
        } else if (brand.startsWith(q)) {
          score = 90;
        } else if (name.startsWith(q)) {
          score = 85;
        } else if (id.startsWith(q)) {
          score = 82;
        } else if (haystack.includes(q)) {
          score = 70;
        } else {
          const words = `${getName(product)} ${getBrand(product)} ${getId(product)}`
            .toLowerCase()
            .split(/[^a-z0-9]+/)
            .filter(Boolean);

          const candidates = [
            ...words,
            name,
            brand,
            id,
          ].filter(Boolean);

          const threshold =
            q.length >= 6 ? 2 : q.length >= 4 ? 1 : 0;

          const distance = candidates.length
            ? Math.min(
                ...candidates.map((word) => editDistance(q, word))
              )
            : Infinity;

          if (threshold && distance <= threshold) {
            score = 45 - distance;
          }
        }

        return { product, score };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map((item) => item.product);
  }, [search, apiProducts, products]);

  const categorySuggestions = useMemo(() => {
    const q = normalize(search.trim());

    if (!q) return [];

    return CATEGORIES.flatMap((category) => {
      const found = [];

      if (normalize(category.name).includes(q)) {
        found.push({
          label: category.name,
          parent: "Category",
          href: getCategoryHref(category.name),
        });
      }

      (category.items || []).forEach((item) => {
        if (normalize(item).includes(q)) {
          found.push({
            label: item,
            parent: category.name,
            href: getCategoryHref(category.name, item),
          });
        }
      });

      return found;
    }).slice(0, 5);
  }, [search]);

  useEffect(() => {
    const query = search.trim();

    if (!query) {
      setApiProducts([]);
      setLoadingSuggestions(false);

      if (requestRef.current) {
        requestRef.current.abort();
      }

      return;
    }

    const cacheKey = normalize(query);

    if (cacheRef.current.has(cacheKey)) {
      setApiProducts(cacheRef.current.get(cacheKey));
      return;
    }

    const controller = new AbortController();

    requestRef.current?.abort();
    requestRef.current = controller;

    const timer = window.setTimeout(async () => {
      setLoadingSuggestions(true);

      try {
        const readProducts = async (searchTerm) => {
          const response = await fetch(
            `${BASE_URL}/search-products?q=${encodeURIComponent(searchTerm)}`,
            { signal: controller.signal }
          );

          if (!response.ok) return [];

          const json = await response.json();

          return Array.isArray(json?.data)
            ? json.data
            : Array.isArray(json?.products)
              ? json.products
              : Array.isArray(json?.data?.products)
                ? json.data.products
                : [];
        };

        let list = await readProducts(query);

        if (
          !controller.signal.aborted &&
          list.length === 0 &&
          cacheKey.length >= 3
        ) {
          const fallbackKey = `${cacheKey}::first-letter`;

          if (cacheRef.current.has(fallbackKey)) {
            list = cacheRef.current.get(fallbackKey);
          } else {
            list = await readProducts(query.trim()[0]);
            cacheRef.current.set(fallbackKey, list);
          }
        }

        if (!controller.signal.aborted) {
          cacheRef.current.set(cacheKey, list);
          setApiProducts(list);
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Live search error:", error);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingSuggestions(false);
        }
      }
    }, 180);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [search]);

  const submitSearch = (event) => {
    event?.preventDefault();

    const query = search.trim();

    if (!query) return;

    setFocused(false);
    searchRef.current?.blur();

    window.location.href = `/search?q=${encodeURIComponent(query)}`;
  };

  const allSuggestions = useMemo(() => {
    const list = [];

    categorySuggestions.forEach((item) =>
      list.push({ type: "category", ...item })
    );

    rankedProducts.forEach((product) =>
      list.push({ type: "product", product })
    );

    return list;
  }, [categorySuggestions, rankedProducts]);

  useEffect(() => {
    setActiveIndex(-1);
  }, [search]);

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setFocused(false);
        setActiveIndex(-1);
        searchRef.current?.blur();
      }
    };

    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  const openProduct = (product) => {
    const id = getId(product);
    const slug = product.slug || product.Slug || product.product_slug;
    const name = getName(product);

    setFocused(false);

    window.location.href = slug
      ? `/product/${slug}`
      : id
        ? `/product/${id}`
        : `/search?q=${encodeURIComponent(name || search)}`;
  };

  return (
    <div className="oh-search-wrap oh-search-advanced">
      <form
        className={`oh-search ${focused ? "is-focused" : ""}`}
        onSubmit={submitSearch}
        role="search"
      >
        <button type="submit" aria-label="Search products">
          <FaSearch />
        </button>

        <input
          ref={searchRef}
          type="search"
          value={search}
          placeholder="Search brands, instruments, products..."
          aria-label="Search products and categories"
          aria-expanded={focused && Boolean(search.trim())}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          onFocus={() => setFocused(true)}
          onChange={(event) => setSearch(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" && allSuggestions.length) {
              event.preventDefault();

              setActiveIndex(
                (index) => (index + 1) % allSuggestions.length
              );
            } else if (
              event.key === "ArrowUp" &&
              allSuggestions.length
            ) {
              event.preventDefault();

              setActiveIndex((index) =>
                index <= 0 ? allSuggestions.length - 1 : index - 1
              );
            } else if (event.key === "Enter" && activeIndex >= 0) {
              event.preventDefault();

              const item = allSuggestions[activeIndex];

              if (item?.type === "category") {
                window.location.href = item.href;
              } else if (item?.product) {
                openProduct(item.product);
              }
            } else if (event.key === "Escape") {
              setFocused(false);
            }
          }}
        />

        {search && (
          <button
            type="button"
            className="oh-search-clear"
            aria-label="Clear search"
            onClick={() => {
              setSearch("");
              setApiProducts([]);
              searchRef.current?.focus();
            }}
          >
            <FaTimes />
          </button>
        )}
      </form>

      {focused && search.trim() && (
        <>
          <button
            type="button"
            className="oh-search-dismiss"
            aria-label="Close suggestions"
            onClick={() => setFocused(false)}
          />

          <div className="oh-suggestions oh-suggestions-advanced">
            {loadingSuggestions && (
              <div className="oh-search-loading">
                <span />
                Finding matching products…
              </div>
            )}

            {categorySuggestions.length > 0 && (
              <section className="oh-suggestion-section">
                <p className="oh-suggestion-heading">CATEGORIES</p>

                {categorySuggestions.map((item) => (
                  <a
                    className="oh-suggestion-item"
                    href={item.href}
                    key={`${item.parent}-${item.label}`}
                    onClick={() => setFocused(false)}
                  >
                    <span className="oh-suggestion-icon">
                      <FaSearch />
                    </span>

                    <span className="oh-suggestion-copy">
                      <strong>{item.label}</strong>
                      <small>{item.parent}</small>
                    </span>

                    <FaArrowRight className="oh-suggestion-arrow" />
                  </a>
                ))}
              </section>
            )}

            {rankedProducts.length > 0 && (
              <section className="oh-suggestion-section">
                <p className="oh-suggestion-heading">
                  PRODUCTS & BRANDS
                </p>

                {rankedProducts.map((product, index) => {
                  const name = getName(product) || "View product";
                  const brand = getBrand(product);
                  const price = getPrice(product);
                  const image = getImage(product);
                  const id = getId(product);

                  return (
                    <button
                      type="button"
                      className={`oh-suggestion-item oh-product-suggestion ${
                        allSuggestions.findIndex(
                          (x) =>
                            x.type === "product" &&
                            getId(x.product) === id
                        ) === activeIndex
                          ? "is-active"
                          : ""
                      }`}
                      key={id || `${name}-${index}`}
                      onClick={() => openProduct(product)}
                    >
                      {image ? (
                        <img
                          className="oh-suggestion-product-image"
                          src={image}
                          alt=""
                          loading="lazy"
                        />
                      ) : (
                        <span className="oh-suggestion-product-placeholder">
                          <FaSearch />
                        </span>
                      )}

                      <span className="oh-suggestion-copy">
                        <strong>{name}</strong>
                        {brand && <small>{brand}</small>}
                      </span>

                      {price != null && price !== "" && (
                        <span className="oh-suggestion-price">
                          ₹{Number(price).toLocaleString("en-IN")}
                        </span>
                      )}
                    </button>
                  );
                })}
              </section>
            )}

            {!categorySuggestions.length &&
              !rankedProducts.length &&
              !loadingSuggestions && (
                <div className="oh-no-suggestions">
                  <FaSearch />
                  <p>No exact match found</p>
                  <small>
                    Try a brand, model number, SKU or a shorter spelling.
                  </small>
                </div>
              )}

            <button
              type="button"
              className="oh-search-all"
              onClick={() => submitSearch()}
            >
              Search for &quot;{search.trim()}&quot;
              <FaArrowRight />
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/* MAIN HEADER */
export default function Header({
  wishlistCount,
  cartCount,
  products = [],
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef(null);

  const [currentUser, setCurrentUser] = useState(() => readSavedUser());
  const [savedWishlistCount, setSavedWishlistCount] = useState(0);
  const [savedCartCount, setSavedCartCount] = useState(0);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const closeMenu = () => {
    setMenuOpen(false);
  };

  useEffect(() => {
    const syncAuthAndCounts = () => {
      setCurrentUser(readSavedUser());

      try {
        const wishlist = JSON.parse(
          localStorage.getItem("wishlist") || "[]"
        );

        const cart = JSON.parse(
          localStorage.getItem("cart") || "[]"
        );

        const wishlistItems = Array.isArray(wishlist)
          ? wishlist
          : wishlist?.items || [];

        const cartItems = Array.isArray(cart)
          ? cart
          : cart?.items || [];

        setSavedWishlistCount(wishlistItems.length);

        setSavedCartCount(
          cartItems.reduce(
            (total, item) =>
              total +
              Math.max(
                1,
                Number(item.quantity || item.qty || 1)
              ),
            0
          )
        );
      } catch {
        setSavedWishlistCount(0);
        setSavedCartCount(0);
      }
    };

    syncAuthAndCounts();

    window.addEventListener("storage", syncAuthAndCounts);
    window.addEventListener("auth-changed", syncAuthAndCounts);
    window.addEventListener("wishlist-updated", syncAuthAndCounts);
    window.addEventListener("cart-updated", syncAuthAndCounts);
    window.addEventListener("user-updated", syncAuthAndCounts);
    window.addEventListener("onstage-cart-updated", syncAuthAndCounts);
    window.addEventListener("onstage-wishlist-updated", syncAuthAndCounts);

    const syncInterval = window.setInterval(syncAuthAndCounts, 400);

    return () => {
      window.clearInterval(syncInterval);

      window.removeEventListener("storage", syncAuthAndCounts);
      window.removeEventListener("auth-changed", syncAuthAndCounts);
      window.removeEventListener("wishlist-updated", syncAuthAndCounts);
      window.removeEventListener("cart-updated", syncAuthAndCounts);
      window.removeEventListener("user-updated", syncAuthAndCounts);
      window.removeEventListener("onstage-cart-updated", syncAuthAndCounts);
      window.removeEventListener("onstage-wishlist-updated", syncAuthAndCounts);
    };
  }, []);

  const displayName = getDisplayName(currentUser);

  const userRole = String(
    currentUser?.role ||
      currentUser?.userRole ||
      currentUser?.accountType ||
      ""
  ).toLowerCase();

  const isAdmin = userRole === "admin";

  const isLoggedIn =
    Boolean(
      currentUser &&
        (displayName || currentUser.token || currentUser.email)
    ) ||
    (typeof window !== "undefined" &&
      Boolean(
        localStorage.getItem("token") ||
          localStorage.getItem("accessToken")
      ));

  const shownWishlistCount = savedWishlistCount;
  const shownCartCount = savedCartCount;

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(event.target)
      ) {
        setAccountMenuOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setAccountMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const goToAccountPage = (path) => {
    setAccountMenuOpen(false);
    window.location.href = path;
  };

  const handleLogout = async () => {
    setAccountMenuOpen(false);

    try {
      await fetch("https://api.onstage.co.in/api/v1/logout", {
        method: "POST",
        credentials: "include",
      });
    } catch (error) {
      console.error("Logout API Error:", error);
    }

    [
      "token",
      "accessToken",
      "user",
      "authUser",
      "currentUser",
      "userInfo",
      "auth",
      "signupData",
    ].forEach((key) => {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    });

    window.dispatchEvent(new Event("auth-changed"));
    window.location.href = "/login";
  };

  useEffect(() => {
    if (!menuOpen) return;

    const closeOnEscape = (event) => {
      if (event.key === "Escape") closeMenu();
    };

    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [menuOpen]);



  return (
    <header className="onstage-header">
      {/* TOP INFORMATION BAR */}
      <div className="oh-topbar">
        <div className="oh-container oh-topbar-inner">
          <div className="oh-topbar-group">
            <span>
              <FaMapMarkerAlt />
              Noida, Uttar Pradesh - 201301
            </span>

            <span>
              <FaClock />
              Mon-Sat: 10AM - 8PM
            </span>
          </div>

          <div className="oh-topbar-group oh-topbar-contact">
            <a href="mailto:info.onstageindia@gmail.com">
              <FaEnvelope />
              info.onstageindia@gmail.com
            </a>

            <a href="tel:+918447752663">
              <FaPhoneAlt />
              +91 97166 80680
            </a>
          </div>
        </div>
      </div>

      {/* MAIN HEADER */}
      <div className="oh-main">
        <div className="oh-container oh-main-inner">
          <button
            type="button"
            className="oh-menu-toggle"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => {
              setMenuOpen((value) => !value);
              setMobileSearchOpen(false);
            }}
          >
            {menuOpen ? <FaTimes /> : <FaBars />}
          </button>

          <a href="/" className="oh-logo" aria-label="OnStage home">
            <img src={LOGO} alt="OnStage Music Factory" />
          </a>

          <div className="oh-desktop-search">
            <SearchForm products={products} />
          </div>

          <button
            type="button"
            className="oh-mobile-search-toggle"
            aria-label="Toggle search"
            aria-expanded={mobileSearchOpen}
            onClick={() => {
              setMobileSearchOpen((value) => !value);
              setMenuOpen(false);
            }}
          >
            {mobileSearchOpen ? <FaTimes /> : <FaSearch />}
          </button>

          <div className="oh-actions">
            <a
              href="/wishlist"
              className="oh-action"
              aria-label={`Wishlist (${shownWishlistCount})`}
              title="Wishlist"
            >
              <FaHeart />
              <span className="oh-badge">{shownWishlistCount}</span>
            </a>

            <a
              href="/cart"
              className="oh-action"
              aria-label={`Cart (${shownCartCount})`}
              title="Cart"
            >
              <FaShoppingCart />
              <span className="oh-badge">{shownCartCount}</span>
            </a>

            <div className="oh-account-wrap" ref={accountMenuRef}>
              <button
                type="button"
                className={`oh-action oh-account-action ${
                  isLoggedIn ? "oh-account-logged-in" : ""
                }`}
                aria-label={
                  isLoggedIn
                    ? `Account menu for ${displayName || "user"}`
                    : "Login"
                }
                aria-haspopup={isLoggedIn ? "menu" : undefined}
                aria-expanded={isLoggedIn ? accountMenuOpen : undefined}
                title={isLoggedIn ? "My account" : "Login"}
                onClick={() => {
                  if (!isLoggedIn) {
                    window.location.href = "/login";
                    return;
                  }

                  setAccountMenuOpen((open) => !open);
                }}
              >
                {isLoggedIn ? (
                  <span className="oh-avatar-initials">
                    {getInitials(currentUser)}
                  </span>
                ) : (
                  <FaRegUser />
                )}
              </button>

              {isLoggedIn && accountMenuOpen && (
                <div className="oh-account-dropdown" role="menu">
                  {isAdmin ? (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() =>
                        goToAccountPage("/admin/dashboard")
                      }
                    >
                      <FaTachometerAlt />
                      <span>Dashboard</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => goToAccountPage("/profile")}
                      >
                        <FaRegUser />
                        <span>My Profile</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => goToAccountPage("/orders")}
                      >
                        <FaClipboardList />
                        <span>My Orders</span>
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    role="menuitem"
                    className="oh-account-logout"
                    onClick={handleLogout}
                  >
                    <FaSignOutAlt />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {mobileSearchOpen && (
          <div className="oh-mobile-search">
            <SearchForm products={products} />
          </div>
        )}
      </div>

      {/* CATEGORY NAVIGATION - NO DROPDOWNS */}
      <nav
        className={`oh-navigation ${menuOpen ? "oh-open" : ""}`}
        aria-label="Main navigation"
      >
        <div className="oh-container oh-nav-inner">
          <div className="oh-mobile-heading">
            <span>Shop Categories</span>

            <button
              type="button"
              onClick={closeMenu}
              aria-label="Close categories"
            >
              <FaTimes />
            </button>
          </div>

          <div className="oh-categories">
            {/* ALL CATEGORIES */}
            {CATEGORIES.map((category) => {
              const categoryValue =
                category.value || category.name;
              return (
                <a
                  className="oh-category-button oh-category-link"
                  href={getCategoryHref(categoryValue)}
                  key={category.name}
                  onClick={closeMenu}
                  aria-label={category.name}
                >
                  <img
                    className="oh-category-image"
                    src={category.image}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                  <span>{category.name}</span>
                </a>
              );
            })}
          </div>

        </div>
      </nav>

      {menuOpen && (
        <button
          type="button"
          className="oh-overlay"
          aria-label="Close navigation"
          onClick={closeMenu}
        />
      )}
    </header>
  );
}
