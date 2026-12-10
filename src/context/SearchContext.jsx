
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";

const SearchContext = createContext(null);

const BASE_URL = "https://api.onstage.co.in/api/v1";

const BRAND_CORRECTIONS = {
  fenr: "fender",
  fndr: "fender",
  fenderr: "fender",
  fender: "fender",
  ymh: "yamaha",
  yamha: "yamaha",
  yammaha: "yamaha",
  ibnez: "ibanez",
  ibanezz: "ibanez",
  rolandd: "roland",
  casioo: "casio",
  casoi: "casio",
  nuxx: "nux",
};

const normalize = (value = "") =>
  String(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");

const getTokens = (value = "") =>
  String(value)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

const correctWord = (word) =>
  BRAND_CORRECTIONS[normalize(word)] || word;

const correctSearchTerm = (query = "") =>
  getTokens(query).map(correctWord).join(" ");

const getProductName = (item) =>
  item?.Product_Name ||
  item?.product_name ||
  item?.productName ||
  item?.Name ||
  item?.name ||
  item?.title ||
  "";

const getBrand = (item) =>
  item?.Brand_Name ||
  item?.Brand ||
  item?.brand_name ||
  item?.brand ||
  item?.manufacturer ||
  "";

const getProductId = (item) =>
  item?.product_id ||
  item?.Product_ID ||
  item?.Product_Code ||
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

const getSearchText = (item) => [
  getProductName(item),
  getBrand(item),
  getProductId(item),
  getCategory(item),
  item?.Model,
  item?.model,
  item?.Description,
  item?.description,
].map(normalize).join(" ");

const getUniqueKey = (item) => {
  const id = normalize(getProductId(item));

  if (id) return `id-${id}`;

  return `product-${normalize(getProductName(item))}-${normalize(
    getBrand(item)
  )}`;
};

// Levenshtein distance for basic typo tolerance.
const editDistance = (a, b) => {
  if (!a || !b) return Math.max(a.length, b.length);

  const matrix = Array.from(
    { length: b.length + 1 },
    (_, i) => [i]
  );

  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] +
          (b[i - 1] === a[j - 1] ? 0 : 1)
      );
    }
  }

  return matrix[b.length][a.length];
};

const tokenMatches = (token, text) => {
  if (!token || !text) return false;

  const words = text.split(/\s+/).filter(Boolean);

  return words.some((word) => {
    if (
      word === token ||
      word.startsWith(token) ||
      word.includes(token)
    ) {
      return true;
    }

    // Avoid fuzzy matching very short words.
    if (token.length >= 5 && word.length >= 5) {
      return editDistance(token, word) <= 1;
    }

    return false;
  });
};

const rankProducts = (products, query) => {
  const correctedQuery = correctSearchTerm(query);
  const queryTokens = [...new Set(getTokens(correctedQuery))];

  if (!queryTokens.length) return products;

  return products
    .map((item, index) => {
      const name = normalize(getProductName(item));
      const brand = normalize(getBrand(item));
      const id = normalize(getProductId(item));
      const category = normalize(getCategory(item));
      const allText = getSearchText(item);

      let score = 0;
      let matchedTokens = 0;

      const fullQuery = normalize(correctedQuery);

      // Exact and phrase matches.
      if (name === fullQuery) score += 200;
      if (brand === fullQuery) score += 220;
      if (id === fullQuery) score += 250;
      if (category === fullQuery) score += 100;

      if (name.includes(fullQuery)) score += 100;
      if (brand.includes(fullQuery)) score += 120;
      if (id.includes(fullQuery)) score += 80;

      queryTokens.forEach((token) => {
        let tokenScore = 0;

        if (brand === token) tokenScore = Math.max(tokenScore, 100);
        else if (brand.startsWith(token)) {
          tokenScore = Math.max(tokenScore, 85);
        } else if (tokenMatches(token, brand)) {
          tokenScore = Math.max(tokenScore, 75);
        }

        if (name === token) tokenScore = Math.max(tokenScore, 90);
        else if (name.startsWith(token)) {
          tokenScore = Math.max(tokenScore, 75);
        } else if (tokenMatches(token, name)) {
          tokenScore = Math.max(tokenScore, 60);
        }

        if (tokenMatches(token, category)) {
          tokenScore = Math.max(tokenScore, 35);
        }

        if (tokenMatches(token, id)) {
          tokenScore = Math.max(tokenScore, 45);
        }

        if (tokenMatches(token, allText)) {
          matchedTokens++;
          score += tokenScore || 20;
        }
      });

      // Prefer products matching more of the entered words.
      score += matchedTokens * 15;

      return {
        item,
        score,
        matchedTokens,
        index,
      };
    })
    .filter((entry) => entry.score > 0)
    .sort(
      (a, b) =>
        b.matchedTokens - a.matchedTokens ||
        b.score - a.score ||
        a.index - b.index
    )
    .map((entry) => entry.item);
};

const extractProducts = (result) => {
  if (Array.isArray(result)) return result;

  const possibleArrays = [
    result?.data,
    result?.products,
    result?.results,
    result?.data?.products,
    result?.data?.results,
    result?.data?.data,
    result?.result?.products,
  ];

  for (const value of possibleArrays) {
    if (Array.isArray(value)) return value;
  }

  if (
    result?.product ||
    result?.data?.product
  ) {
    return [result.product || result.data.product];
  }

  return [];
};

