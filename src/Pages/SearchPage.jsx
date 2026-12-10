import React, { useEffect, useRef, useState } from "react";
import { useSearch } from "../context/SearchContext";
import { useLocation, useNavigate } from "react-router-dom";
import { slugify } from "../utils/slugify";
import { IoIosHeart, IoIosHeartEmpty } from "react-icons/io";
import { FiMessageCircle } from "react-icons/fi";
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

  // Enquiry popup for products with MRP ₹0
  const [showPriceModal, setShowPriceModal] = useState(false);
  const [enquiryProduct, setEnquiryProduct] = useState(null);
  const [priceForm, setPriceForm] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    email: "",
    message: "",
  });
  const [priceSubmitting, setPriceSubmitting] = useState(false);
  const [enquiryToast, setEnquiryToast] = useState("");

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

  // Open the same enquiry popup used on the category page
  function openPriceRequest(item) {
    setEnquiryProduct(item);
    const productName = getProductName(item) || "this product";
    const model = getProductModel(item);
    setPriceForm({
      firstName: "",
      lastName: "",
      phone: "",
      email: "",
      message: `Please share the latest price and availability for ${productName}${model ? ` (Model: ${model})` : ""}.`,
    });
    setEnquiryToast("");
    setShowPriceModal(true);
  }

  function handlePriceFormChange(event) {
    const { name, value } = event.target;
    setPriceForm((current) => ({ ...current, [name]: value }));
  }

  async function submitPriceRequest(event) {
    event.preventDefault();
    if (priceSubmitting) return;

    if (!priceForm.firstName.trim() || !priceForm.lastName.trim()) {
      setEnquiryToast("Please enter your first and last name.");
      return;
    }

    if (!priceForm.phone.trim() && !priceForm.email.trim()) {
      setEnquiryToast("Please provide either your mobile number or email address.");
      return;
    }

    if (
      priceForm.email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(priceForm.email.trim())
    ) {
      setEnquiryToast("Please enter a valid email address.");
      return;
    }

    try {
      setPriceSubmitting(true);
      const token = localStorage.getItem("token");
      const productName = getProductName(enquiryProduct) || "Product";
      const modelNumber = getProductModel(enquiryProduct) || "Not provided";
      const productIdentifier = slugify(productName) || getProductId(enquiryProduct);

      const response = await fetch("https://api.onstage.co.in/api/v1/contactus", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          firstName: priceForm.firstName.trim(),
          lastName: priceForm.lastName.trim(),
          email: priceForm.email.trim(),
          subject: `Latest Price Enquiry - ${productName}`,
          message: [
            "PRODUCT ENQUIRY",
            `Product Name: ${productName}`,
            `Model Number: ${modelNumber}`,
            `Product URL: ${window.location.origin}/productDetails/${productIdentifier}`,
            "",
            "CUSTOMER DETAILS",
            `Name: ${priceForm.firstName.trim()} ${priceForm.lastName.trim()}`,
            `Mobile: ${priceForm.phone.trim() || "Not provided"}`,
            `Email: ${priceForm.email.trim() || "Not provided"}`,
            "",
            "CUSTOMER MESSAGE",
            priceForm.message.trim() || "Please share the latest price and availability.",
          ].join("\n"),
        }),
      });

      const responseText = await response.text();
      let data = {};
      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch {
        data = { message: responseText };
      }

      if (!response.ok || data.success === false) {
        throw new Error(data.message || data.error || "Enquiry submission failed.");
      }

      setShowPriceModal(false);
      setEnquiryProduct(null);
      setPriceForm({
        firstName: "",
        lastName: "",
        phone: "",
        email: "",
        message: "",
      });

      if (typeof window.showNotification === "function") {
        window.showNotification("Your enquiry has been submitted successfully!", "success");
      } else {
        setEnquiryToast("Your enquiry has been submitted successfully!");
      }
    } catch (error) {
      console.error("Search product enquiry error:", error);
      setEnquiryToast(error.message || "Unable to submit enquiry. Please try again.");
    } finally {
      setPriceSubmitting(false);
    }
  }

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
                    {mrp > 0 ? (
                      <>
                        <span className="ecom-price">
                          MRP ₹{mrp.toLocaleString("en-IN")}
                        </span>

                        {cutPrice > mrp && (
                          <span className="ecom-old-price">
                            ₹{cutPrice.toLocaleString("en-IN")}
                          </span>
                        )}
                      </>
                    ) : (
                      <button
                        type="button"
                        className="category-enquire-text"
                        onClick={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          openPriceRequest(item);
                        }}
                      >
                        <FiMessageCircle
                          className="category-enquire-icon"
                          aria-hidden="true"
                        />
                        <span>Enquire Now</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {showPriceModal && (
        <div
          className="price-enquiry-overlay"
          onClick={() => !priceSubmitting && setShowPriceModal(false)}
        >
          <div
            className="price-enquiry-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="price-enquiry-close"
              onClick={() => !priceSubmitting && setShowPriceModal(false)}
              disabled={priceSubmitting}
              aria-label="Close"
            >
              ×
            </button>

            <div className="price-enquiry-heading">
              <span className="price-enquiry-kicker">PRODUCT ENQUIRY</span>
              <h2>Get Latest Price</h2>
            </div>

            <div className="price-enquiry-product-card">
              <span className="price-enquiry-product-icon">↗</span>
              <div>
                <strong>{getProductName(enquiryProduct) || "Product"}</strong>
                {getProductModel(enquiryProduct) && (
                  <small>Model: {getProductModel(enquiryProduct)}</small>
                )}
              </div>
            </div>

            <form onSubmit={submitPriceRequest}>
              <div className="price-enquiry-row">
                <input
                  type="text"
                  name="firstName"
                  placeholder="First Name *"
                  value={priceForm.firstName}
                  onChange={handlePriceFormChange}
                  required
                />
                <input
                  type="text"
                  name="lastName"
                  placeholder="Last Name *"
                  value={priceForm.lastName}
                  onChange={handlePriceFormChange}
                  required
                />
              </div>

              <input
                type="tel"
                name="phone"
                placeholder="Mobile Number"
                value={priceForm.phone}
                onChange={handlePriceFormChange}
              />
              <input
                type="email"
                name="email"
                placeholder="Email Address"
                value={priceForm.email}
                onChange={handlePriceFormChange}
              />

              <p className="price-enquiry-note">
                Please provide either your mobile number or email address.
              </p>

              <textarea
                name="message"
                rows="2"
                placeholder="Your message (optional)"
                value={priceForm.message}
                onChange={handlePriceFormChange}
              />

              <button type="submit" disabled={priceSubmitting}>
                {priceSubmitting ? "Submitting..." : "Submit Enquiry"}
              </button>
            </form>
          </div>
        </div>
      )}

      {enquiryToast && (
        <div className="category-enquiry-toast" role="status">
          <span>{enquiryToast}</span>
          <button
            type="button"
            onClick={() => setEnquiryToast("")}
            aria-label="Close notification"
          >
            ×
          </button>
        </div>
      )}
    </section>
  );
}