import { FaEye, FaEyeSlash, FaFacebookF, FaInstagram, FaXTwitter } from "react-icons/fa6";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { setUser } from "../Redux/Slices/AuthSlice";
import "./Login.css";

export default function Login() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const notify = (message, type = "error") => {
    window.showNotification
      ? window.showNotification(message, type)
      : alert(message);
  };

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!email.trim() || !password.trim()) {
      notify("Please fill all fields", "error");
      return;
    }

    try {
      setLoading(true);
      const response = await fetch("https://api.onstage.co.in/api/v1/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = await response.json();
      console.log("FULL LOGIN RESPONSE:", data);

      if (!response.ok || !(data.success || data.sucess)) {
        notify(data.message || "Email or password is wrong", "error");
        return;
      }

      const loggedInUser = data.user || data.checkUserPresent;
      if (!loggedInUser) {
        notify("User data missing", "error");
        return;
      }

      const token =
        data.token ||
        data.accessToken ||
        data.access_token ||
        data.jwt ||
        loggedInUser.token ||
        null;

      dispatch(setUser({ user: loggedInUser, token }));
      if (token) localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(loggedInUser));

      notify("Login successful", "success");
      const role = loggedInUser?.role?.toLowerCase();
      navigate(role === "admin" ? "/admin/dashboard" : "/", { replace: true });
    } catch (error) {
      console.error("LOGIN ERROR:", error);
      notify("Network error", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="onstage-auth-page">
      {/* Left side intentionally kept empty so the background image remains visible */}
      <div className="onstage-auth-empty" aria-hidden="true" />

      <section className="onstage-auth-panel">
        <div className="onstage-auth-card">
          <Link to="/" className="onstage-logo-link" aria-label="Go to OnStage home">
            <img
              src="https://res.cloudinary.com/dfilhi9ku/image/upload/v1758112097/Onstage-Logo-2019-2_2_pvggfn.png"
              alt="OnStage"
              className="onstage-form-logo"
            />
          </Link>

          <h2 className="onstage-form-intro">
            Sign into your account to continue.
          </h2>

          <div className="onstage-auth-tabs">
            <button type="button" className="active" aria-current="page">
              LOGIN
            </button>
            <button type="button" onClick={() => navigate("/signup")}>
              REGISTER
            </button>
          </div>

          <form className="onstage-login-form" onSubmit={handleLogin}>
            <input
              className="onstage-auth-input"
              type="email"
              placeholder="Enter Your email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <div className="onstage-password-wrap">
              <input
                className="onstage-auth-input"
                type={showPassword ? "text" : "password"}
                placeholder="Enter Your password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="onstage-eye-button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>

            <button
              type="submit"
              className="onstage-signin-button"
              disabled={loading}
            >
              {loading ? "Logging in..." : "Sign In"}
            </button>
          </form>

          <button
            type="button"
            className="onstage-help-link"
            onClick={() => navigate("/forgot-password")}
          >
            Need help signing in?
          </button>

          <div className="onstage-country-flag" aria-label="India">
            🇮🇳
          </div>

          <p className="onstage-terms-copy">
            By continuing, you agree to the{" "}
            <a href="/terms-and-conditions">OnStage Terms of Use</a>.
          </p>

          <div className="onstage-social-links" aria-label="Social media">
            <a href="https://www.facebook.com/onstagenoida/" target="_blank" rel="noreferrer" aria-label="Facebook">
              <FaFacebookF />
            </a>
            <a href="https://www.instagram.com/onstageindiaofficial/" target="_blank" rel="noreferrer" aria-label="Instagram">
              <FaInstagram />
            </a>
            <a href="https://x.com/" target="_blank" rel="noreferrer" aria-label="X">
              <FaXTwitter />
            </a>
            <span aria-label="OnStage">M</span>
          </div>
        </div>
      </section>
    </main>
  );
}
