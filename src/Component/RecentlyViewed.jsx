
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "./RecentlyViewed.css";

const STORAGE_KEY = "onstage_recently_viewed_products";
const MAX_RECENT_PRODUCTS = 8;

function getProductId(product) {
  const id = product?.product_id ?? product?._id ?? product?.id;
  return id == null ? "" : String(id);
}

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function getImage(product) {
  return (
    product?.image_01 ||
    product?.Image_01 ||
    product?.image ||
    product?.Product_Image ||
    product?.product_image ||
    product?.image_url ||
    ""
  );
}

function readRecentlyViewed() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function RecentlyViewed({ product }) {
  const [products, setProducts] = useState(readRecentlyViewed);
  const sliderRef = useRef(null);

  useEffect(() => {
    const currentId = getProductId(product);

    if (!product || !currentId) return;

    const itemToSave = {
      ...product,
      product_id: currentId,
      Product_Name:
        product.Product_Name || product.product_name || "Product",
      MRP: product.MRP ?? product.mrp ?? product.price ?? 0,
      image_01: getImage(product),
      Brand_Name: product.Brand_Name || product.brand_name || "",
      Model_number:
        product.Model_number || product.model_number || "",
    };

    const previous = readRecentlyViewed();

    const next = [
      itemToSave,
      ...previous.filter(
        (item) => getProductId(item) !== currentId
      ),
    ].slice(0, MAX_RECENT_PRODUCTS);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (error) {
      console.warn("Unable to save recently viewed products:", error);
    }

    setProducts(next);
  }, [product]);

  const scrollSlider = (direction) => {
    if (!sliderRef.current) return;

    const slider = sliderRef.current;
    const card = slider.querySelector(".recently-viewed-card");

    if (!card) return;

    const gap =
      parseFloat(getComputedStyle(slider).columnGap) || 14;

    const cardWidth = card.getBoundingClientRect().width;
    const visibleCards = window.innerWidth <= 600
      ? 2
      : window.innerWidth <= 992
        ? 3
        : window.innerWidth <= 1200
          ? 4
          : 5;

    slider.scrollBy({
      left: direction * (cardWidth + gap) * visibleCards,
      behavior: "smooth",
    });
  };

  if (!products.length) return null;

  return (
    <section
      className="recently-viewed-section"
      aria-labelledby="recently-viewed-title"
    >
      <div className="recently-viewed-heading">
        <div>
          <span className="recently-viewed-eyebrow">
            YOUR BROWSING HISTORY
          </span>

          <h2 id="recently-viewed-title">
            Recently Viewed
          </h2>

          <p>Pick up where you left off</p>
        </div>

        {products.length > 5 && (
          <div className="recently-viewed-slider-controls">
            <button
              type="button"
              aria-label="Previous products"
              onClick={() => scrollSlider(-1)}
            >
              &#8249;
            </button>

            <button
              type="button"
              aria-label="Next products"
              onClick={() => scrollSlider(1)}
            >
              &#8250;
            </button>
          </div>
        )}
      </div>

      <div
        className="recently-viewed-grid"
        ref={sliderRef}
      >
        {products.map((item) => {
          const id = getProductId(item);
          const name =
            item.Product_Name || item.product_name || "Product";
          const image = getImage(item);
          const price = Number(
            item.MRP ?? item.mrp ?? item.price ?? 0
          );

          const routeKey = slugify(name) || id;

          return (
            <Link
              to={`/productDetails/${routeKey}`}
              state={item}
              className="recently-viewed-card"
              key={id || name}
              onClick={() =>
                window.scrollTo({
                  top: 0,
                  behavior: "smooth",
                })
              }
            >
              <div className="recently-viewed-image-wrap">
                {image ? (
                  <img
                    src={image}
                    alt={name}
                    loading="lazy"
                  />
                ) : (
                  <div className="recently-viewed-image-placeholder">
                    No image
                  </div>
                )}
              </div>

              <div className="recently-viewed-card-content">
                {item.Brand_Name && (
                  <span className="recently-viewed-brand">
                    {item.Brand_Name}
                  </span>
                )}

                <h3 title={name}>{name}</h3>

                {price > 0 && (
                  <p className="recently-viewed-price">
                    ₹{Math.round(price).toLocaleString("en-IN")}
                  </p>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
