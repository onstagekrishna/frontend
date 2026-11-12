
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";

const SearchContext = createContext();

const BASE_URL = "https://api.onstage.co.in/api/v1";

// Common brand spelling corrections.
// Add more entries here as needed.
const BRAND_CORRECTIONS = {
  fenr: "fender",
  fndr: "fender",
  fenderr: "fender",
  ymh: "yamaha",
  yamha: "yamaha",
  ibnez: "ibanez",
  ibanez: "ibanez",
  rolandd: "roland",
  casioo: "casio",
};

const normalize = (value = "") =>
  String(value).toLowerCase().replace(/[^a-z0-9]/g, "");

const correctSearchTerm = (query) => {
  const trimmed = String(query || "").trim();
  return BRAND_CORRECTIONS[normalize(trimmed)] || trimmed;
};

const getProductName = (item) =>
  item?.Product_Name ||
  item?.product_name ||
  item?.productName ||
  item?.Name ||
  item?.name ||
  "";

const getBrand = (item) =>
  item?.Brand_Name ||
  item?.Brand ||
  item?.brand_name ||
  item?.brand ||
  "";

const getProductId = (item) =>
  item?.product_id ||
  item?.Product_ID ||
  item?._id ||
  item?.sku ||
  item?.SKU ||
  "";

const getCategory = (item) =>
  item?.Product_Subcategory ||
  item?.Product_Category ||
  item?.Category_Name ||
  item?.Category ||
  item?.category ||
  "";

const rankProducts = (products, query) => {
  const q = normalize(query);

  return products
    .map((item, index) => {
      const name = normalize(getProductName(item));
      const brand = normalize(getBrand(item));
      const id = normalize(getProductId(item));
      const category = normalize(getCategory(item));

      let score = 0;

      if (name === q) score += 100;
      if (brand === q) score += 100;
      if (id === q) score += 110;
      if (category === q) score += 80;

      if (name.startsWith(q)) score += 60;
      if (brand.startsWith(q)) score += 55;
      if (id.startsWith(q)) score += 50;

      if (name.includes(q)) score += 30;
      if (brand.includes(q)) score += 25;
      if (category.includes(q)) score += 20;
      if (id.includes(q)) score += 15;

      return { item, score, index };
    })
    .filter((entry) => entry.score > 0)
    .sort(
      (a, b) => b.score - a.score || a.index - b.index
    )
    .map((entry) => entry.item);
};

const extractProducts = (result) => {
  if (Array.isArray(result?.data)) return result.data;
  if (Array.isArray(result?.products)) return result.products;
  if (Array.isArray(result?.data?.products)) {
    return result.data.products;
  }
  if (Array.isArray(result?.results)) return result.results;
  return [];
};

export const SearchProvider = ({ children }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [noResultsFound, setNoResultsFound] = useState(false);
  const [searchError, setSearchError] = useState("");

  useEffect(() => {
    try {
      const savedResults = JSON.parse(
        localStorage.getItem("searchResults") || "[]"
      );
      const savedQuery = localStorage.getItem("searchQuery") || "";

      if (Array.isArray(savedResults)) {
        setSearchResults(savedResults);
      }

      setSearchQuery(savedQuery);
    } catch (error) {
      console.error("Search storage error:", error);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        "searchResults",
        JSON.stringify(searchResults)
      );
    } catch (error) {
      console.error("Could not save search results:", error);
    }
  }, [searchResults]);

  useEffect(() => {
    try {
      localStorage.setItem("searchQuery", searchQuery);
    } catch (error) {
      console.error("Could not save search query:", error);
    }
  }, [searchQuery]);

  const requestProducts = async (query) => {
    const response = await fetch(
      `${BASE_URL}/search-products?q=${encodeURIComponent(query)}`
    );

    if (!response.ok) {
      throw new Error(`Search API returned ${response.status}`);
    }

    const result = await response.json();

    return {
      result,
      products: extractProducts(result),
    };
  };

  const fetchSuggestions = useCallback(async (query) => {
    const term = String(query || "").trim();

    if (!term) {
      setSuggestions([]);
      setLoadingSuggestions(false);
      return;
    }

    setLoadingSuggestions(true);

    try {
      const correctedTerm = correctSearchTerm(term);
      let responseData = await requestProducts(correctedTerm);
      let products = responseData.products;

      // If corrected search returns nothing, try the original query.
      if (!products.length && normalize(correctedTerm) !== normalize(term)) {
        responseData = await requestProducts(term);
        products = responseData.products;
      }

      const ranked = rankProducts(products, correctedTerm);
      const list = ranked.length ? ranked : products;
      const seen = new Set();

      const unique = list
        .filter((item) => {
          const label =
            getProductName(item) ||
            getBrand(item) ||
            getProductId(item);

          const key = normalize(label);

          if (!key || seen.has(key)) return false;

          seen.add(key);
          return true;
        })
        .map((item) => ({
          ...item,
          suggestionLabel:
            getProductName(item) ||
            getBrand(item) ||
            getProductId(item),
        }));

      setSuggestions(unique.slice(0, 8));
    } catch (error) {
      console.error("Suggestion error:", error);
      setSuggestions([]);
    } finally {
      setLoadingSuggestions(false);
    }
  }, []);

  const handleSearch = useCallback(async (customQuery) => {
    const term = String(customQuery ?? searchQuery).trim();

    if (!term) {
      setSearchResults([]);
      setNoResultsFound(false);
      setSearchError("");
      return;
    }

    const correctedTerm = correctSearchTerm(term);

    setSearchQuery(term);
    setLoading(true);
    setNoResultsFound(false);
    setSearchError("");
    setSuggestions([]);

    try {
      let responseData = await requestProducts(correctedTerm);
      let products = responseData.products;

      // Try the original spelling if the corrected term returns no products.
      if (!products.length && normalize(correctedTerm) !== normalize(term)) {
        responseData = await requestProducts(term);
        products = responseData.products;
      }

      if (products.length) {
        const ranked = rankProducts(products, correctedTerm);
        setSearchResults(ranked.length ? ranked : products);
        setNoResultsFound(false);
        return;
      }

      // Exact product/SKU fallback.
      const idResponse = await fetch(
        `${BASE_URL}/product/${encodeURIComponent(term)}`
      );

      if (idResponse.ok) {
        const idResult = await idResponse.json();
        const product =
          idResult?.product ||
          idResult?.data?.product ||
          (idResult?.data && !Array.isArray(idResult.data)
            ? idResult.data
            : null);

        if (idResult?.success && product) {
          setSearchResults(
            Array.isArray(product) ? product : [product]
          );
          setNoResultsFound(false);
          return;
        }
      }

      setSearchResults([]);
      setNoResultsFound(true);
    } catch (error) {
      console.error("Main search error:", error);
      setSearchResults([]);
      setNoResultsFound(false);
      setSearchError(
        "Products could not be loaded. Please check your connection and try again."
      );
    } finally {
      setLoading(false);
    }
  }, [searchQuery]);

  return (
    <SearchContext.Provider
      value={{
        searchQuery,
        setSearchQuery,
        searchResults,
        setSearchResults,
        handleSearch,
        fetchSuggestions,
        suggestions,
        loading,
        loadingSuggestions,
        noResultsFound,
        searchError,
      }}
    >
      {children}
    </SearchContext.Provider>
  );
};

export const useSearch = () => useContext(SearchContext);
