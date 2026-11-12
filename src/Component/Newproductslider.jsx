import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { IoIosHeart, IoIosHeartEmpty } from "react-icons/io";
import { useDispatch, useSelector } from "react-redux";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import { slugify } from "../utils/slugify";

import {
  addToWishlist,
  removeFromWishlist,
} from "../Redux/Slices/WishlistSlice.jsx";

import "./Newproductslider.css";

const API_URL = "https://api.onstage.co.in/api/v1/newProducts";

const getProductId = (product) =>
  product?.product_id ??
  product?._id ??
  product?.id ??
  product?.Product_id ??
  product?.productId ??
  product?.sku ??
  null;

const getName = (product) =>
  product?.Product_Name || product?.name || "Music Product";

const getBrand = (product) =>
  product?.Brand_Name || product?.brand || "ONSTAGE";

const getImage = (product) =>
  product?.image_01 ||
  product?.image ||
  product?.product_image ||
  "/no-image.png";

const Newproductslider = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const navigate = useNavigate();
  const dispatch = useDispatch();

  const wishlistItems = useSelector((state) =>
    Array.isArray(state.Wishlist?.items)
      ? state.Wishlist.items
      : []
  );

  const autoplay = React.useMemo(
    () =>
      Autoplay({
        delay: 3500,
        stopOnInteraction: true,
        stopOnMouseEnter: true,
      }),
    []
  );

  const [emblaRef, emblaApi] = useEmblaCarousel(
    {
      align: "start",
      loop: false,
      slidesToScroll: 1,
      dragFree: true,
      containScroll: "trimSnaps",
      duration: 25,
      breakpoints: {
        "(max-width: 767px)": {
          dragFree: true,
          duration: 22,
        },
      },
    },
    [autoplay]
  );

  // Fetch products from the existing API
  useEffect(() => {
    const controller = new AbortController();

    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError(false);

        const response = await fetch(API_URL, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Products API error: ${response.status}`);
        }

        const result = await response.json();

        const list =
          result?.data ??
          result?.products ??
          result?.result ??
          result;

        setProducts(Array.isArray(list) ? list : []);
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Product fetch error:", err);
          setError(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchProducts();

    return () => controller.abort();
  }, []);

  // Check wishlist status
  const isInWishlist = useCallback(
    (product) => {
      const id = getProductId(product);

      if (id == null) return false;

      return wishlistItems.some((item) => {
        const wishlistProduct = item?.product ?? item;
        const wishlistId = getProductId(wishlistProduct);

        return (
          wishlistId != null &&
          String(wishlistId).trim() === String(id).trim()
        );
      });
    },
    [wishlistItems]
  );

  // Wishlist click must not open product details
  const toggleWishlist = (event, product) => {
    event.preventDefault();
    event.stopPropagation();

    const id = getProductId(product);

    if (id == null) {
      console.error("Wishlist: Product ID missing", product);
      return;
    }

    if (isInWishlist(product)) {
      dispatch(removeFromWishlist(id));
    } else {
      dispatch(
        addToWishlist({
          ...product,
          product_id: id,
        })
      );
    }
  };

  // Open details using the same route and state as your working slider
  const openProduct = (product) => {
    const id = getProductId(product);

    if (id == null) {
      console.error("Product ID missing:", product);
      return;
    }

    const identifier = slugify(getName(product)) || String(id);

    navigate(`/productDetails/${identifier}`, {
      state: {
        ...product,
        product_id: id,
      },
    });
  };

  if (loading) {
    return (
      <section className="np-section">
        <div className="np-container">
          <p className="np-message">Loading products...</p>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="np-section">
        <div className="np-container">
          <p className="np-message">
            Please try again !!.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="np-section">
      <div className="np-container">
        <div className="np-heading">
          <div>
            <span className="np-eyebrow">LATEST COLLECTION</span>
            <h2>New Products</h2>
          </div>

          <div className="np-navigation">
            <button
              type="button"
              className="np-nav-btn"
              onClick={() => emblaApi?.scrollPrev()}
              aria-label="Previous products"
            >
              <FaChevronLeft />
            </button>

            <button
              type="button"
              className="np-nav-btn"
              onClick={() => emblaApi?.scrollNext()}
              aria-label="Next products"
            >
              <FaChevronRight />
            </button>
          </div>
        </div>

        {products.length === 0 ? (
          <p className="np-message">No products available.</p>
        ) : (
          <div className="np-carousel" ref={emblaRef}>
            <div className="np-track">
              {products.map((product, index) => {
                const id = getProductId(product);
                const name = getName(product);
                const brand = getBrand(product);
                const image = getImage(product);
                const active = isInWishlist(product);

                return (
                  <div className="np-slide" key={id ?? index}>
                    <article
                      className="np-card"
                      onClick={() => openProduct(product)}
                      role="link"
                      tabIndex={0}
                      onKeyDown={(event) => {
                        if (
                          event.key === "Enter" ||
                          event.key === " "
                        ) {
                          event.preventDefault();
                          openProduct(product);
                        }
                      }}
                      style={{ cursor: "pointer" }}
                    >
                      <div className="np-image-wrap">
                        <img
                          className="np-product-image"
                          src={image}
                          alt={name}
                          loading="lazy"
                          draggable="false"
                          onError={(event) => {
                            event.currentTarget.onerror = null;
                            event.currentTarget.src = "/no-image.png";
                          }}
                        />

                        <span className="np-new-badge">NEW</span>

                        <button
                          type="button"
                          className={`np-wishlist ${
                            active ? "is-active" : ""
                          }`}
                          aria-label={
                            active
                              ? "Remove from wishlist"
                              : "Add to wishlist"
                          }
                          aria-pressed={active}
                          disabled={id == null}
                          onClick={(event) =>
                            toggleWishlist(event, product)
                          }
                        >
                          {active ? (
                            <IoIosHeart />
                          ) : (
                            <IoIosHeartEmpty />
                          )}
                        </button>
                      </div>

                      <div className="np-product-info">
                        <p className="np-brand">{brand}</p>

                        <h3
                          className="np-product-name"
                          title={name}
                        >
                          {name}
                        </h3>
                      </div>
                    </article>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default Newproductslider;
