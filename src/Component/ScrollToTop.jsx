
import { useLayoutEffect } from "react";
import {
  useLocation,
  useNavigationType,
} from "react-router-dom";

const STORAGE_KEY = "onstage-scroll-positions";

function getPositions() {
  try {
    return JSON.parse(
      sessionStorage.getItem(STORAGE_KEY) || "{}"
    );
  } catch {
    return {};
  }
}

function savePosition(key, y) {
  try {
    const positions = getPositions();
    positions[key] = y;

    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(positions)
    );
  } catch (error) {
    console.error("Scroll position save error:", error);
  }
}

export default function ScrollToTop() {
  const location = useLocation();
  const navigationType = useNavigationType();

  const { key } = location;

  useLayoutEffect(() => {
    // Browser ki automatic scrolling ko disable karo
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }

    let restoring = navigationType === "POP";
    let animationId;
    let timeoutId;
    let observer;

    const savedPositions = getPositions();
    const targetY =
      navigationType === "POP"
        ? savedPositions[key] ?? 0
        : 0;

    const handleScroll = () => {
      if (restoring) return;

      savePosition(key, window.scrollY);
    };

    const startListening = () => {
      if (restoring) return;

      window.addEventListener(
        "scroll",
        handleScroll,
        { passive: true }
      );

      savePosition(key, window.scrollY);
    };

    const stopListening = () => {
      window.removeEventListener(
        "scroll",
        handleScroll
      );
    };

    const finishRestore = (position) => {
      if (!restoring) return;

      window.scrollTo({
        left: 0,
        top: position,
        behavior: "instant",
      });

      restoring = false;

      if (observer) observer.disconnect();
      if (timeoutId) clearTimeout(timeoutId);

      startListening();
    };

    stopListening();

    if (navigationType !== "POP") {
      window.scrollTo({
        left: 0,
        top: 0,
        behavior: "instant",
      });

      restoring = false;
      startListening();

      return () => {
        stopListening();
        savePosition(key, window.scrollY);
      };
    }

    const tryRestore = () => {
      if (!restoring) return;

      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight -
          window.innerHeight
      );

      if (maxScroll >= targetY) {
        finishRestore(targetY);
      } else {
        animationId =
          requestAnimationFrame(tryRestore);
      }
    };

    if (targetY <= 0) {
      finishRestore(0);
    } else {
      if ("ResizeObserver" in window) {
        observer = new ResizeObserver(() => {
          tryRestore();
        });

        observer.observe(document.documentElement);
      }

      animationId =
        requestAnimationFrame(tryRestore);

      // Content bahut der se load ho to fallback
      timeoutId = setTimeout(() => {
        if (!restoring) return;

        const maxScroll = Math.max(
          0,
          document.documentElement.scrollHeight -
            window.innerHeight
        );

        finishRestore(Math.min(targetY, maxScroll));
      }, 8000);
    }

    return () => {
      stopListening();

      cancelAnimationFrame(animationId);

      if (timeoutId) clearTimeout(timeoutId);
      if (observer) observer.disconnect();

      // Agle page par jaane se pehle current position save karo
      if (!restoring) {
        savePosition(key, window.scrollY);
      }
    };
  }, [key, navigationType]);

  return null;
}
