
import { useState, useEffect, useRef } from "react";
import { useSearch } from "../context/SearchContext";
import { VscSearch } from "react-icons/vsc";
import { MdClose } from "react-icons/md";
import { useNavigate } from "react-router-dom";
import "./SearchBar.css";

function SearchBar({ onSelect }) {
  const {
    setSearchQuery,
    fetchSuggestions,
    suggestions,
    loadingSuggestions,
  } = useSearch();

  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [history, setHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const wrapperRef = useRef(null);
  const inputRef = useRef(null);
  const debounceRef = useRef(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("searchHistory") || "[]"
      );
      setHistory(Array.isArray(saved) ? saved : []);
    } catch {
      setHistory([]);
    }
  }, []);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target)
      ) {
        setShowHistory(false);
        setShowSuggestions(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  useEffect(() => {
    clearTimeout(debounceRef.current);

    const term = query.trim();

    if (term.length < 2) {
      setShowSuggestions(false);
      return;
    }

    debounceRef.current = setTimeout(() => {
      setShowHistory(false);
      setShowSuggestions(true);
      setActiveIndex(-1);
      fetchSuggestions(term);
    }, 250);

    return () => clearTimeout(debounceRef.current);
  }, [query]);

  const saveHistory = (term) => {
    let saved = [];

    try {
      saved = JSON.parse(
        localStorage.getItem("searchHistory") || "[]"
      );
    } catch {
      saved = [];
    }

    if (!Array.isArray(saved)) saved = [];

    const normalized = (value) =>
      String(value).toLowerCase().replace(/[^a-z0-9]/g, "");

    saved = saved.filter(
      (item) => normalized(item) !== normalized(term)
    );

    saved.unshift(term);
    saved = saved.slice(0, 10);

    localStorage.setItem("searchHistory", JSON.stringify(saved));
    setHistory(saved);
  };

  const removeHistory = (term) => {
    const updated = history.filter((item) => item !== term);

    setHistory(updated);
    localStorage.setItem("searchHistory", JSON.stringify(updated));

    if (!updated.length) setShowHistory(false);
  };

  const getSuggestionLabel = (item) => {
    if (typeof item === "string") return item;

    return (
      item?.suggestionLabel ||
      item?.Product_Name ||
      item?.product_name ||
      item?.productName ||
      item?.Brand_Name ||
      item?.brand_name ||
      item?.product_id ||
      item?.SKU ||
      ""
    );
  };

  const runSearch = (value) => {
    const term = String(value || "").trim();

    if (!term) {
      inputRef.current?.focus();
      return;
    }

    saveHistory(term);
    setSearchQuery(term);
    setQuery("");
    setShowHistory(false);
    setShowSuggestions(false);
    setActiveIndex(-1);

    // SearchPage reads q from the URL and fetches the products.
    navigate(`/search?q=${encodeURIComponent(term)}`);

    onSelect?.();
    inputRef.current?.blur();
  };

  const handleKeyDown = (event) => {
    if (event.key === "Escape") {
      setShowSuggestions(false);
      setShowHistory(false);
      return;
    }

    if (event.key === "ArrowDown" && showSuggestions) {
      event.preventDefault();

      if (suggestions.length) {
        setActiveIndex((previous) =>
          previous >= suggestions.length - 1 ? 0 : previous + 1
        );
      }
      return;
    }

    if (event.key === "ArrowUp" && showSuggestions) {
      event.preventDefault();

      if (suggestions.length) {
        setActiveIndex((previous) =>
          previous <= 0 ? suggestions.length - 1 : previous - 1
        );
      }
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();

      if (
        showSuggestions &&
        activeIndex >= 0 &&
        suggestions[activeIndex]
      ) {
        runSearch(getSuggestionLabel(suggestions[activeIndex]));
      } else {
        // Enter without selecting a suggestion searches the typed query.
        runSearch(query);
      }
    }
  };

  return (
    <div className="kr-search-wrapper" ref={wrapperRef}>
      <div className="kr-search-box">
        <input
          ref={inputRef}
          type="search"
          inputMode="search"
          enterKeyHint="search"
          value={query}
          placeholder="Search for instruments..."
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          className="kr-search-input"
          onChange={(event) => {
            setQuery(event.target.value);
            setSearchQuery(event.target.value);
            setShowHistory(false);
          }}
          onFocus={() => {
            if (query.trim().length >= 2) {
              setShowSuggestions(true);
            } else if (history.length) {
              setShowHistory(true);
            }
          }}
          onKeyDown={handleKeyDown}
          aria-label="Search products"
          aria-expanded={showSuggestions}
        />

        {query ? (
          <button
            type="button"
            className="kr-search-btn"
            aria-label="Clear search"
            onClick={() => {
              setQuery("");
              setSearchQuery("");
              setShowSuggestions(false);
              inputRef.current?.focus();
            }}
          >
            <MdClose />
          </button>
        ) : (
          <button
            type="button"
            className="kr-search-btn"
            aria-label="Search"
            onClick={() => runSearch(query)}
          >
            <VscSearch />
          </button>
        )}
      </div>

      {showSuggestions && (
        <div className="kr-search-history kr-suggestions-panel">
          {loadingSuggestions ? (
            <div className="kr-history-item">
              Searching products...
            </div>
          ) : suggestions.length > 0 ? (
            <>
              <div className="kr-suggestion-heading">
                PRODUCTS &amp; BRANDS
              </div>

              {suggestions.map((item, index) => {
                const label = getSuggestionLabel(item);

                if (!label) return null;

                const brand =
                  typeof item === "object"
                    ? item?.suggestionBrand || item?.Brand_Name || ""
                    : "";

                return (
                  <button
                    type="button"
                    key={`${label}-${index}`}
                    className={`kr-history-item kr-product-suggestion ${
                      activeIndex === index ? "active" : ""
                    }`}
                    onMouseEnter={() => setActiveIndex(index)}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => runSearch(label)}
                  >
                    <span className="kr-suggestion-icon">
                      <VscSearch />
                    </span>

                    <span className="kr-suggestion-copy">
                      <strong>{label}</strong>
                      {brand && brand !== label && (
                        <small>{brand}</small>
                      )}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                className="kr-search-all"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => runSearch(query)}
              >
                Search for "{query}" →
              </button>
            </>
          ) : (
            <div className="kr-no-suggestions">
              <VscSearch />
              <strong>No exact match found</strong>
              <span>Try a product name, brand or model number.</span>

              <button
                type="button"
                className="kr-search-all"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => runSearch(query)}
              >
                Search for "{query}" →
              </button>
            </div>
          )}
        </div>
      )}

      {showHistory && history.length > 0 && (
        <div className="kr-search-history">
          {history.map((item, index) => (
            <div
              key={`${item}-${index}`}
              className="kr-history-item"
            >
              <button
                type="button"
                className="kr-history-left"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => runSearch(item)}
              >
                <VscSearch />
                <span>{item}</span>
              </button>

              <button
                type="button"
                className="kr-history-delete"
                aria-label={`Remove ${item}`}
                onClick={() => removeHistory(item)}
              >
                <MdClose />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default SearchBar;
