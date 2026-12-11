
import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  FaEnvelope,
  FaPhoneAlt,
  FaMapMarkerAlt,
  FaClock,
  FaMusic,
} from "react-icons/fa";
import "./Contact.css";
const Contact = () => {
  const [contactLoading, setContactLoading] = useState(false);

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });

  const notify = (message, type = "success") => {
    if (window.showNotification) {
      window.showNotification(message, type);
    } else {
      alert(message);
    }
  };

  const getToken = () => localStorage.getItem("token");

  const authHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${getToken()}`,
  });

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: name === "phone" ? value.replace(/\D/g, "").slice(0, 10) : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !formData.firstName.trim() ||
      !formData.lastName.trim() ||
      !formData.email.trim() ||
      !formData.phone.trim() ||
      !formData.subject.trim() ||
      !formData.message.trim()
    ) {
      notify("Please fill all fields", "error");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(formData.phone)) {
      notify("Please enter a valid 10-digit mobile number", "error");
      return;
    }

    try {
      setContactLoading(true);

      const res = await fetch(
        "https://api.onstage.co.in/api/v1/contactus",
        {
          method: "POST",
          credentials: "include",
          headers: authHeaders(),
          body: JSON.stringify({
            firstName: formData.firstName.trim(),
            lastName: formData.lastName.trim(),
            email: formData.email.trim(),
            phone: formData.phone,
            subject: formData.subject.trim(),
            message: formData.message.trim(),
          }),
        }
      );

      const data = await res.json();

      if (res.ok && data.success) {
        notify(
          data.message ||
            "Thank you for contacting us. Our team will connect with you soon.",
          "success"
        );

        setFormData({
          firstName: "",
          lastName: "",
          email: "",
          phone: "",
          subject: "",
          message: "",
        });
      } else {
        notify(data.message || "Message send failed", "error");
      }
    } catch (error) {
      console.error("Contact Us Error:", error);
      notify("Something went wrong. Please try again.", "error");
    } finally {
      setContactLoading(false);
    }
  };

  return (
    <div className="contact-page">

      {/* Compact Hero & Breadcrumb */}

      <section
        className="policy-hero contact-hero"
        style={{
          backgroundImage:
            "url('https://pub-8fb728ccc32b4c72a6f05fff3cf3d811.r2.dev/3.jpg.jpeg')",
        }}
      >
        <div className="policy-overlay">
          <div className="policy-hero-content contact-hero-content">
            <span className="contact-hero-tag">
              <FaMusic /> WE'RE HERE TO HELP
            </span>

            <h1>Contact Us</h1>

            <div className="breadcrumb contact-breadcrumb">
              <Link to="/" className="breadcrumb-link">
                Home
              </Link>

              <span className="divider">/</span>

              <span className="active">Contact Us</span>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Form Section */}

      <section className="contact-section">
        <div className="contact-container">

          {/* Left Image */}

          <div className="contact-left">
            <img
              src="https://pub-8fb728ccc32b4c72a6f05fff3cf3d811.r2.dev/3rd%20brand/SONOR%20Drum%20Kit%20Instrument%20Showcase.png"
              alt="OnStage Customer Support"
            />

            <div className="contact-image-caption">
              <FaMusic />
              <span>Where Music Begins...!</span>
            </div>
          </div>

          {/* Right Form */}

          <div className="contact-right">

            <div className="contact-heading">
              <span className="contact-small-label">
                GET IN TOUCH
              </span>

              <h2>Customer Care</h2>

              <div className="orange-line"></div>

              <p>
                Have questions about our musical instruments or
                dealership? Send us a message and our team will
                get back to you.
              </p>
            </div>

            <form onSubmit={handleSubmit}>

              {/* Name Row */}

              <div className="contact-form-row">
                <input
                  type="text"
                  name="firstName"
                  placeholder="First Name"
                  value={formData.firstName}
                  onChange={handleChange}
                  autoComplete="given-name"
                  required
                />

                <input
                  type="text"
                  name="lastName"
                  placeholder="Last Name"
                  value={formData.lastName}
                  onChange={handleChange}
                  autoComplete="family-name"
                  required
                />
              </div>

              {/* Email & Mobile */}

              <div className="contact-form-row">
                <input
                  type="email"
                  name="email"
                  placeholder="Email Address"
                  value={formData.email}
                  onChange={handleChange}
                  autoComplete="email"
                  required
                />

                <input
                  type="tel"
                  name="phone"
                  placeholder="Mobile Number"
                  value={formData.phone}
                  onChange={handleChange}
                  autoComplete="tel-national"
                  inputMode="numeric"
                  maxLength={10}
                  pattern="[6-9][0-9]{9}"
                  title="Enter a valid 10-digit Indian mobile number"
                  required
                />
              </div>

              {/* Subject */}

              <input
                type="text"
                name="subject"
                placeholder="Subject"
                value={formData.subject}
                onChange={handleChange}
                required
              />

              {/* Message */}

              <textarea
                rows="3"
                name="message"
                placeholder="Write your message..."
                value={formData.message}
                onChange={handleChange}
                required
              />

              {/* Submit */}

              <button
                type="submit"
                disabled={contactLoading}
                className="contact-submit-btn"
              >
                {contactLoading ? (
                  "Submitting..."
                ) : (
                  <>
                    Send Message <span>→</span>
                  </>
                )}
              </button>

            </form>
          </div>
        </div>
      </section>

      {/* Map */}

      <section className="contact-map">
        <div className="contact-container">
          <iframe
            title="OnStage Location Map"
            src="https://www.google.com/maps?q=HA-101,+Hazipur,+Sector+104,+Noida,+Uttar+Pradesh+201304&output=embed"
            loading="lazy"
            allowFullScreen
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>

    </div>
  );
};

export default Contact;
