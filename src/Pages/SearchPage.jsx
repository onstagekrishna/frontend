import React, { useEffect, useRef } from "react";
import { useSearch } from "../context/SearchContext";
import { useLocation, useNavigate } from "react-router-dom";
import { slugify } from "../utils/slugify";
import { IoIosHeart, IoIosHeartEmpty } from "react-icons/io";
import { useDispatch, useSelector } from "react-redux";
import {
  IoHomeOutline,
  IoRefreshOutline,
  IoSearchOutline,
} from "react-icons/io5";

import {
  addToWishlist,
  removeFromWishlist,
} from "../Redux/Slices/WishlistSlice";

import "./SearchPage.css";

export default function SearchPage() {
  const {
    searchResults = [],
    loading,
    noResultsFound,
    searchError,
    setSearchQuery,
    handleSearch,
  } = useSearch();

  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const lastSearchRef = useRef("");

  const wishlistItems = useSelector(
    (state) => state.Wishlist?.items || []
  );

  const params = new URLSearchParams(location.search);
  const query = (params.get("q") || "").trim();

  // Search when the URL query changes
  useEffect(() => {
    if (!query) {
      lastSearchRef.current = "";
      return;
    }

    if (lastSearchRef.current === location.search) return;

    lastSearchRef.current = location.search;

    setSearchQuery(query);
    handleSearch(query);
  }, [location.search, query, setSearchQuery, handleSearch]);

  // Product ID
  const getProductId = (item) =>
    item?.product_id ??
    item?._id ??
    item?.id ??
    item?.Product_ID ??
    null;

  // Product name
  const getProductName = (item) =>
    item?.Product_Name ||
    item?.product_name ||
    item?.productName ||
    item?.Name ||
    item?.name ||
    "";

  // Brand
  const getProductBrand = (item) =>
    item?.Brand_Name ||
    item?.Brand ||
    item?.brand_name ||
    item?.brand ||
    "";

  // Model number
  const getProductModel = (item) =>
    item?.Model_number ||
    item?.Model_Number ||
    item?.model_number ||
    item?.model ||
    "";

  // Category
  const getProductCategory = (item) =>
    item?.Product_Subcategory ||
    item?.Product_Category ||
    item?.Category ||
    item?.category ||
    "";

  // Product image
  const getProductImage = (item) =>
    item?.image_01 ||
    item?.Product_Image ||
    item?.product_image ||
    item?.image ||
    item?.Image ||
    "/no-image.png";

  // MRP
  const getProductMRP = (item) =>
    Math.round(
      Number(item?.MRP ?? item?.mrp ?? 0)
    );

  // Original/cut price
  const getProductCutPrice = (item) =>
    Math.round(
      Number(
        item?.Product_price ??
        item?.product_price ??
        item?.selling_price ??
        item?.price ??
        0
      )
    );

  // Wishlist check
  const isProductWishlisted = (product) => {
    const productId = getProductId(product);

    if (!productId) return false;

    return wishlistItems.some(
      (wish) =>
        String(getProductId(wish)) === String(productId)
    );
  };

  // Open product details
  const handleProductClick = (product) => {
    const productId = getProductId(product);
    const productName = getProductName(product);

    const identifier =
      slugify(productName) || productId;

    if (!identifier) return;

    navigate(`/productDetails/${identifier}`, {
      state: product,
    });
  };

  // Add/remove wishlist
  const toggleWishlist = (event, product) => {
    event.preventDefault();
    event.stopPropagation();

    const productId = getProductId(product);

    if (!productId) return;

    const alreadyWishlisted =
      isProductWishlisted(product);

    if (alreadyWishlisted) {
      dispatch(removeFromWishlist(productId));

      if (typeof window.showNotification === "function") {
        window.showNotification(
          "Removed from Wishlist",
          "info"
        );
      }
    } else {
      dispatch(
        addToWishlist({
          ...product,
          product_id: productId,
        })
      );

      if (typeof window.showNotification === "function") {
        window.showNotification(
          "Added to Wishlist",
          "success"
        );
      }
    }
  };

  // Retry search
  const retrySearch = () => {
    if (!query || loading) return;

    lastSearchRef.current = location.search;
    setSearchQuery(query);
    handleSearch(query);
  };

  // No search query
  if (!query) {
    return (
      <div className="no-products-found">
        <h2>Search Products</h2>

        <p>
          Enter a product, brand or model in the search bar.
        </p>

        <button
          className="back-home-btn"
          onClick={() => navigate("/")}
        >
          Back to Home
        </button>
      </div>
    );
  }

  // Loading state
  if (loading) {
    return (
      <section className="ecom-products-section search-page">
        <div className="container">
          <h2 className="ecom-products-heading">
            Search Results for "{query}"
          </h2>

          <p className="search-loading">
            Searching products...
          </p>
        </div>
      </section>
    );
  }

  // No results / API error

  if (
    searchError ||
    noResultsFound ||
    !searchResults.length
  ) {
    const isError = Boolean(searchError);

    return (
      <div className="no-products-found">
        <div className="search-error-icon" aria-hidden="true">
          <IoSearchOutline />
        </div>

        <h2>
          {isError ? "Search Unavailable" : "No Products Found"}
        </h2>

        <p>
          {isError
            ? typeof searchError === "string"
              ? searchError
              : "Products could not be loaded. Please check your connection and try again."
            : `No products found for "${query}". Try another search.`}
        </p>

        <div className="search-error-actions">
          <button
            type="button"
            className="back-home-btn"
            onClick={() => navigate("/")}
          >
            <IoHomeOutline />
            <span>Back to Home</span>
          </button>

          <button
            type="button"
            className="back-home-btn search-retry-btn"
            onClick={retrySearch}
            disabled={loading}
          >
            <IoRefreshOutline />
            <span>Try Again</span>
          </button>
        </div>
      </div>
    );
  }


  // Search results
  return (
    <section className="ecom-products-section search-page">
      <div className="container">
        {/* Search heading */}
        <div className="search-results-top">
          <div>
            <div className="search-breadcrumb">
              <span onClick={() => navigate("/")}>
                Home
              </span>

              <span>›</span>

              <span>Search</span>
            </div>

            <h2 className="ecom-products-heading">
              Search Results for "{query}"
            </h2>
          </div>

          <div className="search-results-count">
            {searchResults.length} Results
          </div>
        </div>

        {/* Product grid */}
        <div className="ecom-products-grid">
          {searchResults.map((item, index) => {
            if (!item) return null;

            const productId =
              getProductId(item) || `search-product-${index}`;

            const brand = getProductBrand(item);
            const name = getProductName(item);
            const model = getProductModel(item);
            const category = getProductCategory(item);
            const image = getProductImage(item);

            const mrp = getProductMRP(item);
            const cutPrice = getProductCutPrice(item);

            const isWishlisted =
              isProductWishlisted(item);

            return (
              <article
                className="ecom-product-card"
                key={productId}
                onClick={() => handleProductClick(item)}
                role="button"
                tabIndex={0}
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" ||
                    event.key === " "
                  ) {
                    event.preventDefault();
                    handleProductClick(item);
                  }
                }}
              >
                {/* Image and wishlist */}
                <div className="ecom-product-img">
                  <img
                    src={image}
                    alt={name || brand || "Product"}
                    loading="lazy"
                    onError={(event) => {
                      event.currentTarget.onerror = null;
                      event.currentTarget.src =
                        "/no-image.png";
                    }}
                  />

                  <button
                    type="button"
                    className={`wishlist-box ${isWishlisted ? "active" : ""
                      }`}
                    aria-label={
                      isWishlisted
                        ? "Remove from wishlist"
                        : "Add to wishlist"
                    }
                    aria-pressed={isWishlisted}
                    onClick={(event) =>
                      toggleWishlist(event, item)
                    }
                  >
                    {isWishlisted ? (
                      <IoIosHeart className="wishlist-icon filled" />
                    ) : (
                      <IoIosHeartEmpty className="wishlist-icon" />
                    )}
                  </button>
                </div>

                {/* Product details — same structure as category cards */}
                <div className="ecom-product-info">
                  <div className="ecom-brand-row">
                    <h5 className="ecom-brand">
                      {brand || "Brand"}
                    </h5>
                  </div>

                  <p className="ecom-model">
                    Model - {model || name || "N/A"}
                  </p>

                  <p className="ecom-type">
                    {category || " "}
                  </p>

                  <div className="ecom-price-box">
                    <span className="ecom-price">
                      MRP ₹{mrp.toLocaleString("en-IN")}
                    </span>

                    {cutPrice > mrp && (
                      <span className="ecom-old-price">
                        ₹{cutPrice.toLocaleString("en-IN")}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}