import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { slugify } from "../utils/slugify";
import { FaStar } from "react-icons/fa";
import { MdExpandMore } from "react-icons/md";
import { FiMessageCircle } from "react-icons/fi";
import "./AllProducts.enquiry.css";
import { useDispatch, useSelector } from "react-redux";

import {
  addToWishlist,
  removeFromWishlist,
} from "../Redux/Slices/WishlistSlice";

import {
  IoIosHeart,
  IoIosHeartEmpty,
} from "react-icons/io";

const tabs = [
  { label: "ACOUSTIC GUITARS", type: "Acoustic Guitars" },
  { label: "ELECTRIC GUITARS", type: "Electric Guitars" },
  { label: "AMPLIFIERS", type: "Amplifiers" },
  { label: "MPC", type: "MPC" },
  { label: "CONTROLLERS", type: "Controllers" },
  { label: "PIANO & KEYBOARDS", type: "Piano & Keyboards" },
  { label: "GUITARS STRING", type: "String" },
  { label: "STRAPS", type: "Straps" },
];

const INITIAL_VISIBLE_COUNT = 10;
const PRODUCTS_PER_CLICK = 10;

const AllProducts = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const wishlistItems = useSelector(
    (state) => state.Wishlist?.items || []
  );

  const [activeTab, setActiveTab] = useState(tabs[0]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fade, setFade] = useState(false);

  // Only 10 products initially
  const [visibleCount, setVisibleCount] = useState(
    INITIAL_VISIBLE_COUNT
  );

  // Product enquiry popup state (same flow as Category/Search pages)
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

  // --------------------------------------------------
  // FORMAT PRICE
  // --------------------------------------------------
  const formatPrice = (value) => {
    return Math.round(Number(value || 0)).toLocaleString("en-IN");
  };

  // --------------------------------------------------
  // GET PRODUCT ID
  // --------------------------------------------------
  const getProductId = (item) => {
    return item?._id || item?.product_id || item?.id;
  };

  // --------------------------------------------------
  // GET PRICE
  // --------------------------------------------------
  const getPrice = (item) => {
    return Number(
      item?.price ||
        item?.Product_price ||
        0
    );
  };

  // --------------------------------------------------
  // GET STOCK
  // --------------------------------------------------
  const getStock = (item) => {
    const stock =
      item?.Product_Quantity ??
      item?.stock ??
      item?.quantity;

    if (
      stock === undefined ||
      stock === null ||
      stock === ""
    ) {
      return 1;
    }

    return Number(stock);
  };

  // --------------------------------------------------
  // BRAND-WISE PRODUCT ARRANGEMENT
  // --------------------------------------------------
  const arrangeProductsByBrand = (items) => {
    if (!Array.isArray(items) || items.length === 0) {
      return [];
    }

    const brandGroups = {};

    items.forEach((item) => {
      const brandName = String(
        item?.Brand_Name ||
          item?.brand_name ||
          item?.brand ||
          "Other"
      ).trim();

      const brandKey = brandName.toLowerCase();

      if (!brandGroups[brandKey]) {
        brandGroups[brandKey] = {
          name: brandName,
          products: [],
        };
      }

      brandGroups[brandKey].products.push(item);
    });

    const brands = Object.keys(brandGroups);
    const arrangedProducts = [];

    let round = 0;

    while (true) {
      let addedProduct = false;

      brands.forEach((brandKey) => {
        const brandProducts =
          brandGroups[brandKey].products;

        if (brandProducts[round]) {
          arrangedProducts.push(
            brandProducts[round]
          );

          addedProduct = true;
        }
      });

      if (!addedProduct) {
        break;
      }

      round++;
    }

    return arrangedProducts;
  };

  // --------------------------------------------------
  // FETCH PRODUCTS
  // --------------------------------------------------
  const fetchProductsByType = async (tab) => {
    try {
      setFade(true);
      setLoading(true);

      const res = await fetch(
        `https://api.onstage.co.in/api/v1/categoryProduct?type=${encodeURIComponent(
          tab.type
        )}`
      );

      if (!res.ok) {
        throw new Error(`API Error: ${res.status}`);
      }

      const data = await res.json();

      console.log(
        "Category API Response:",
        data
      );

      const arr =
        data?.data ||
        data?.products ||
        [];

      // --------------------------------------------------
      // FILTER VALID PRODUCTS
      // --------------------------------------------------
      const filteredProducts = Array.isArray(arr)
        ? arr.filter((item) => {
            return (
              item?.Model_number &&
              String(item.Model_number).trim() !== ""
            );
          })
        : [];

      // --------------------------------------------------
      // BRAND-WISE ARRANGEMENT
      // --------------------------------------------------
      const arrangedProducts =
        arrangeProductsByBrand(
          filteredProducts
        );

      console.log(
        "Brand-wise Products:",
        arrangedProducts
      );

      setTimeout(() => {
        setProducts(arrangedProducts);

        // Every category starts from 10 products
        setVisibleCount(
          INITIAL_VISIBLE_COUNT
        );

        setLoading(false);
        setFade(false);
      }, 500);
    } catch (err) {
      console.error(
        "Products Fetch Error:",
        err
      );

      setProducts([]);

      setVisibleCount(
        INITIAL_VISIBLE_COUNT
      );

      setLoading(false);
      setFade(false);
    }
  };

  // --------------------------------------------------
  // CATEGORY CLICK
  // --------------------------------------------------
  const handleCategoryClick = (tab, index) => {
    setActiveTab(tab);
    setActiveIndex(index);

    // Reset to first 10 products
    setVisibleCount(
      INITIAL_VISIBLE_COUNT
    );

    fetchProductsByType(tab);
  };

  // --------------------------------------------------
  // INITIAL LOAD
  // --------------------------------------------------
  useEffect(() => {
    if (tabs.length > 0) {
      setActiveTab(tabs[0]);
      setActiveIndex(0);

      setVisibleCount(
        INITIAL_VISIBLE_COUNT
      );

      fetchProductsByType(tabs[0]);
    }
  }, []);

  // --------------------------------------------------
  // VISIBLE PRODUCTS
  // --------------------------------------------------
  const visibleProducts = useMemo(() => {
    return products.slice(
      0,
      visibleCount
    );
  }, [products, visibleCount]);

  // --------------------------------------------------
  // MORE PRODUCTS
  // --------------------------------------------------
  const handleMoreProducts = () => {
    setVisibleCount((prev) =>
      Math.min(
        prev + PRODUCTS_PER_CLICK,
        products.length
      )
    );
  };

  // --------------------------------------------------
  // PRODUCT DETAILS
  // --------------------------------------------------
  const handlePage = (item) => {
    const id = getProductId(item);

    const identifier =
      slugify(item?.Product_Name || "") ||
      id;

    if (!identifier) return;

    navigate(
      `/productDetails/${identifier}`,
      {
        state: item,
      }
    );
  };

  // --------------------------------------------------
  // WISHLIST
  // --------------------------------------------------
  const handleWishlist = (
    e,
    item,
    productId,
    isWishlisted
  ) => {
    e.stopPropagation();

    if (!productId) {
      return;
    }

    if (isWishlisted) {
      dispatch(
        removeFromWishlist(productId)
      );

      if (
        typeof window.showNotification ===
        "function"
      ) {
        window.showNotification(
          "Removed from Wishlist",
          "info"
        );
      }
    } else {
      dispatch(
        addToWishlist({
          ...item,
          product_id: productId,
        })
      );

      if (
        typeof window.showNotification ===
        "function"
      ) {
        window.showNotification(
          "Added to Wishlist",
          "success"
        );
      }
    }
  };

  // --------------------------------------------------
  // PRODUCT PRICE ENQUIRY
  // --------------------------------------------------
  const openPriceRequest = (event, item) => {
    event.preventDefault();
    event.stopPropagation();

    const productName = item?.Product_Name || item?.product_name || item?.name || "this product";
    const model = item?.Model_number || item?.Model_Number || item?.model_number || item?.model || "";

    setEnquiryProduct(item);
    setPriceForm({
      firstName: "",
      lastName: "",
      phone: "",
      email: "",
      message: `Please share the latest price and availability for ${productName}${model ? ` (Model: ${model})` : ""}.`,
    });
    setEnquiryToast("");
    setShowPriceModal(true);
  };

  const handlePriceFormChange = (event) => {
    const { name, value } = event.target;
    setPriceForm((current) => ({ ...current, [name]: value }));
  };

  const submitPriceRequest = async (event) => {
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

    if (priceForm.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(priceForm.email.trim())) {
      setEnquiryToast("Please enter a valid email address.");
      return;
    }

    try {
      setPriceSubmitting(true);
      const token = localStorage.getItem("token");
      const productName = enquiryProduct?.Product_Name || enquiryProduct?.product_name || enquiryProduct?.name || "Product";
      const modelNumber = enquiryProduct?.Model_number || enquiryProduct?.Model_Number || enquiryProduct?.model_number || enquiryProduct?.model || "Not provided";
      const productIdentifier = slugify(productName) || getProductId(enquiryProduct) || "";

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
      setPriceForm({ firstName: "", lastName: "", phone: "", email: "", message: "" });
      setEnquiryToast("Your enquiry has been submitted successfully!");
      if (typeof window.showNotification === "function") {
        window.showNotification("Your enquiry has been submitted successfully!", "success");
      }
    } catch (error) {
      console.error("All products enquiry error:", error);
      setEnquiryToast(error.message || "Unable to submit enquiry. Please try again.");
    } finally {
      setPriceSubmitting(false);
    }
  };

  // --------------------------------------------------
  // RETURN
  // --------------------------------------------------
  return (
    <section className="ecom-products-section">
      <div className="guitar-products-container">

        {/* HEADER */}
        <div className="guitar-section-header">
          <h2 className="guitar-section-heading">
            SHOP MUSICAL ESSENTIALS
          </h2>

          <p className="guitar-section-tagline">
            Quality instruments and
            accessories for every musician.
          </p>
        </div>

        {/* TABS */}
        <div className="guitar-tabs">
          {tabs.map((tab, index) => (
            <button
              type="button"
              key={tab.label}
              className={`guitar-tab-btn ${
                activeIndex === index
                  ? "active"
                  : ""
              }`}
              onClick={() =>
                handleCategoryClick(
                  tab,
                  index
                )
              }
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* PRODUCTS */}
        {loading ? (
          <div className="loading-gif-on-product-change">
            <img
              src="https://pub-8fb728ccc32b4c72a6f05fff3cf3d811.r2.dev/new%20mackie%20product/Onstage-loading.gif"
              alt="Loading products..."
            />
          </div>
        ) : visibleProducts.length === 0 ? (
          <div className="no-products">
            <img
              src="https://pub-1cfbd62bb18344a08190c13684f63517.r2.dev/274/Gemini_Generated_Image_juv4kfjuv4kfjuv4%201-Photoroom.png"
              alt="No Products Available"
              className="no-products-img"
            />

            <h3 className="no-products-title">
              No Products Available
            </h3>

            <p className="no-products-text">
              Products will be available
              in this category soon.
              Please check back later.
            </p>
          </div>
        ) : (
          <div
            className={`ecom-products-grid fade-container ${
              fade
                ? "fade-out"
                : "fade-in"
            }`}
          >
            {visibleProducts.map(
              (item, index) => {
                const productId =
                  getProductId(item);

                const mrp = Number(
                  item?.MRP || 0
                );

                const cutPrice =
                  Number(
                    item?.Product_price ||
                      0
                  );

                const brandName =
                  item?.Brand_Name ||
                  item?.brand_name ||
                  item?.brand ||
                  "Brand";

                const isWishlisted =
                  Array.isArray(
                    wishlistItems
                  ) &&
                  wishlistItems.some(
                    (w) =>
                      String(
                        w?.product_id ||
                          w?._id ||
                          w?.id
                      ) ===
                      String(productId)
                  );

                return (
                  <div
                    className="ecom-product-card"
                    key={
                      productId ||
                      `${brandName}-${index}`
                    }
                    onClick={() =>
                      handlePage(item)
                    }
                  >

                    {/* PRODUCT IMAGE */}
                    <div className="ecom-product-img">

                      {/* WISHLIST */}
                      <button
                        type="button"
                        aria-label={
                          isWishlisted
                            ? "Remove from wishlist"
                            : "Add to wishlist"
                        }
                        className={`wishlist-box ${
                          isWishlisted
                            ? "active"
                            : ""
                        }`}
                        onClick={(e) =>
                          handleWishlist(
                            e,
                            item,
                            productId,
                            isWishlisted
                          )
                        }
                      >
                        {isWishlisted ? (
                          <IoIosHeart className="wishlist-icon filled" />
                        ) : (
                          <IoIosHeartEmpty className="wishlist-icon" />
                        )}
                      </button>

                      {/* PRODUCT IMAGE */}
                      <img
                        src={
                          item?.image_01 ||
                          item?.image ||
                          "/no-image.png"
                        }
                        alt={
                          item?.name ||
                          item?.Product_Name ||
                          item?.Model_number ||
                          "Product"
                        }
                        loading="lazy"
                        onMouseEnter={(e) => {
                          if (item?.image_02) {
                            e.currentTarget.src =
                              item.image_02;
                          }
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.src =
                            item?.image_01 ||
                            item?.image ||
                            "/no-image.png";
                        }}
                        onError={(e) => {
                          e.currentTarget.src =
                            "/no-image.png";
                        }}
                      />
                    </div>

                    {/* PRODUCT INFO */}
                    <div className="ecom-product-info">

                      <h5 className="ecom-brand">
                        {brandName}
                      </h5>

                      <p className="ecom-model">
                        Model -{" "}
                        {item?.Model_number}
                      </p>

                      <p className="ecom-type">
                        {item?.Product_Category ||
                          activeTab.type}
                      </p>

                      <div className="ecom-price-box">

                        {mrp > 0 ? (
                          <span className="ecom-price">
                            MRP ₹{formatPrice(mrp)}
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="all-products-enquire-link"
                            onClick={(event) => openPriceRequest(event, item)}
                          >
                            <FiMessageCircle aria-hidden="true" />
                            <span>Enquire Now</span>
                          </button>
                        )}

                        {/* RATING */}
                        {Number(
                          item?.totalReviews ||
                            0
                        ) > 0 && (
                          <span className="ecom-rating">
                            <FaStar className="rating-star" />

                            {Number(
                              item?.averageRating ||
                                0
                            ).toFixed(1)}

                            {" "}

                            (
                            {
                              item?.totalReviews
                            }
                            )
                          </span>
                        )}

                        {/* OLD PRICE */}
                        {cutPrice > mrp &&
                          mrp > 0 && (
                            <span className="ecom-old-price">
                              ₹
                              {formatPrice(
                                cutPrice
                              )}
                            </span>
                          )}
                      </div>
                    </div>
                  </div>
                );
              }
            )}
          </div>
        )}

        {/* ==================================================
            MORE PRODUCTS BUTTON
        ================================================== */}

        {!loading &&
          products.length > visibleCount && (
            <div className="onstage-more-products-area">
              <button
                type="button"
                className="onstage-more-products-button"
                onClick={handleMoreProducts}
                aria-label="Show more products"
              >
                <span className="onstage-more-products-text">
                  More Products
                </span>

                <MdExpandMore className="onstage-more-products-icon" />
              </button>
            </div>
          )}

      </div>

      {showPriceModal && (
        <div
          className="all-products-enquiry-overlay"
          onClick={() => !priceSubmitting && setShowPriceModal(false)}
        >
          <div
            className="all-products-enquiry-modal"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="all-products-enquiry-title"
          >
            <button
              type="button"
              className="all-products-enquiry-close"
              onClick={() => !priceSubmitting && setShowPriceModal(false)}
              disabled={priceSubmitting}
              aria-label="Close enquiry"
            >
              ×
            </button>

            <div className="all-products-enquiry-heading">
              <span className="all-products-enquiry-kicker">PRODUCT ENQUIRY</span>
              <h2 id="all-products-enquiry-title">Get Latest Price</h2>
              <p>Share your details and our team will get back to you.</p>
            </div>

            <div className="all-products-enquiry-product">
              <span className="all-products-enquiry-product-icon">↗</span>
              <div>
                <strong>{enquiryProduct?.Product_Name || enquiryProduct?.product_name || enquiryProduct?.name || "Product"}</strong>
                {(enquiryProduct?.Model_number || enquiryProduct?.Model_Number || enquiryProduct?.model_number || enquiryProduct?.model) && (
                  <small>Model: {enquiryProduct?.Model_number || enquiryProduct?.Model_Number || enquiryProduct?.model_number || enquiryProduct?.model}</small>
                )}
              </div>
            </div>

            <form onSubmit={submitPriceRequest} className="all-products-enquiry-form">
              <div className="all-products-enquiry-row">
                <input type="text" name="firstName" placeholder="First Name *" value={priceForm.firstName} onChange={handlePriceFormChange} required />
                <input type="text" name="lastName" placeholder="Last Name *" value={priceForm.lastName} onChange={handlePriceFormChange} required />
              </div>
              <input type="tel" name="phone" placeholder="Mobile Number" value={priceForm.phone} onChange={handlePriceFormChange} />
              <input type="email" name="email" placeholder="Email Address" value={priceForm.email} onChange={handlePriceFormChange} />
              <p className="all-products-enquiry-note">Please provide either your mobile number or email address.</p>
              <textarea name="message" rows="3" placeholder="Your message (optional)" value={priceForm.message} onChange={handlePriceFormChange} />
              <button type="submit" disabled={priceSubmitting}>
                {priceSubmitting ? "Submitting..." : "Submit Enquiry"}
              </button>
            </form>
          </div>
        </div>
      )}

      {enquiryToast && (
        <div className="all-products-enquiry-toast" role="status">
          <span>{enquiryToast}</span>
          <button type="button" onClick={() => setEnquiryToast("")} aria-label="Close notification">×</button>
        </div>
      )}
    </section>
  );
};

export default AllProducts;