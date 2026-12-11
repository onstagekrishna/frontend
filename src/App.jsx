import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";

import { useRef, useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";

import { setUser } from "./Redux/Slices/AuthSlice";

import ProductDetails from "./Component/ProductDetails";
import Header from "./Component/Header";
import Footer from "./Component/Footer";
import OurProductCat from "./Pages/OurProductCat";
import Signup from "./Component/Signup";
import Login from "./Component/Login";
import AboutUs from "./Pages/AboutUs";
import CartPage from "./Pages/CartPage";
import WishlistPage from "./Pages/WishListPage";
import Home from "./Component/Home";
import ScrollToTop from "./Component/ScrollToTop";
import FilterProductByCategoryes from "./Pages/FilterProductByCategoryes";
import AddressPage from "./Pages/AddressPage";
import SearchPage from "./Pages/SearchPage";
import Profile from "./Pages/Profile";

import AccountLayout from "./Pages/Account/AccountLayout";
import MyOrders from "./Pages/Account/MyOrders";
import CustomerCare from "./Pages/Account/CustomerCare";
import Refund from "./Pages/Account/Refund";
import UpdatePassword from "./Pages/Account/UpdatePassword";
import GiftCards from "./Pages/Account/GiftCards";

import AdminLayout from "./Admin/AdminLayout";
import Dashboard from "./Admin/Dashboard";
import AdminOrders from "./Admin/Orders";
import UploadFile from "./Admin/UploadFile";
import UserQueries from "./Admin/UserQueries";
import UpdateOrders from "./Admin/UpdateOrders";
import RefundedOrder from "./Admin/RefundedOrder";

import { SearchProvider } from "./context/SearchContext";
import LoginPopup from "./Component/LoginPopup";

import ForgotPassword from "./Pages/ForgotPassword";
import ResetPassword from "./Pages/ResetPassword";
import WhatsappChat from "./Component/WhatsappChat";

import TermsConditions from "./Pages/TermsConditions";
import PrivacyPolicy from "./Pages/PrivacyPolicy";
import RefundPolicy from "./Pages/RefundPolicy";
import BlogDetails from "./Pages/BlogDetails";
import VerifyOTP from "./Pages/VerifyOTP";

import ChangePasswordFromEmail from "./Pages/ChangePasswordFromEmail";
import LoadingIcon from "./Component/LoadingIcon";
import Contact from "./Pages/Contact";
import Faq from "./Pages/Faq";
import CursorMusic from "./Component/CursorMusic";

function AppContent() {
  const productsRef = useRef(null);
  const popupTimerRef = useRef(null);

  const location = useLocation();
  const dispatch = useDispatch();

  const { user } = useSelector((state) => state.auth);

  const [showPopup, setShowPopup] = useState(false);
  const [pageLoading, setPageLoading] = useState(false);

  // Neon guitar intro: sirf pehli baar (jab tak tab khula hai)
  const [showIntro, setShowIntro] = useState(
    () => sessionStorage.getItem("introShown") !== "true"
  );

  const isAdminRoute = location.pathname
    .toLowerCase()
    .startsWith("/admin");

  const handleProductsClick = () => {
    productsRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  };

  /* =========================
     POP NOTIFY
  ========================= */

  useEffect(() => {
    const cssLink = document.createElement("link");
    cssLink.rel = "stylesheet";
    cssLink.href =
      "https://cdn.jsdelivr.net/gh/lekoala/pop-notify/pop-notify.css";

    document.head.appendChild(cssLink);

    const iconLink = document.createElement("link");
    iconLink.rel = "stylesheet";
    iconLink.href =
      "https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0";

    document.head.appendChild(iconLink);

    const script = document.createElement("script");
    script.type = "module";
    script.src =
      "https://cdn.jsdelivr.net/gh/lekoala/pop-notify@master/pop-notify.min.js";

    document.body.appendChild(script);

    script.onload = () => {
      customElements.whenDefined("pop-notify").then(() => {
        const popNotify = customElements.get("pop-notify");

        popNotify.configure({
          placement: "top-center",
          stacking: true,
          maxNotifications: 3,
          iconTransformer: (icon) =>
            `<span class="material-symbols-outlined">${icon}</span>`,
        });

        window.showNotification = (message, type = "success") => {
          let icon = "check_circle";

          if (type === "error") icon = "error";
          if (type === "warning") icon = "warning";
          if (type === "info") icon = "info";

          const notifications =
            document.querySelectorAll("pn-notification");

          if (notifications.length >= 3) {
            notifications[0].remove();
          }

          popNotify.notify(message, {
            variant: type,
            icon,
            duration: 2000,
          });
        };
      });
    };

    return () => {
      if (document.head.contains(cssLink)) {
        document.head.removeChild(cssLink);
      }

      if (document.head.contains(iconLink)) {
        document.head.removeChild(iconLink);
      }

      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, []);

  /* =========================
     GET USER
  ========================= */

  useEffect(() => {
    const getUser = async () => {
      try {
        const res = await fetch(
          "https://api.onstage.co.in/api/v1/me",
          {
            credentials: "include",
            method: "GET",
          }
        );

        const data = await res.json();

        if (data?.user) {
          dispatch(
            setUser({
              user: data.user,
              token: localStorage.getItem("token"),
            })
          );
        }
      } catch (err) {
        console.log("User fetch error:", err);
      }
    };

    getUser();
  }, [dispatch]);

  /* =========================
     MANUAL LOGIN POPUP
  ========================= */

  useEffect(() => {
    window.openLoginPopup = () => {
      const path = location.pathname.toLowerCase();

      const isAuthPage =
        path === "/login" ||
        path === "/signup" ||
        path === "/verify-otp";

      if (
        user ||
        isAuthPage ||
        path.startsWith("/admin")
      ) {
        return;
      }

      setShowPopup(true);
    };

    return () => {
      delete window.openLoginPopup;
    };
  }, [location.pathname, user]);

  /* =========================
     INTRO PRELOADER (sirf pehli baar)
  ========================= */

  useEffect(() => {
    if (!showIntro) return;

    const timer = setTimeout(() => {
      sessionStorage.setItem("introShown", "true");
      setShowIntro(false);
    }, 3200);

    return () => clearTimeout(timer);
  }, [showIntro]);

  /* =========================
     PAGE LOADING
  ========================= */

  useEffect(() => {
    setPageLoading(true);

    const timer = setTimeout(() => {
      setPageLoading(false);
    }, 800);

    return () => clearTimeout(timer);
  }, [location.pathname]);

  /* =========================
     LOGIN POPUP - ONLY ONCE
  ========================= */

  useEffect(() => {
    const path = location.pathname.toLowerCase();

    const isAuthPage =
      path === "/login" ||
      path === "/signup" ||
      path === "/verify-otp";

    // Login hai / Auth page hai / Admin hai
    // to popup nahi dikhana
    if (user || isAuthPage || isAdminRoute) {
      setShowPopup(false);

      if (popupTimerRef.current) {
        clearTimeout(popupTimerRef.current);
        popupTimerRef.current = null;
      }

      return;
    }

    // Popup pehle hi dikha chuka hai?
    const popupShown =
      localStorage.getItem("loginPopupShown");

    if (popupShown === "true") {
      return;
    }

    // Sirf first time 5 second baad popup
    popupTimerRef.current = setTimeout(() => {
      setShowPopup(true);

      // Popup ko permanently shown mark karo
      localStorage.setItem("loginPopupShown", "true");

      popupTimerRef.current = null;
    }, 5000);

    return () => {
      if (popupTimerRef.current) {
        clearTimeout(popupTimerRef.current);
        popupTimerRef.current = null;
      }
    };
  }, [user, location.pathname, isAdminRoute]);

  /* =========================
     CLOSE POPUP
  ========================= */

  const handlePopupClose = () => {
    localStorage.setItem("loginPopupShown", "true");

    setShowPopup(false);

    if (popupTimerRef.current) {
      clearTimeout(popupTimerRef.current);
      popupTimerRef.current = null;
    }
  };

  /* =========================
     CLEAR TIMER
  ========================= */

  useEffect(() => {
    return () => {
      if (popupTimerRef.current) {
        clearTimeout(popupTimerRef.current);
      }
    };
  }, []);

  /* =========================
     RETURN
  ========================= */

  return (
    <>
      <pop-notify></pop-notify>

      {/* Music notes cursor (admin pages par nahi) */}
      {!isAdminRoute && <CursorMusic />}

    
      {/* Normal page change loader */}
      {pageLoading && !showIntro && <LoadingIcon />}

      <ScrollToTop />

      {!isAdminRoute && <Header onProductsClick={handleProductsClick} />}

      {showPopup && !isAdminRoute && (
        <LoginPopup onClose={handlePopupClose} />
      )}

      <Routes>
        <Route
          path="/"
          element={<Home productRef={productsRef} />}
        />

        <Route
          path="/product/:Product_Name"
          element={<ProductDetails />}
        />

        <Route
          path="/productDetails/:Product_Name"
          element={<ProductDetails />}
        />

        <Route
          path="/ourProductPage"
          element={<OurProductCat />}
        />

        <Route path="/signup" element={<Signup />} />

        <Route path="/login" element={<Login />} />

        <Route
          path="/verify-otp"
          element={<VerifyOTP />}
        />

        <Route
          path="/aboutus"
          element={<AboutUs />}
        />

        <Route
          path="/cart"
          element={<CartPage />}
        />

        <Route
          path="/wishlist"
          element={<WishlistPage />}
        />

        <Route
          path="/category"
          element={<FilterProductByCategoryes />}
        />

        <Route
          path="/address"
          element={<AddressPage />}
        />

        <Route
          path="/profile"
          element={<Profile />}
        />

        <Route path="/orders" element={<AccountLayout />}>
          <Route index element={<MyOrders />} />

          <Route
            path="my-orders"
            element={<MyOrders />}
          />

          <Route
            path="customer-care"
            element={<CustomerCare />}
          />

          <Route
            path="refund"
            element={<Refund />}
          />

          <Route
            path="update-password"
            element={<UpdatePassword />}
          />

          <Route
            path="gift-cards"
            element={<GiftCards />}
          />
        </Route>

        <Route
          path="/search"
          element={<SearchPage />}
        />

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        <Route
          path="/reset-password"
          element={<ResetPassword />}
        />

        <Route
          path="/terms"
          element={<TermsConditions />}
        />

        <Route
          path="/privacy"
          element={<PrivacyPolicy />}
        />

        <Route
          path="/refund"
          element={<RefundPolicy />}
        />

        <Route
          path="/contactus"
          element={<Contact />}
        />

        <Route
          path="/faq"
          element={<Faq />}
        />

        <Route
          path="/blog-details"
          element={<BlogDetails />}
        />

        <Route
          path="/reset-password/:token"
          element={<ChangePasswordFromEmail />}
        />

        <Route
          path="/admin"
          element={<AdminLayout />}
        >
          <Route
            index
            element={<Dashboard />}
          />

          <Route
            path="dashboard"
            element={<Dashboard />}
          />

          <Route
            path="orders"
            element={<AdminOrders />}
          />

          <Route
            path="upload-file"
            element={<UploadFile />}
          />

          <Route
            path="user-queries"
            element={<UserQueries />}
          />

          <Route
            path="update-orders"
            element={<UpdateOrders />}
          />

          <Route
            path="refunded-order"
            element={<RefundedOrder />}
          />
        </Route>
      </Routes>

      {!isAdminRoute && <Footer />}

      <WhatsappChat />
    </>
  );
}

function App() {
  return (
    <SearchProvider>
      <Router>
        <AppContent />
      </Router>
    </SearchProvider>
  );
}

export default App;