
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import { FaEnvelope, FaFacebookF, FaInstagram, FaXTwitter } from "react-icons/fa6";
import { setUser } from "../Redux/Slices/AuthSlice";
import "./VerifyOTP.css";

function VerifyOTP() {
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const dispatch = useDispatch();

  const signupData = JSON.parse(
    sessionStorage.getItem("signupData") || "null"
  );

  const handleVerify = async (e) => {
    e.preventDefault();

    const rawData = sessionStorage.getItem("signupData");

    if (!rawData) {
      alert("Session expired. Please signup again");
      navigate("/signup");
      return;
    }

    const data = JSON.parse(rawData);

    if (!data.expiry || Date.now() > data.expiry) {
      sessionStorage.removeItem("signupData");
      alert("Session expired. Please signup again");
      navigate("/signup");
      return;
    }

    if (
      !data.firstName ||
      !data.lastName ||
      !data.email ||
      !data.contactNumber ||
      !data.password ||
      !data.confirmPassword
    ) {
      alert("Signup data missing");
      navigate("/signup");
      return;
    }

    if (!otp.trim() || otp.trim().length !== 6) {
      alert("Please enter a valid 6 digit OTP");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        "https://api.onstage.co.in/api/v1/sign-up",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            firstName: data.firstName,
            lastName: data.lastName,
            email: data.email,
            contactNumber: data.contactNumber,
            password: data.password,
            confirmPassword: data.confirmPassword,
            role: data.role || "user",
            otp: otp.trim(),
          }),
        }
      );

      const resData = await response.json();

      console.log("Signup Verify Response:", resData);

      if (!response.ok || !resData.success) {
        alert(resData.message || "Invalid OTP");
        return;
      }

      dispatch(
        setUser({
          user: resData.data,
          token: resData.token,
        })
      );

      if (resData.token) {
        localStorage.setItem("token", resData.token);
      }

      if (resData.data) {
        localStorage.setItem("user", JSON.stringify(resData.data));
      }

      sessionStorage.removeItem("signupData");

      alert("Account created & logged in successfully");

      navigate("/", { replace: true });

    } catch (err) {
      console.error("OTP VERIFY ERROR:", err);
      alert("Network error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="onstage-auth-page onstage-verify-page">

      <div className="onstage-auth-empty" aria-hidden="true" />

      <section className="onstage-auth-panel">

        <div className="onstage-auth-card onstage-verify-card">

          <Link to="/" className="onstage-logo-link">
            <img
              src="https://res.cloudinary.com/dfilhi9ku/image/upload/v1758112097/Onstage-Logo-2019-2_2_pvggfn.png"
              alt="OnStage"
              className="onstage-form-logo"
            />
          </Link>

          <div className="onstage-verify-icon">
            <FaEnvelope />
          </div>

          <h2 className="onstage-form-intro">
            Verify Your Email Address
          </h2>

          <p className="onstage-verify-description">
            We've sent a verification code to your registered email address.
            Please enter the 6-digit OTP below to complete your registration.
          </p>

          {signupData?.email && (
            <p className="onstage-verify-email">
              {signupData.email}
            </p>
          )}

          <form
            className="onstage-login-form onstage-verify-form"
            onSubmit={handleVerify}
          >

            <input
              className="onstage-auth-input onstage-otp-input"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="Enter 6 Digit OTP"
              value={otp}
              onChange={(e) => {
                setOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
              }}
              required
            />

            <button
              type="submit"
              className="onstage-signin-button"
              disabled={loading || otp.length !== 6}
            >
              {loading ? "Verifying..." : "Verify OTP"}
            </button>

          </form>

          <button
            type="button"
            className="onstage-help-link"
            onClick={() => navigate("/signup")}
          >
            Back to Signup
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
            <a href="https://www.facebook.com/" target="_blank" rel="noreferrer">
              <FaFacebookF />
            </a>

            <a href="https://www.instagram.com/" target="_blank" rel="noreferrer">
              <FaInstagram />
            </a>

            <a href="https://x.com/" target="_blank" rel="noreferrer">
              <FaXTwitter />
            </a>

            <span>M</span>
          </div>

        </div>

      </section>
    </main>
  );
}

export default VerifyOTP;