const removeDuplicates = (products) => {
  const seen = new Set();

  return products.filter((item) => {
    const key = getUniqueKey(item);

    if (!key || key === "product--") return false;
    if (seen.has(key)) return false;

    seen.add(key);
    return true;
  });
};

export const SearchProvider = ({ children }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [noResultsFound, setNoResultsFound] = useState(false);
  const [searchError, setSearchError] = useState("");

  const searchRequestId = useRef(0);
  const suggestionRequestId = useRef(0);

  // Restore previous search.
  useEffect(() => {
    try {
      const savedResults = JSON.parse(
        localStorage.getItem("searchResults") || "[]"
      );

      const savedQuery =
        localStorage.getItem("searchQuery") || "";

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

  // Existing backend API — no backend changes.
  const requestProducts = async (query) => {
    const response = await fetch(
      `${BASE_URL}/search-products?q=${encodeURIComponent(query)}`
    );

    if (!response.ok) {
      throw new Error(`Search API returned ${response.status}`);
    }

    const result = await response.json();

    return extractProducts(result);
  };

  // Search full phrase and individual keywords.
  const fetchAllMatches = async (query) => {
    const corrected = correctSearchTerm(query);
    const tokens = [...new Set(getTokens(corrected))];

    const searchTerms = [
      corrected,
      ...(
        tokens.length > 1
          ? tokens
          : []
      ),
    ];

    const uniqueTerms = [
      ...new Set(searchTerms.filter(Boolean)),
    ];

    const responses = await Promise.allSettled(
      uniqueTerms.map((term) => requestProducts(term))
    );

    const successfulResponses = responses
      .filter((response) => response.status === "fulfilled")
      .flatMap((response) => response.value);

    if (
      successfulResponses.length === 0 &&
      responses.some((response) => response.status === "rejected")
    ) {
      throw new Error("Unable to fetch search results.");
    }

    return removeDuplicates(successfulResponses);
  };

  // Suggestions while typing.
  const fetchSuggestions = useCallback(async (query) => {
    const term = String(query || "").trim();
    const requestId = ++suggestionRequestId.current;

    if (term.length < 2) {
      setSuggestions([]);
      setLoadingSuggestions(false);
      return;
    }

    setLoadingSuggestions(true);

    try {
      let products = await fetchAllMatches(term);

      if (requestId !== suggestionRequestId.current) return;

      let ranked = rankProducts(products, term);

      // If corrected query has no match, try original spelling.
      if (!ranked.length) {
        products = await requestProducts(term);

        if (requestId !== suggestionRequestId.current) return;

        ranked = rankProducts(products, term);
      }

      const finalProducts = ranked.length
        ? ranked
        : products;

      setSuggestions(
        removeDuplicates(finalProducts)
          .slice(0, 8)
          .map((item) => ({
            ...item,
            suggestionLabel:
              getProductName(item) ||
              getBrand(item) ||
              getProductId(item),
            suggestionBrand: getBrand(item),
          }))
      );
    } catch (error) {
      console.error("Suggestion error:", error);

      if (requestId === suggestionRequestId.current) {
        setSuggestions([]);
      }
    } finally {
      if (requestId === suggestionRequestId.current) {
        setLoadingSuggestions(false);
      }
    }
  }, []);

  // Main search.
  const handleSearch = useCallback(async (customQuery) => {
    const term = String(customQuery ?? searchQuery).trim();

    if (!term) {
      setSearchResults([]);
      setNoResultsFound(false);
      setSearchError("");
      return;
    }

    const requestId = ++searchRequestId.current;

    setSearchQuery(term);
    setLoading(true);
    setNoResultsFound(false);
    setSearchError("");
    setSuggestions([]);

    try {
      let products = await fetchAllMatches(term);

      if (requestId !== searchRequestId.current) return;

      let ranked = rankProducts(products, term);

      // Try the original query if corrected search has no matches.
      if (!ranked.length) {
        products = await requestProducts(term);

        if (requestId !== searchRequestId.current) return;

        ranked = rankProducts(products, term);
      }

      if (ranked.length) {
        setSearchResults(removeDuplicates(ranked));
        setNoResultsFound(false);
        return;
      }

      // Exact product ID / SKU fallback.
      const idResponse = await fetch(
        `${BASE_URL}/product/${encodeURIComponent(term)}`
      );

      if (requestId !== searchRequestId.current) return;

      if (idResponse.ok) {
        const idResult = await idResponse.json();

        const product =
          idResult?.product ||
          idResult?.data?.product ||
          (
            idResult?.data &&
            !Array.isArray(idResult.data)
              ? idResult.data
              : null
          );

        if (idResult?.success && product) {
          setSearchResults(
            removeDuplicates(
              Array.isArray(product) ? product : [product]
            )
          );

          setNoResultsFound(false);
          return;
        }
      }

      setSearchResults([]);
      setNoResultsFound(true);
    } catch (error) {
      console.error("Main search error:", error);

      if (requestId === searchRequestId.current) {
        setSearchResults([]);
        setNoResultsFound(false);
        setSearchError(
          "Products could not be loaded. Please check your connection and try again."
        );
      }
    } finally {
      if (requestId === searchRequestId.current) {
        setLoading(false);
      }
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
