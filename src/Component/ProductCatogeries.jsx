
import React from "react";
import { useNavigate } from "react-router-dom";
import { FaArrowRight } from "react-icons/fa";
import "./Style.css";
import "./ProductCatogeries.css";

const categories = [
  {
    id: "01",
    name: "Guitars",
    subtitle: "Find Your Sound",
    image:
      "https://pub-8fb728ccc32b4c72a6f05fff3cf3d811.r2.dev/brand%20logo/Guitars%20Under%20Warm%20Studio%20Lights.png",
    className: "category-featured category-guitars",
  },
  {
    id: "02",
    name: "Drums & Drum Accessories",
    subtitle: "Feel The Rhythm",
    image:
      "https://pub-8fb728ccc32b4c72a6f05fff3cf3d811.r2.dev/brand%20logo/Cinematic%20Drum%20Studio%20Rehearsal%20Room.png",
    className: "category-featured category-drums",
  },
  {
    id: "03",
    name: "Pro Audio & Studio",
    subtitle: "Create Without Limits",
    image:
      "https://pub-8fb728ccc32b4c72a6f05fff3cf3d811.r2.dev/brand%20logo/Cinematic%20Music%20Production%20Studio%20Setup.png",
  },
  {
    id: "04",
    name: "Piano & Keyboards",
    subtitle: "Every Note Matters",
    image:
      "https://pub-8fb728ccc32b4c72a6f05fff3cf3d811.r2.dev/brand%20logo/Tiered%20Keyboards%20in%20a%20Cozy%20Studio.png",
  },
  {
    id: "05",
    name: "Accessories",
    subtitle: "Complete Your Setup",
    image:
      "https://pub-8fb728ccc32b4c72a6f05fff3cf3d811.r2.dev/brand%20logo/Ernie%20Ball%20Guitar%20Gear%20Showcase.png",
  },
  {
    id: "06",
    name: "Effects & Pedals",
    subtitle: "Shape Your Sound",
    image:
      "https://pub-8fb728ccc32b4c72a6f05fff3cf3d811.r2.dev/brand%20logo/Cinematic%20Guitar%20Pedalboard%20Studio%20Setup.png",
  },
  {
    id: "07",
    name: "Ukuleles",
    subtitle: "Small Instrument, Big Sound",
    image:
      "https://pub-8fb728ccc32b4c72a6f05fff3cf3d811.r2.dev/brand%20logo/Five%20Boho%20Ukuleles%20in%20a%20Warm%20Studio.png",
  },
  {
    id: "08",
    name: "Amplifiers",
    subtitle: "Turn It Up",
    image:
      "https://pub-8fb728ccc32b4c72a6f05fff3cf3d811.r2.dev/brand%20logo/Warm%20Fender%20Amplifier%20Studio%20Display.png",
  },
  {
    id: "09",
    name: "Harmonica",
    subtitle: "Small Instrument, Big Sound",
    image:
      "https://pub-8fb728ccc32b4c72a6f05fff3cf3d811.r2.dev/brand%20logo/harmonica.png",
  },
];

const ProductCatogeries = () => {
  const navigate = useNavigate();

  const handleCategoryClick = (name) => {
    const categoryMap = {
      "Drums & Drum Accessories": "Drums & Drum Accessories",
      "Pro Audio & Studio": "Pro Audio & Studio",
      "Piano & Keyboards": "Piano & Keyboards",
    };

    const categoryType = categoryMap[name] || name;

    navigate(
      `/category?type=${encodeURIComponent(categoryType)}&page=1`
    );

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  return (
    <section className="pro-categories">
      <div className="container pro-categories-container">
        <div className="pro-categories-heading">
          <div className="pro-heading-left">
            <span className="pro-eyebrow">
              <span className="pro-eyebrow-line"></span>
              EXPLORE OUR COLLECTION
            </span>

            <h2>
              Find Your
              <br />
              <span>Perfect Sound.</span>
            </h2>
          </div>

          <div className="pro-heading-right">
            <p>
              From your first instrument to a professional studio setup,
              discover the gear that brings your music to life.
            </p>

            <span className="pro-category-count">
              09 COLLECTIONS <span>/</span> ONE DESTINATION
            </span>
          </div>
        </div>

        <div className="pro-category-grid">
          {categories.map((category) => (
            <button
              type="button"
              className={`pro-category-card ${category.className || ""}`}
              key={category.id}
              onClick={() => handleCategoryClick(category.name)}
              aria-label={`Explore ${category.name}`}
            >
              <img
                className="pro-category-image"
                src={category.image}
                alt={category.name}
                loading="lazy"
              />

              <span className="pro-category-overlay"></span>

              <span className="pro-card-top">
                <span className="pro-category-number">
                  {category.id}
                </span>

                <span className="pro-card-arrow">
                  <FaArrowRight />
                </span>
              </span>

              <span className="pro-card-content">
                <span className="pro-category-subtitle">
                  {category.subtitle}
                </span>

                <span className="pro-category-name">
                  {category.name}
                </span>
              </span>
            </button>
          ))}
        </div>

        <div className="pro-categories-footer">
          <span>MADE FOR THE LOVE OF MUSIC</span>
          <span className="pro-footer-line"></span>
          <span>DISCOVER. PLAY. CREATE.</span>
        </div>
      </div>
    </section>
  );
};

export default ProductCatogeries;
