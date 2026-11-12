
import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { slugify } from "../utils/slugify";

import { FiFilter } from "react-icons/fi";
import { IoClose } from "react-icons/io5";
import { IoChevronDown, IoChevronForward } from "react-icons/io5";
import { FaStar } from "react-icons/fa";
import { IoIosHeart, IoIosHeartEmpty } from "react-icons/io";
import { useDispatch, useSelector } from "react-redux";

import {
  addToWishlist,
  removeFromWishlist,
} from "../Redux/Slices/WishlistSlice";

import "./FilterProductByCategoryes.css";

export default function FilterProductByCategoryes() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();

  const wishlistItems = useSelector(
    (state) => state.Wishlist?.items || []
  );

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);

  const [allBrands, setAllBrands] = useState({});
  const [allCategories, setAllCategories] = useState({});

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [sortType, setSortType] = useState("");
  const [openCategory, setOpenCategory] = useState(null);

  // Temporary selections: apply only after Show Results
  const [selectedSubCategories, setSelectedSubCategories] =
    useState([]);

  const [selectedBrands, setSelectedBrands] = useState([]);

  const queryParams = new URLSearchParams(location.search);

  const typeParam = queryParams.get("type") || "";
  const brandParam = queryParams.get("brand") || "";
  const activeSub = queryParams.get("subCategory") || "";
  const pageParam = Number(queryParams.get("page")) || 1;
  const sortParam = queryParams.get("sort") || "";

  // Keep selected filters checked when the panel is reopened
  useEffect(() => {
    setSelectedSubCategories(
      [...new Set(queryParams.getAll("subCategory").filter(Boolean))]
    );

    setSelectedBrands(
      [...new Set(queryParams.getAll("brand").filter(Boolean))]
    );

    if (sortParam === "asc") {
      setSortType("low");
    } else if (sortParam === "desc") {
      setSortType("high");
    } else {
      setSortType("");
    }
  }, [location.search]);

  // Lock background scrolling while the filter panel is open
  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  // Build an API URL with only one subcategory and one brand per request.
  // Separate requests allow multiple selections even when the API
  // does not correctly process repeated query parameters.
  const buildApiUrl = (baseParams, subCategory, brand, page) => {
    const params = new URLSearchParams(baseParams);

    params.delete("subCategory");
    params.delete("brand");

    if (subCategory) {
      params.set("subCategory", subCategory);
    }

    if (brand) {
      params.set("brand", brand);
    }

    params.set("page", String(page));

    return (
      "https://api.onstage.co.in/api/v1/categoryProduct?" +
      params.toString()
    );
  };

  // Fetch product data and combine results from multiple selections
  useEffect(() => {
    let cancelled = false;

    const fetchProducts = async () => {
      setLoading(true);

      try {
        const params = new URLSearchParams(location.search);

        const page = Math.max(
          1,
          Number(params.get("page")) || 1
        );

        const subCategories = [
          ...new Set(params.getAll("subCategory").filter(Boolean)),
        ];

        const brands = [
          ...new Set(params.getAll("brand").filter(Boolean)),
        ];

        // Keep filter metadata based on the category response.
        const metadataParams = new URLSearchParams(params);
        metadataParams.delete("subCategory");
        metadataParams.delete("brand");
        metadataParams.set("page", "1");

        const metadataUrl =
          "https://api.onstage.co.in/api/v1/categoryProduct?" +
          metadataParams.toString();

        const metadataResponse = await fetch(metadataUrl);

        if (!metadataResponse.ok) {
          throw new Error(`API Error: ${metadataResponse.status}`);
        }

        const metadata = await metadataResponse.json();

        if (cancelled) return;

        if (
          metadata?.brandCount &&
          typeof metadata.brandCount === "object"
        ) {
          setAllBrands(metadata.brandCount);
        }

        if (
          metadata?.categoryWithSubCategories &&
          typeof metadata.categoryWithSubCategories === "object"
        ) {
          setAllCategories(metadata.categoryWithSubCategories);
        }

        // No multi-filter selected: preserve the original API behavior.
        if (subCategories.length === 0 && brands.length === 0) {
          const normalParams = new URLSearchParams(location.search);
          normalParams.set("page", String(page));

          const response = await fetch(
            "https://api.onstage.co.in/api/v1/categoryProduct?" +
              normalParams.toString()
          );

          if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
          }

          const data = await response.json();

          if (cancelled) return;

          setProducts(
            Array.isArray(data?.products) ? data.products : []
          );

          setTotalPages(Math.max(1, Number(data?.totalPages) || 1));
          setCurrentPage(page);
          return;
        }

        // OR within subcategories and OR within brands.
        // When both are selected, fetch every subcategory-brand pair.
        const subOptions = subCategories.length
          ? subCategories
          : [null];

        const brandOptions = brands.length
          ? brands
          : [null];

        const combinations = [];

        subOptions.forEach((sub) => {
          brandOptions.forEach((brand) => {
            combinations.push({ sub, brand });
          });
        });

        const requests = combinations.map(
          async ({ sub, brand }) => {
            const url = buildApiUrl(
              metadataParams,
              sub,
              brand,
              page
            );

            const response = await fetch(url);

            if (!response.ok) {
              throw new Error(`API Error: ${response.status}`);
            }

            return response.json();
          }
        );

        const results = await Promise.all(requests);

        if (cancelled) return;

        const productMap = new Map();
        let pages = 1;

        results.forEach((data) => {
          const list = Array.isArray(data?.products)
            ? data.products
            : [];

          list.forEach((item, index) => {
            if (!item) return;

            const id =
              item.product_id ??
              item._id ??
              item.id ??
              `${item.Product_Name || item.product_name || "product"}-${index}`;

            if (!productMap.has(String(id))) {
              productMap.set(String(id), item);
            }
          });

          pages = Math.max(
            pages,
            Number(data?.totalPages) || 1
          );
        });

        setProducts([...productMap.values()]);
        setTotalPages(pages);
        setCurrentPage(page);
      } catch (error) {
        if (cancelled) return;

        console.error("Category Products Error:", error);
        setProducts([]);
        setTotalPages(1);
        setCurrentPage(1);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchProducts();

    return () => {
      cancelled = true;
    };
  }, [location.search, location.pathname]);

  // Checkbox selection: do not navigate until Show Results is clicked
  const applyFilter = (filterType, value) => {
    if (filterType === "subCategory") {
      setSelectedSubCategories((previous) =>
        previous.includes(value)
          ? previous.filter((item) => item !== value)
          : [...previous, value]
      );
    }

    if (filterType === "brand") {
      setSelectedBrands((previous) =>
        previous.includes(value)
          ? previous.filter((item) => item !== value)
          : [...previous, value]
      );
    }
  };

  const handleShowResults = () => {
    const params = new URLSearchParams(location.search);

    params.delete("subCategory");
    params.delete("brand");
    params.set("page", "1");

    selectedSubCategories.forEach((sub) => {
      params.append("subCategory", sub);
    });

    selectedBrands.forEach((brand) => {
      params.append("brand", brand);
    });

    setIsOpen(false);

    navigate(`${location.pathname}?${params.toString()}`);
  };

  const handleResetFilters = () => {
    setSelectedSubCategories([]);
    setSelectedBrands([]);

    const params = new URLSearchParams(location.search);

    params.delete("subCategory");
    params.delete("brand");
    params.set("page", "1");

    navigate(`${location.pathname}?${params.toString()}`);
  };

  const handleClearAll = () => {
    handleResetFilters();
  };

  const handleSort = (event) => {
    const value = event.target.value;
    setSortType(value);

    const params = new URLSearchParams(location.search);

    if (value === "low") {
      params.set("sort", "asc");
    } else if (value === "high") {
      params.set("sort", "desc");
    } else {
      params.delete("sort");
    }

    params.set("page", "1");

    navigate(`${location.pathname}?${params.toString()}`);
  };

  const changePage = (page) => {
    if (
      page < 1 ||
      page > totalPages ||
      page === currentPage
    ) {
      return;
    }

    const params = new URLSearchParams(location.search);
    params.set("page", String(page));

    navigate(`${location.pathname}?${params.toString()}`);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const getPagination = (current, total) => {
    const delta = 2;
    const range = [];
    const result = [];
    let previous;

    for (let i = 1; i <= total; i++) {
      if (
        i === 1 ||
        i === total ||
        (i >= current - delta && i <= current + delta)
      ) {
        range.push(i);
      }
    }

    for (const page of range) {
      if (previous) {
        if (page - previous === 2) {
          result.push(previous + 1);
        } else if (page - previous > 2) {
          result.push("...");
        }
      }

      result.push(page);
      previous = page;
    }

    return result;
  };

  const handleProductClick = (product) => {
    if (!product) return;

    const identifier =
      slugify(product.Product_Name || product.product_name || "") ||
      product.product_id ||
      product._id ||
      product.id;

    if (!identifier) return;

    navigate(`/productDetails/${identifier}`, {
      state: product,
    });
  };

  const isProductWishlisted = (productId) =>
    wishlistItems.some(
      (item) =>
        String(item?.product_id || item?._id || item?.id) ===
        String(productId)
    );

  const handleWishlist = (event, item) => {
    event.stopPropagation();

    const productId = item?.product_id || item?._id || item?.id;

    if (!productId) return;

    if (isProductWishlisted(productId)) {
      dispatch(removeFromWishlist(productId));

      if (typeof window.showNotification === "function") {
        window.showNotification("Removed from Wishlist", "info");
      }
    } else {
      dispatch(
        addToWishlist({
          ...item,
          product_id: productId,
        })
      );

      if (typeof window.showNotification === "function") {
        window.showNotification("Added to Wishlist", "success");
      }
    }
  };

  const paginationItems = getPagination(currentPage, totalPages);

  // Keep the category accordion relevant to the selected top-level type.
  // The API can sometimes return unrelated category names (for example,
  // Amplifiers under type=Guitars), so filter those names on the frontend.
  const visibleCategories = Object.entries(allCategories).filter(
    ([category]) => {
      const categoryName = String(category || "").trim().toLowerCase();
      const selectedType = String(typeParam || "").trim().toLowerCase();

      if (!selectedType) return true;

      if (selectedType.includes("guitar")) {
        return categoryName.includes("guitar") || categoryName.includes("bass guitar");
      }

      // Preserve the API's existing category list for all other top-level types.
      return true;
    }
  );

  const activeFilterCount =
    selectedSubCategories.length + selectedBrands.length;

  return (
    <section className="ecom-products-section">
      <div className="container">
        <div className="ecom-breadcrumb">
          <span onClick={() => navigate("/")}>Home</span>
          {" / "}
          <span className="active-breadcrumb">
            {typeParam || brandParam || activeSub || "Products"}
          </span>
        </div>

        <h2 className="ecom-products-heading">
          {typeParam || brandParam || activeSub || "Products"}
        </h2>

        <div className="ecom-filter-row">
          <button
            type="button"
            className="fpc-filter-btn"
            onClick={() => setIsOpen(true)}
          >
            <FiFilter size={18} />
            <span>Filter</span>

            {activeFilterCount > 0 && (
              <span className="fpc-filter-count">
                {activeFilterCount}
              </span>
            )}
          </button>

          <select
            className="fpc-sort"
            value={sortType}
            onChange={handleSort}
          >
            <option value="">Sort By</option>
            <option value="low">Price: Low → High</option>
            <option value="high">Price: High → Low</option>
          </select>
        </div>

        {/* Filter overlay */}
        <div
          className={`fpc-overlay ${isOpen ? "active" : ""}`}
          onClick={() => setIsOpen(false)}
        >
          <div
            className={`fpc-sidebar ${isOpen ? "open" : ""}`}
            onClick={(event) => event.stopPropagation()}
          >
            {/* Header */}
            <div className="fpc-sidebar-header">
              <div>
                <h3>Filter</h3>
                <p className="fpc-filter-subtitle">
                  Refine your search
                </p>
              </div>

              <div className="fpc-header-actions">
                <button
                  type="button"
                  className="fpc-clear-btn"
                  onClick={handleClearAll}
                  disabled={activeFilterCount === 0}
                >
                  Clear all
                </button>

                <button
                  type="button"
                  className="fpc-close-btn"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close filters"
                >
                  <IoClose size={22} />
                </button>
              </div>
            </div>

            {/* Scrollable filter content */}
            <div className="fpc-filter-content">
              <h3 className="product-cat-heading">
                PRODUCT CATEGORIES
              </h3>

              <div className="fpc-category-list">
                {visibleCategories.map(
                  ([category, subs]) => {
                    const isCategoryOpen =
                      openCategory === category;

                    const subcategories = Array.isArray(subs)
                      ? subs
                      : [];

                    return (
                      <div
                        key={category}
                        className="category-block"
                      >
                        {/* Category name only opens/closes dropdown */}
                        <div className="fpc-category-line">
                          <button
                            type="button"
                            className="fpc-expand-btn"
                            onClick={() =>
                              setOpenCategory(
                                isCategoryOpen ? null : category
                              )
                            }
                            aria-expanded={isCategoryOpen}
                            aria-label={`${
                              isCategoryOpen ? "Collapse" : "Expand"
                            } ${category}`}
                            style={{
                              width: "100%",
                              justifyContent: "space-between",
                              padding: "0 2px",
                              color:
                                isCategoryOpen ? "#ff6600" : undefined,
                            }}
                          >
                            <span>{category}</span>

                            {isCategoryOpen ? (
                              <IoChevronDown />
                            ) : (
                              <IoChevronForward />
                            )}
                          </button>
                        </div>

                        {/* Only subcategories have checkboxes */}
                        {isCategoryOpen && (
                          <div className="subcategory-list">
                            {subcategories.map((sub, index) => (
                              <label
                                key={`${category}-${sub}-${index}`}
                                className="fpc-check-label fpc-sub-label"
                              >
                                <input
                                  type="checkbox"
                                  checked={selectedSubCategories.includes(
                                    sub
                                  )}
                                  onChange={() =>
                                    applyFilter("subCategory", sub)
                                  }
                                />

                                <span
                                  className={`fpc-checkbox ${
                                    selectedSubCategories.includes(sub)
                                      ? "checked"
                                      : ""
                                  }`}
                                >
                                  {selectedSubCategories.includes(sub)
                                    ? "✓"
                                    : ""}
                                </span>

                                <span className="fpc-option-name">
                                  {sub}
                                </span>
                              </label>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  }
                )}
              </div>

              <div className="fpc-section-divider" />

              <h3 className="product-cat-heading">
                <span>BRAND NAME</span>
                <span className="fpc-option-count">
                  {Object.keys(allBrands).length}
                </span>
              </h3>

              <div className="fpc-brand-list">
                {Object.entries(allBrands).map(([brand, count]) => (
                  <label
                    key={brand}
                    className="fpc-check-label"
                  >
                    <input
                      type="checkbox"
                      checked={selectedBrands.includes(brand)}
                      onChange={() => applyFilter("brand", brand)}
                    />

                    <span
                      className={`fpc-checkbox ${
                        selectedBrands.includes(brand)
                          ? "checked"
                          : ""
                      }`}
                    >
                      {selectedBrands.includes(brand) ? "✓" : ""}
                    </span>

                    <span className="fpc-option-name">
                      {brand}
                    </span>

                    {count !== undefined && (
                      <span className="fpc-option-count">
                        {count}
                      </span>
                    )}
                  </label>
                ))}
              </div>
            </div>

            {/* Fixed bottom actions */}
            <div className="fpc-sidebar-footer">
              <button
                type="button"
                className="fpc-reset-btn"
                onClick={handleResetFilters}
              >
                Reset
              </button>

              <button
                type="button"
                className="fpc-apply-btn"
                onClick={handleShowResults}
              >
                Show Results
              </button>
            </div>
          </div>
        </div>

        {/* Products */}
        {loading ? (
          <div className="fpc-loading">Loading...</div>
        ) : products.length === 0 ? (
          <div className="fpc-no-products">
            <img
              src="https://cdn-icons-png.flaticon.com/512/7486/7486740.png"
              alt="No Product Found"
            />

            <h2>Product Not Found</h2>

            <p>No products available for the selected filter.</p>

            <button
              type="button"
              className="fpc-empty-clear"
              onClick={handleResetFilters}
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="ecom-products-grid">
            {products.map((item, index) => {
              if (!item) return null;

              const productId =
                item?.product_id || item?._id || item?.id || index;

              const brand =
                item?.Brand_Name || item?.Brand || "";

              const type =
                item?.Product_Subcategory ||
                item?.Product_Category ||
                item?.Category ||
                "";

              const name =
                item?.Product_Name || item?.product_name || "";

              const model =
                item?.Model_number ||
                item?.Model_Number ||
                item?.model_number ||
                item?.model ||
                "";

              const mrp = Math.round(Number(item?.MRP || 0));
              const cutPrice = Math.round(
                Number(item?.Product_price || 0)
              );

              const image =
                item?.image_01 ||
                item?.Product_Image ||
                item?.image ||
                "/no-image.png";

              const isWishlisted =
                isProductWishlisted(productId);

              return (
                <div
                  className="ecom-product-card"
                  key={productId}
                  onClick={() => handleProductClick(item)}
                >
                  <div className="ecom-product-img">
                    <img
                      src={image}
                      alt={name || "Product"}
                      loading="lazy"
                      onError={(event) => {
                        event.currentTarget.src = "/no-image.png";
                      }}
                    />

                    <button
                      type="button"
                      className={`wishlist-box ${
                        isWishlisted ? "active" : ""
                      }`}
                      onClick={(event) =>
                        handleWishlist(event, item)
                      }
                      aria-label={
                        isWishlisted
                          ? "Remove from wishlist"
                          : "Add to wishlist"
                      }
                    >
                      {isWishlisted ? (
                        <IoIosHeart className="wishlist-icon filled" />
                      ) : (
                        <IoIosHeartEmpty className="wishlist-icon" />
                      )}
                    </button>
                  </div>

                  <div className="ecom-product-info">
                    <div className="ecom-brand-row">
                      <h5 className="ecom-brand">{brand}</h5>

                      {Number(item?.totalReviews || 0) > 0 &&
                        Number(item?.averageRating || 0) > 0 && (
                          <span className="ecom-rating">
                            <FaStar className="rating-star" />
                            {Number(item.averageRating).toFixed(1)}
                            <span className="rating-count">
                              ({item.totalReviews})
                            </span>
                          </span>
                        )}
                    </div>

                    <p className="ecom-model">
                      Model - {model}
                    </p>

                    <p className="ecom-type">{type}</p>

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
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && !loading && (
          <div className="pagination">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => changePage(currentPage - 1)}
            >
              &lt; Prev
            </button>

            {paginationItems.map((page, index) => {
              if (page === "...") {
                return (
                  <span
                    key={`dots-${index}`}
                    className="page-dots"
                  >
                    ...
                  </span>
                );
              }

              return (
                <button
                  type="button"
                  key={page}
                  className={
                    currentPage === page ? "active-page" : ""
                  }
                  onClick={() => changePage(page)}
                >
                  {page}
                </button>
              );
            })}

            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => changePage(currentPage + 1)}
            >
              Next &gt;
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
