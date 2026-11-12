
import React, {
  useEffect,
  useState,
  useRef,
  useCallback,
} from "react";

import {
  FaChevronLeft,
  FaChevronRight,
  FaStar,
} from "react-icons/fa";

import {
  IoIosHeart,
  IoIosHeartEmpty,
} from "react-icons/io";

import { useNavigate } from "react-router-dom";
import { slugify } from "../utils/slugify";

import {
  useDispatch,
  useSelector,
} from "react-redux";

import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";

import {
  addToWishlist,
  removeFromWishlist,
} from "../Redux/Slices/WishlistSlice";

import "./AccessoriesSlider.css";

function CounterSafePrice({ value }) {
  return Number(value || 0).toLocaleString("en-IN");
}

function AccessoriesSlider() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const wishlistItems = useSelector(
    (state) => state.Wishlist?.items || []
  );

  const autoplay = useRef(null);

  if (!autoplay.current) {
    autoplay.current = Autoplay({
      delay: 3000,
      stopOnInteraction: false,
      stopOnMouseEnter: true,
    });
  }

  const [emblaRef, emblaApi] = useEmblaCarousel(
    {
      loop: true,
      align: "start",
      slidesToScroll: 1,
      dragFree: false,
      skipSnaps: false,
      containScroll: "trimSnaps",
    },
    [autoplay.current]
  );

  /* ======================================
     FETCH ALL ACCESSORIES
  ====================================== */

  useEffect(() => {
    const controller = new AbortController();

    const fetchAccessories = async () => {
      try {
        setLoading(true);
        setError(false);

        const response = await fetch(
          "https://api.onstage.co.in/api/v1/categoryProduct?type=Accessories",
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Unable to fetch accessories");
        }

        const data = await response.json();

        const result =
          data?.products ??
          data?.data?.products ??
          data?.data ??
          data?.result ??
          data;

        const list = Array.isArray(result)
          ? result
          : [];

        // API category is already Accessories.
        // Keep every returned accessory instead of filtering
        // out products based on incomplete name keywords.
        const validProducts = list.filter((item) => {
          const name =
            item?.Product_Name ||
            item?.name ||
            "";

          const image =
            item?.image_01 ||
            item?.image ||
            item?.Product_Image ||
            "";

          const price = Number(
            item?.MRP ??
            item?.Product_price ??
            item?.price ??
            0
          );

          return (
            Boolean(name) &&
            Boolean(image) &&
            Number.isFinite(price) &&
            price > 0
          );
        });

        setProducts(validProducts);
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Accessories Slider Error:", err);
          setError(true);
          setProducts([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchAccessories();

    return () => controller.abort();
  }, []);

  /* ======================================
     REINITIALIZE CAROUSEL
  ====================================== */

  useEffect(() => {
    if (!emblaApi) return;

    emblaApi.reInit();
    autoplay.current?.reset();
  }, [emblaApi, products]);

  const prev = useCallback(() => {
    emblaApi?.scrollPrev();
  }, [emblaApi]);

  const next = useCallback(() => {
    emblaApi?.scrollNext();
  }, [emblaApi]);

  /* ======================================
     PRODUCT HELPERS
  ====================================== */

  const getProductId = (item) =>
    item?._id ||
    item?.product_id ||
    item?.id;

  const getProductName = (item) =>
    item?.Product_Name ||
    item?.name ||
    "Music Accessory";

  const getProductImage = (item) =>
    item?.image_01 ||
    item?.image ||
    item?.Product_Image ||
    "/no-image.png";

  const getProductPrice = (item) =>
    Math.round(
      Number(
        item?.MRP ??
        item?.Product_price ??
        item?.price ??
        0
      )
    );

  const getOldPrice = (item) =>
    Math.round(
      Number(
        item?.Product_old_price ??
        item?.old_price ??
        0
      )
    );

  const getProductBrand = (item) =>
    item?.Brand_Name ||
    item?.brand ||
    "Music Accessories";

  const getProductCategory = (item) =>
    item?.Product_Subcategory ||
    item?.Product_Category ||
    item?.category ||
    "Accessories";

  const isWishlisted = (item) => {
    const productId = getProductId(item);

    return wishlistItems.some(
      (wishlistItem) =>
        String(
          wishlistItem?.product_id ??
          wishlistItem?._id ??
          wishlistItem?.id
        ) === String(productId)
    );
  };

  /* ======================================
     PRODUCT NAVIGATION
  ====================================== */

  const handleProductClick = (item) => {
    const id = getProductId(item);
    const name = getProductName(item);
    const identifier = slugify(name) || id;

    if (!identifier) return;

    navigate(`/productDetails/${identifier}`, {
      state: {
        ...item,
        product_id: id,
      },
    });
  };

  /* ======================================
     WISHLIST
  ====================================== */

  const toggleWishlist = (event, item) => {
    event.stopPropagation();

    const productId = getProductId(item);

    if (!productId) return;

    if (isWishlisted(item)) {
      dispatch(removeFromWishlist(productId));

      window.showNotification?.(
        "Removed from Wishlist",
        "info"
      );
    } else {
      dispatch(
        addToWishlist({
          ...item,
          product_id: productId,
        })
      );

      window.showNotification?.(
        "Added to Wishlist",
        "success"
      );
    }
  };

  /* ======================================
     LOADING STATE
  ====================================== */

  if (loading) {
    return (
      <section className="acc-home-section">
        <div className="site-container">
          <div className="acc-home-container">
            <div className="acc-section-header">
              <span className="acc-section-eyebrow">
                COMPLETE YOUR SETUP
              </span>

              <h2 className="acc-section-heading">
                Accessories
              </h2>

              <p className="acc-section-tagline">
                The little things that make a big difference.
              </p>
            </div>

            <div className="acc-loading">
              Loading accessories...
            </div>
          </div>
        </div>
      </section>
    );
  }

  /* ======================================
     EMPTY / ERROR STATE
  ====================================== */

  if (!products.length) {
    return (
      <section className="acc-home-section">
        <div className="site-container">
          <div className="acc-home-container">
            <div className="acc-section-header">
              <span className="acc-section-eyebrow">
                COMPLETE YOUR SETUP
              </span>

              <h2 className="acc-section-heading">
                Accessories
              </h2>

              <p className="acc-section-tagline">
                The little things that make a big difference.
              </p>
            </div>

            <p className="acc-empty-message">
              {error
                ? "Accessories could not be loaded. Please try again later."
                : "Accessories are currently unavailable."}
            </p>
          </div>
        </div>
      </section>
    );
  }

  /* ======================================
     MAIN SECTION
  ====================================== */

  return (
    <section className="acc-home-section">
      <div className="site-container">
        <div className="acc-home-container">

          {/* HEADER */}

          <div className="acc-section-header">
            <div className="acc-header-content">
              <span className="acc-section-eyebrow">
                COMPLETE YOUR SETUP
              </span>

              <h2 className="acc-section-heading">
                Accessories
              </h2>

              <p className="acc-section-tagline">
                The little things that make a big difference.
              </p>
            </div>

            <span className="acc-section-count">
              {products.length} PRODUCTS
            </span>
          </div>

          {/* SLIDER */}

          <div className="acc-home-slider-wrap">

            <button
              type="button"
              className="acc-slide-btn acc-left"
              onClick={prev}
              aria-label="Previous accessories"
            >
              <FaChevronLeft />
            </button>

            <div
              className="acc-home-slider"
              ref={emblaRef}
            >
              <div className="acc-home-slider-container">
                {products.map((item, index) => {
                  const productId = getProductId(item);
                  const name = getProductName(item);
                  const image = getProductImage(item);
                  const brand = getProductBrand(item);
                  const category = getProductCategory(item);
                  const price = getProductPrice(item);
                  const oldPrice = getOldPrice(item);
                  const wishlisted = isWishlisted(item);

                  return (
                    <div
                      className="acc-home-slide"
                      key={productId || index}
                    >
                      <article
                        className="acc-home-card"
                        onClick={() => handleProductClick(item)}
                      >
                        {/* IMAGE */}

                        <div className="acc-home-img">
                          <span className="acc-product-category">
                            {category}
                          </span>

                          <button
                            type="button"
                            className={`acc-home-wishlist ${
                              wishlisted ? "active" : ""
                            }`}
                            onClick={(event) =>
                              toggleWishlist(event, item)
                            }
                            aria-label={
                              wishlisted
                                ? "Remove from wishlist"
                                : "Add to wishlist"
                            }
                            aria-pressed={wishlisted}
                          >
                            {wishlisted ? (
                              <IoIosHeart />
                            ) : (
                              <IoIosHeartEmpty />
                            )}
                          </button>

                          <img
                            src={image}
                            alt={name}
                            loading="lazy"
                            draggable={false}
                            onError={(event) => {
                              event.currentTarget.onerror = null;
                              event.currentTarget.src =
                                "/no-image.png";
                            }}
                          />
                        </div>

                        {/* PRODUCT INFO */}

                        <div className="acc-home-info">
                          <p className="acc-brand">
                            {String(brand).toUpperCase()}
                          </p>

                          <h3 className="acc-model" title={name}>
                            {name}
                          </h3>

                          <p
                            className="acc-category"
                            title={category}
                          >
                            {category}
                          </p>

                          {/* PRICE */}

                          <div className="acc-home-price">
                            <span className="acc-price">
                              ₹{CounterSafePrice({ value: price })}
                            </span>

                            {oldPrice > price && (
                              <>
                                <span className="acc-old-price">
                                  ₹{CounterSafePrice({
                                    value: oldPrice,
                                  })}
                                </span>

                                <span className="acc-discount">
                                  {Math.round(
                                    ((oldPrice - price) / oldPrice) *
                                      100
                                  )}
                                  % OFF
                                </span>
                              </>
                            )}
                          </div>

                          {/* RATING */}

                          {Number(item.totalReviews) > 0 && (
                            <div className="acc-product-rating">
                              <FaStar />

                              <span>
                                {Number(
                                  item.averageRating || 0
                                ).toFixed(1)}
                              </span>

                              <span className="acc-review-count">
                                ({item.totalReviews})
                              </span>
                            </div>
                          )}
                        </div>
                      </article>
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              className="acc-slide-btn acc-right"
              onClick={next}
              aria-label="Next accessories"
            >
              <FaChevronRight />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default AccessoriesSlider;
