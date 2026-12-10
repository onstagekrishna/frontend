
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  FaEye,
  FaEyeSlash,
  FaFacebookF,
  FaInstagram,
  FaXTwitter,
} from "react-icons/fa6";
import "./Signup.css";

export default function Signup() {
  const navigate = useNavigate();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const notify = (message, type = "error") => {
    window.showNotification
      ? window.showNotification(message, type)
      : alert(message);
  };

  const handleSignup = async (e) => {
    e.preventDefault();

    if (
      !firstName.trim() ||
      !lastName.trim() ||
      !email.trim() ||
      !contactNumber.trim() ||
      !password.trim() ||
      !confirmPassword.trim()
    ) {
      notify("Please fill all fields", "error");
      return;
    }

    if (contactNumber.length !== 10) {
      notify("Please enter a valid 10 digit mobile number", "error");
      return;
    }

    if (password !== confirmPassword) {
      notify("Passwords do not match", "error");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        "https://api.onstage.co.in/api/v1/send-otp",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: email.trim(),
          }),
        }
      );

      const data = await response.json();
      console.log("OTP Response:", data);

      if (!response.ok || !data.success) {
        notify(data.message || "Failed to send OTP", "error");
        return;
      }

      sessionStorage.setItem(
        "signupData",
        JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          contactNumber: contactNumber.trim(),
          password,
          confirmPassword,
          role: "user",
          expiry: Date.now() + 10 * 60 * 1000,
        })
      );

      notify("OTP sent successfully", "success");
      navigate("/verify-otp");
    } catch (error) {
      console.error("SIGNUP ERROR:", error);
      notify("Network error", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="onstage-auth-page onstage-signup-page">

      <div className="onstage-auth-empty" aria-hidden="true" />

      <section className="onstage-auth-panel">
        <div className="onstage-auth-card onstage-signup-card">

          <Link to="/" className="onstage-logo-link" aria-label="OnStage Home">
            <img
              src="https://res.cloudinary.com/dfilhi9ku/image/upload/v1758112097/Onstage-Logo-2019-2_2_pvggfn.png"
              alt="OnStage"
              className="onstage-form-logo"
            />
          </Link>

          <h2 className="onstage-form-intro">
            Create your OnStage account.
          </h2>

          <div className="onstage-auth-tabs">
            <button type="button" onClick={() => navigate("/login")}>
              LOGIN
            </button>

            <button type="button" className="active" aria-current="page">
              REGISTER
            </button>
          </div>

          <form className="onstage-login-form" onSubmit={handleSignup}>

            <div className="onstage-signup-name-row">
              <input
                className="onstage-auth-input"
                type="text"
                placeholder="First Name"
                autoComplete="given-name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
              />

              <input
                className="onstage-auth-input"
                type="text"
                placeholder="Last Name"
                autoComplete="family-name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
              />
            </div>

            <input
              className="onstage-auth-input"
              type="email"
              placeholder="Enter Your email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <input
              className="onstage-auth-input"
              type="tel"
              placeholder="Mobile Number"
              autoComplete="tel-national"
              value={contactNumber}
              maxLength={10}
              inputMode="numeric"
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, "");
                setContactNumber(value.slice(0, 10));
              }}
              required
            />

            <div className="onstage-password-wrap">
              <input
                className="onstage-auth-input"
                type={showPassword ? "text" : "password"}
                placeholder="Create Password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <button
                type="button"
                className="onstage-eye-button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>

            <div className="onstage-password-wrap">
              <input
                className="onstage-auth-input"
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Confirm Password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />

              <button
                type="button"
                className="onstage-eye-button"
                onClick={() => setShowConfirmPassword((v) => !v)}
                aria-label={
                  showConfirmPassword ? "Hide password" : "Show password"
                }
              >
                {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>

            <button
              type="submit"
              className="onstage-signin-button"
              disabled={loading}
            >
              {loading ? "Sending OTP..." : "Get OTP"}
            </button>

          </form>

          <p className="onstage-signup-login-copy">
            Already have an account?{" "}
            <button type="button" onClick={() => navigate("/login")}>
              Login here
            </button>
          </p>

          <div className="onstage-country-flag" aria-label="India">
            🇮🇳
          </div>

          <p className="onstage-terms-copy">
            By continuing, you agree to the{" "}
            <a href="/terms-and-conditions">OnStage Terms of Use</a>.
          </p>

          <div className="onstage-social-links" aria-label="Social media">
            <a href="https://www.facebook.com/" target="_blank" rel="noreferrer">
              <FaFacebookF />
            </a>

            <a href="https://www.instagram.com/" target="_blank" rel="noreferrer">
              <FaInstagram />
            </a>

            <a href="https://x.com/" target="_blank" rel="noreferrer">
              <FaXTwitter />
            </a>

            <span aria-label="OnStage">M</span>
          </div>

        </div>
      </section>
    </main>
  );
}
