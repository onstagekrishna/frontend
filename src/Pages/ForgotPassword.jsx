
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaEnvelope,
  FaFacebookF,
  FaInstagram,
  FaXTwitter,
} from "react-icons/fa6";

import "./ForgotPassword.css";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!email.trim()) return;

    setLoading(true);
    setMsg("");

    // Existing frontend success message
    setTimeout(() => {
      setMsg("Reset link has been sent to your email.");
      setLoading(false);
    }, 500);
  };

  return (
    <main className="onstage-auth-page onstage-forgot-page">

      <div className="onstage-auth-empty" aria-hidden="true" />

      <section className="onstage-auth-panel">

        <div className="onstage-auth-card onstage-forgot-card">

          <Link to="/" className="onstage-logo-link">
            <img
              src="https://res.cloudinary.com/dfilhi9ku/image/upload/v1758112097/Onstage-Logo-2019-2_2_pvggfn.png"
              alt="OnStage"
              className="onstage-form-logo"
            />
          </Link>

          <div className="onstage-forgot-icon">
            <FaEnvelope />
          </div>

          <h2 className="onstage-form-intro">
            Forgot Your Password?
          </h2>

          <p className="onstage-forgot-description">
            Don't worry! It happens. Enter your registered email address
            and we'll help you reset your password.
          </p>

          <form
            className="onstage-login-form"
            onSubmit={handleSubmit}
          >

            <label className="onstage-forgot-label">
              Email Address
            </label>

            <input
              className="onstage-auth-input"
              type="email"
              placeholder="Enter Your registered email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setMsg("");
              }}
              required
            />

            <button
              type="submit"
              className="onstage-signin-button"
              disabled={loading}
            >
              {loading ? "Sending..." : "Send Reset Link"}
            </button>

          </form>

          {msg && (
            <div className="onstage-forgot-success">
              {msg}
            </div>
          )}

          <button
            type="button"
            className="onstage-help-link"
            onClick={() => navigate("/login")}
          >
            ← Back to Login
          </button>

          <div className="onstage-country-flag">
            🇮🇳
          </div>

          <p className="onstage-terms-copy">
            By continuing, you agree to the{" "}
            <a href="/terms-and-conditions">
              OnStage Terms of Use
            </a>.
          </p>

          <div className="onstage-social-links">
            <a
              href="https://www.facebook.com/onstagenoida/"
              target="_blank"
              rel="noreferrer"
              aria-label="Facebook"
            >
              <FaFacebookF />
            </a>

            <a
              href="https://www.instagram.com/onstageindiaofficial/"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
            >
              <FaInstagram />
            </a>

            <a
              href="https://x.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="X"
            >
              <FaXTwitter />
            </a>

            <span>M</span>
          </div>

        </div>

      </section>
    </main>
  );
}
