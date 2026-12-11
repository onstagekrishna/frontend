
import React, { useEffect, useMemo, useRef, useState } from "react";

const PRODUCT_API = "https://api.onstage.co.in/api/v1/categoryProduct";

const COLORS = [
  "#4f46e5",
  "#06b6d4",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
  "#f97316",
];

const INITIAL_DATA = {
  products: 0,
  brands: 0,
  users: 0,
  brandData: [],
};

const getProductsArray = (result) => {
  const possibleArrays = [
    result?.products,
    result?.product,
    result?.data,
    result?.result,
    result?.productsData,
  ];

  return possibleArrays.find(Array.isArray) || [];
};

const getBrandName = (product) => {
  const brand =
    product?.Brand_Name ||
    product?.brandName ||
    product?.brand_name ||
    product?.brand?.Brand_Name ||
    product?.brand?.brandName ||
    product?.brand?.name;

  return typeof brand === "string" && brand.trim()
    ? brand.trim()
    : "Unknown";
};

export default function Dashboard() {
  const graphRef = useRef(null);
  const dragCleanupRef = useRef(null);

  const [data, setData] = useState(INITIAL_DATA);
  const [loading, setLoading] = useState(true);

  // Fetch dashboard data
  useEffect(() => {
    const controller = new AbortController();

    const fetchDashboardData = async () => {
      try {
        setLoading(true);

        const params = new URLSearchParams({
          page: "1",
          limit: "10000",
        });

        const response = await fetch(
          `${PRODUCT_API}?${params.toString()}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error(`API Error: ${response.status}`);
        }

        const result = await response.json();

        const productsArray = getProductsArray(result);

        // Count products brand-wise
        const brandCount = new Map();

        productsArray.forEach((product) => {
          const brandName = getBrandName(product);

          brandCount.set(
            brandName,
            (brandCount.get(brandName) || 0) + 1
          );
        });

        const brandData = Array.from(
          brandCount,
          ([name, count]) => ({
            name,
            productCount: count,
          })
        );

        const totalProducts =
          result?.totalProducts ??
          result?.total ??
          result?.totalCount ??
          productsArray.length;

        if (!controller.signal.aborted) {
          setData({
            products: Number(totalProducts) || 0,
            brands: brandData.length,
            users: 0,
            brandData,
          });
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Dashboard error:", error);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchDashboardData();

    return () => {
      controller.abort();
    };
  }, []);

  // Sort brands only when brand data changes
  const brandEntries = useMemo(() => {
    return [...data.brandData].sort(
      (a, b) => b.productCount - a.productCount
    );
  }, [data.brandData]);

  // Calculate maximum bar value
  const maxVal = useMemo(() => {
    return Math.max(
      1,
      ...brandEntries.map((item) => item.productCount)
    );
  }, [brandEntries]);

  // Cleanup previous drag listeners
  const cleanupDrag = () => {
    if (dragCleanupRef.current) {
      dragCleanupRef.current();
      dragCleanupRef.current = null;
    }
  };

  // Graph drag functionality
  const handleMouseDown = (e) => {
    if (e.button !== 0) return;

    const slider = graphRef.current;
    if (!slider) return;

    cleanupDrag();

    slider.classList.add("mmad-dragging");

    const startX = e.pageX - slider.offsetLeft;
    const scrollLeft = slider.scrollLeft;

    const handleMouseMove = (ev) => {
      const x = ev.pageX - slider.offsetLeft;
      const walk = (x - startX) * 2;

      slider.scrollLeft = scrollLeft - walk;
    };

    const handleMouseUp = () => {
      cleanupDrag();
    };

    dragCleanupRef.current = () => {
      slider.classList.remove("mmad-dragging");

      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  };

  // Remove listeners when component unmounts
  useEffect(() => {
    return () => {
      cleanupDrag();
    };
  }, []);

  const stats = [
    { label: "TOTAL PRODUCTS", value: data.products },
    { label: "TOTAL USERS", value: data.users },
    { label: "TOTAL BRANDS", value: data.brands },
  ];

  return (
    <div className="mmad-dashboard">
      <h1>Dashboard Overview</h1>

      <p className="mmad-subtitle">
        Essential metrics and brand-wise distribution
      </p>

      <div className="mmad-stats-grid">
        {stats.map((item) => (
          <div className="mmad-stat-card" key={item.label}>
            <h4>{item.label}</h4>
            <h2>{loading ? "..." : item.value}</h2>
          </div>
        ))}
      </div>

      <div className="mmad-graph-card">
        <div className="mmad-graph-header">
          <h2>Brand-wise Products</h2>

          <span>
            Total Products: {loading ? "..." : data.products}
          </span>
        </div>

        <div
          ref={graphRef}
          className="mmad-bar-slider"
          onMouseDown={handleMouseDown}
        >
          {loading ? (
            <div className="mmad-placeholder">
              Loading graph...
            </div>
          ) : brandEntries.length > 0 ? (
            brandEntries.map((item, index) => (
              <div className="mmad-bar-item" key={item.name}>
                <div className="mmad-bar-bg">
                  <div
                    className="mmad-bar-fill"
                    style={{
                      height: `${
                        (item.productCount / maxVal) * 100
                      }%`,
                      backgroundColor:
                        COLORS[index % COLORS.length],
                    }}
                  >
                    <span>{item.productCount}</span>
                  </div>
                </div>

                <p title={item.name}>{item.name}</p>
              </div>
            ))
          ) : (
            <div className="mmad-placeholder">
              No brand data found
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
