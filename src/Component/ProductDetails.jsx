import { useLocation, useParams, Link } from "react-router-dom";
import { FaCartPlus, FaStar, FaShareAlt } from "react-icons/fa";
import { IoIosHeart, IoIosHeartEmpty } from "react-icons/io";
import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";
import Toast from "./Toast";
import { addToCart } from "../Redux/Slices/CartSlice";
import { addToWishlist, removeFromWishlist, } from "../Redux/Slices/WishlistSlice";
import LoadingIcon from "./LoadingIcon";
import RecentlyViewed from "./RecentlyViewed";
import "./ProductDetails.css";



export default function ProductDetails() {

  const { Product_Name } = useParams();

  const dispatch = useDispatch();

  const location = useLocation();



  const { user } = useSelector((state) => state.auth);

  const wishlistItems = useSelector(

    (state) => state.Wishlist?.items || []

  );



  const [productDetails, setProductDetails] = useState(location.state || null);

  const [loading, setLoading] = useState(!location.state);

  const [quantity, setQuantity] = useState(1);

  const [mainImage, setMainImage] = useState(location.state?.image_01 || "");



  const [recommendations, setRecommendations] = useState([]);

  const [allProducts, setAllProducts] = useState([]);

  const [loadingRecommendations, setLoadingRecommendations] = useState(false);



  const [showToast, setShowToast] = useState(false);

  const [toastMsg, setToastMsg] = useState("");
  const [showPriceModal, setShowPriceModal] = useState(false);
  const [enquiryProduct, setEnquiryProduct] = useState(null);
  const [priceForm, setPriceForm] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    email: "",
    message: "",
  });
  const [priceSubmitting, setPriceSubmitting] = useState(false);



  const [showFullDescription, setShowFullDescription] = useState(false);

  // Open the enquiry modal for the current product or selected recommended product.
  function openPriceRequest(item = null) {
    const selectedProduct = item || productDetails;

    setEnquiryProduct(selectedProduct);
    setPriceForm({
      firstName: "",
      lastName: "",
      phone: "",
      email: "",
      message: `Please share the latest price and availability for ${selectedProduct?.Product_Name || "this product"
        }${selectedProduct?.Model_number
          ? ` (Model: ${selectedProduct.Model_number})`
          : ""
        }.`,
    });

    setShowPriceModal(true);
  }

  function handlePriceFormChange(event) {
    const { name, value } = event.target;
    setPriceForm((current) => ({ ...current, [name]: value }));
  }

  async function submitPriceRequest(event) {
    event.preventDefault();

    if (priceSubmitting) return;

    if (!priceForm.firstName.trim() || !priceForm.lastName.trim()) {
      setToastMsg("Please enter your first and last name.");
      setShowToast(true);
      return;
    }

    if (!priceForm.phone.trim() && !priceForm.email.trim()) {
      setToastMsg("Please provide either your mobile number or email address.");
      setShowToast(true);
      return;
    }

    if (
      priceForm.email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(priceForm.email.trim())
    ) {
      setToastMsg("Please enter a valid email address.");
      setShowToast(true);
      return;
    }

    try {
      setPriceSubmitting(true);

      const token = localStorage.getItem("token");
      const productName = enquiryProduct?.Product_Name || "Product";
      const modelNumber = enquiryProduct?.Model_number || "Not provided";

      const response = await fetch(
        "https://api.onstage.co.in/api/v1/contactus",
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            firstName: priceForm.firstName.trim(),
            lastName: priceForm.lastName.trim(),
            email: priceForm.email.trim(),
            subject: `Latest Price Enquiry - ${productName}`,
            message: [
              "PRODUCT ENQUIRY",
              `Product Name: ${productName}`,
              `Model Number: ${modelNumber}`,
              `Product URL: ${window.location.href}`,
              "",
              "CUSTOMER DETAILS",
              `Name: ${priceForm.firstName.trim()} ${priceForm.lastName.trim()}`,
              `Mobile: ${priceForm.phone.trim() || "Not provided"}`,
              `Email: ${priceForm.email.trim() || "Not provided"}`,
              "",
              "CUSTOMER MESSAGE",
              priceForm.message.trim() ||
              "Please share the latest price and availability.",
            ].join("\n"),
          }),
        }
      );

      const responseText = await response.text();
      let data = {};

      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch {
        data = { message: responseText };
      }

      if (!response.ok || data.success === false) {
        throw new Error(
          data.message || data.error || "Enquiry submission failed."
        );
      }

      // Close the modal and clear its data before showing the global success toast.
      setShowPriceModal(false);
      setEnquiryProduct(null);
      setPriceForm({
        firstName: "",
        lastName: "",
        phone: "",
        email: "",
        message: "",
      });

      if (typeof window.showNotification === "function") {
        window.showNotification(
          "Your enquiry has been submitted successfully!",
          "success"
        );
      } else {
        // Fallback if the app-wide notification helper is unavailable.
        setToastMsg("Your enquiry has been submitted successfully!");
        setShowToast(true);
      }
    } catch (error) {
      console.error("Product price enquiry error:", error);
      setToastMsg(
        error.message || "Unable to submit enquiry. Please try again."
      );
      setShowToast(true);
    } finally {
      setPriceSubmitting(false);
    }
  }

  const formatPrice = (value) => {

    return Math.round(Number(value || 0)).toLocaleString("en-IN");

  };

  const handleProductShare = async () => {
    const productName = productDetails?.Product_Name || "Onstage Product";
    const shareUrl = window.location.href;
    const shareData = {
      title: productName,
      text: `Check out ${productName} on Onstage!`,
      url: shareUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setToastMsg("Product link copied successfully!");
        setShowToast(true);
      } else {
        window.prompt("Copy product link:", shareUrl);
      }
    } catch (error) {
      if (error?.name !== "AbortError") {
        console.error("Product sharing failed:", error);
        setToastMsg("Unable to share product. Please try again.");
        setShowToast(true);
      }
    }
  };



  const getProductId = (item) => item?.product_id || item?._id || item?.id;

  const slugify = (text) => {

    return text

      ?.toString()

      .toLowerCase()

      .trim()

      .replace(/&/g, "and")

      .replace(/[^a-z0-9\s-]/g, "")

      .replace(/\s+/g, "-")

      .replace(/-+/g, "-");

  }



  const validImage = (img) => {

    return (

      img &&

      img.toLowerCase() !== "none" &&

      (img.startsWith("http://") || img.startsWith("https://"))

    );

  };



  const isValidProduct = (item) => {

    const price = Number(item?.MRP || 0);

    const stock = item?.Product_Quantity;



    if (price <= 0) return false;



    if (stock === undefined || stock === null || stock === "") {

      return true;

    }



    return Number(stock) > 0;

  };

  const totalPrice = productDetails?.MRP || 0;



  const stock = Number(productDetails?.Product_Quantity || 0);

  const isOutOfStock = stock === 0;

  const isZeroPrice = Number(totalPrice) <= 0;

  const disableAddToCart = isOutOfStock || isZeroPrice;



  useEffect(() => {

    async function fetchProduct() {

      try {

        setLoading(true);

        setQuantity(1);



        const res = await axios.get(

          "https://api.onstage.co.in/api/v1/categoryProduct?page=1&limit=5000"

        );



        if (res.data?.products) {

          const allProducts = res.data.products;

          setAllProducts(allProducts);





          console.log(

            "All Product IDs:",

            allProducts.map((item) => item.product_id)

          );



          let currentProduct = null;



          if (Product_Name) {

            const decodedParam = decodeURIComponent(Product_Name);

            const targetSlug = slugify(decodedParam);



            currentProduct = allProducts.find((item) => {

              const itemSlug = slugify(item.Product_Name);

              const itemId = String(item.product_id || item._id || item.id || "");

              const itemName = item.Product_Name?.toLowerCase().trim();



              return (

                (itemSlug && itemSlug === targetSlug) ||

                (itemName && itemName === decodedParam.toLowerCase().trim()) ||

                (itemId && itemId === String(Product_Name))

              );

            });

          }



          if (!currentProduct && location.state) {

            currentProduct = location.state;

          }



          if (currentProduct) {

            setProductDetails(currentProduct);

            setMainImage(currentProduct.image_01 || "");

          }

        }

      } catch (error) {

        console.error("API Error:", error);

      } finally {

        setLoading(false);

      }

    }



    fetchProduct();

  }, [Product_Name, location.state]);



  useEffect(() => {

    if (!productDetails || allProducts.length === 0) return;



    setLoadingRecommendations(true);



    const currentId = String(getProductId(productDetails));



    const currentPrice = Number(productDetails.MRP || 0);



    // Dynamic Price Range

    let percent = 0.10;



    if (currentPrice <= 10000) {

      percent = 0.20;

    } else if (currentPrice <= 50000) {

      percent = 0.15;

    }



    const minPrice = currentPrice * (1 - percent);

    const maxPrice = currentPrice * (1 + percent);



    let related = [];



    const addProducts = (products) => {

      products.forEach((item) => {

        if (

          String(getProductId(item)) !== currentId &&

          !related.some(

            (r) => String(getProductId(r)) === String(getProductId(item))

          )

        ) {

          related.push(item);

        }

      });

    };



    // 1️⃣ Same Brand + Same Category + Similar Price

    addProducts(

      allProducts.filter(

        (item) =>

          item.Brand_Name === productDetails.Brand_Name &&

          item.Product_Category === productDetails.Product_Category &&

          Number(item.MRP || 0) >= minPrice &&

          Number(item.MRP || 0) <= maxPrice

      )

    );



    // 2️⃣ Same Brand + Same Category

    if (related.length < 10) {

      addProducts(

        allProducts.filter(

          (item) =>

            item.Brand_Name === productDetails.Brand_Name &&

            item.Product_Category === productDetails.Product_Category

        )

      );

    }



    // 3️⃣ Same Category + Similar Price

    if (related.length < 10) {

      addProducts(

        allProducts.filter(

          (item) =>

            item.Product_Category === productDetails.Product_Category &&

            Number(item.MRP || 0) >= minPrice &&

            Number(item.MRP || 0) <= maxPrice

        )

      );

    }



    // 4️⃣ Same Subcategory + Similar Price

    if (related.length < 10) {

      addProducts(

        allProducts.filter(

          (item) =>

            item.Product_Subcategory === productDetails.Product_Subcategory &&

            Number(item.MRP || 0) >= minPrice &&

            Number(item.MRP || 0) <= maxPrice

        )

      );

    }



    // 5️⃣ Same Category

    if (related.length < 10) {

      addProducts(

        allProducts.filter(

          (item) =>

            item.Product_Category === productDetails.Product_Category

        )

      );

    }



    setRecommendations(related.slice(0, 10));



    setLoadingRecommendations(false);



  }, [productDetails, allProducts]);



  useEffect(() => {

    const pendingItem = localStorage.getItem("pendingCartItem");



    if (pendingItem && user) {

      const parsedItem = JSON.parse(pendingItem);



      if (Number(parsedItem?.MRP || 0) > 0) {

        dispatch(addToCart(parsedItem));

        setToastMsg("Item added after login ✅");

        setShowToast(true);

      }



      localStorage.removeItem("pendingCartItem");

    }

  }, [user, dispatch]);



  function addtocart() {

    if (isZeroPrice) {

      setToastMsg("This item is not available for purchase ❌");

      setShowToast(true);

      return;

    }



    if (isOutOfStock) {

      setToastMsg(

        "This product is currently out of stock. You can save it to your Wishlist ❤️"

      );

      setShowToast(true);

      return;

    }



    if (!user) {

      localStorage.setItem(

        "pendingCartItem",

        JSON.stringify({

          ...productDetails,

          quantity: Number(quantity),

        })

      );



      window.openLoginPopup?.();

      return;

    }



    dispatch(

      addToCart({

        ...productDetails,

        quantity: Number(quantity),

      })

    );



    window.showNotification(

      "Added to Cart",

      "success"

    );

  }



  function handleRecommendedAddToCart(e, item) {

    e.preventDefault();

    e.stopPropagation();



    if (Number(item?.MRP || 0) <= 0) {

      setToastMsg("This item is not available for purchase ❌");

      setShowToast(true);

      return;

    }



    if (!isValidProduct(item)) {

      setToastMsg(

        "This product is currently out of stock. Save it to your Wishlist ❤️"

      );

      setShowToast(true);

      return;

    }



    if (!user) {

      localStorage.setItem(

        "pendingCartItem",

        JSON.stringify({

          ...item,

          quantity: 1,

        })

      );



      window.openLoginPopup?.();

      return;

    }



    dispatch(

      addToCart({

        ...item,

        quantity: 1,

      })

    );



    window.showNotification(

      "Added to Cart",

      "success"

    );

  }



  function addtowishlist() {

    if (!user) {

      window.openLoginPopup?.();

      return;

    }



    dispatch(addToWishlist(productDetails));



    window.showNotification(

      "Added to Wishlist",

      "success"

    );

  }







  if (loading) {

    return <LoadingIcon />;

  }



  if (!productDetails) {

    return <h2 style={{ textAlign: "center" }}>No Product Found</h2>;

  }



  const images = [

    productDetails.image_01,

    productDetails.image_02,

    productDetails.image_03,

    productDetails.image_04,

    productDetails.image_05,

  ].filter(validImage);

  const categoryName = String(productDetails.Product_Category || "")
    .toLowerCase()
    .includes("guitar")
    ? "Guitars"
    : productDetails.Product_Category;

  const subcategoryName =
    productDetails.Product_Subcategory || productDetails.Product_Category;


  return (

    <>

      <nav className="pro-breadcrumb product-shared-container" aria-label="Breadcrumb">
        <Link to="/">Home</Link>

        {categoryName && (
          <>
            <span className="breadcrumb-separator">/</span>
            <Link to={`/category?type=${encodeURIComponent(categoryName)}&page=1`}>
              {categoryName}
            </Link>
          </>
        )}

        {subcategoryName && (
          <>
            <span className="breadcrumb-separator">/</span>
            <Link
              to={`/category?type=${encodeURIComponent(subcategoryName)}&subCategory=${encodeURIComponent(subcategoryName)}&page=1`}
            >
              {subcategoryName}
            </Link>
          </>
        )}

        <span className="breadcrumb-separator">/</span>
        <span className="active-breadcrumb" aria-current="page">
          {productDetails.Model_number || productDetails.Product_Name}
        </span>
      </nav>

      <div className="pro-container product-shared-container">

        <div className="pro-left">

          <div className="pro-thumbnails">

            {images.map((img, index) => (

              <img

                key={index}

                src={img}

                alt="thumb"

                className={mainImage === img ? "active-thumb" : ""}

                onClick={() => setMainImage(img)}

              />

            ))}

          </div>



          <div className="pro-main-image">

            <img

              src={mainImage || productDetails.image_01 || "/no-image.png"}

              alt="main"

            />

          </div>

        </div>



        <div className="pro-right">

          <div className="pro-brand-row">
            <h4 className="pro-brand">{productDetails.Brand_Name}</h4>
            <button
              type="button"
              className="pro-share-btn"
              onClick={handleProductShare}
              aria-label={`Share ${productDetails?.Product_Name || "product"}`}
              title="Share product"
            >
              <FaShareAlt aria-hidden="true" />
            </button>
          </div>



          {productDetails.Model_number && (

            <p className="pro-model">Model: {productDetails.Model_number}</p>

          )}



          <p className="pro-type">{productDetails.Product_Subcategory}</p>



          <h2 className="pro-title">{productDetails.Product_Name}</h2>



          <div className="pro-price-box">
            {isZeroPrice ? (
              <p className="price-on-request-text">
                For the latest price and availability, please contact our sales team.
              </p>
            ) : (
              <span className="pro-price">
                ₹{formatPrice(productDetails?.MRP)}
              </span>
            )}



            {Number(productDetails.totalReviews || 0) > 0 && (

              <span className="ecom-rating">

                <FaStar className="rating-star" />

                {Number(productDetails.averageRating || 0).toFixed(1)} (

                {productDetails.totalReviews})

              </span>

            )}

          </div>



          <div className="pro-quantity">

            <p>Quantity</p>



            <div className="qty-box">

              <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity(quantity > 1 ? quantity - 1 : 1)}>

                -

              </button>



              <span>{quantity}</span>



              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => {

                  if (stock > 0 && quantity >= stock) return;

                  setQuantity(quantity + 1);

                }}

                disabled={stock > 0 && quantity >= stock}

              >

                +

              </button>

            </div>



            {isOutOfStock && <p style={{ color: "red" }}>Out of Stock</p>}

          </div>



          <div className="pro-buttons">
            {isZeroPrice ? (
              <button type="button" className="btn-cart get-latest-price-btn" onClick={() => openPriceRequest()}>
                Get Latest Price
              </button>
            ) : (
              <button type="button" className="btn-cart" onClick={addtocart} disabled={disableAddToCart}>
                {isOutOfStock ? "Out of Stock" : (<> <FaCartPlus /> Add to Cart </>)}
              </button>
            )}



            <button type="button" className="btn-buy" onClick={addtowishlist}>

              {wishlistItems.some(

                (w) =>

                  String(w.product_id || w._id || w.id) ===

                  String(getProductId(productDetails))

              ) ? (

                <IoIosHeart />

              ) : (

                <IoIosHeartEmpty />

              )}

              Wishlist

            </button>

          </div>



          <div className="pro-description">

            <h3>Description</h3>



            <p className={showFullDescription ? "description expanded" : "description"}>

              {productDetails.Product_Discripction}

            </p>



            {productDetails.Product_Discripction?.length > 180 && (

              <button
                type="button"
                className="read-more-btn"

                onClick={() => setShowFullDescription(!showFullDescription)}

              >

                {showFullDescription ? "Read Less" : "Read More"}

              </button>

            )}

          </div>

        </div>

      </div>



      {loadingRecommendations && (

        <h3 style={{ textAlign: "center", marginTop: "40px" }}>

          Loading Recommendations...

        </h3>

      )}



      {!loadingRecommendations && recommendations.length > 0 && (

        <div className="related-products-section product-shared-container">

          <div className="related-heading">

            <span></span>

            <h2>Recommended For You</h2>

            <span></span>

          </div>



          <p className="related-subtitle">

            Related products you may be interested in

          </p>



          <div className="related-wrapper">





            <div className="related-slider">

              {recommendations.map((item) => {

                const isWishlisted = wishlistItems.some(

                  (w) =>

                    String(w.product_id || w._id || w.id) ===

                    String(getProductId(item))

                );


                return (

                  <Link

                    to={`/productDetails/${slugify(item.Product_Name) || getProductId(item)}`}

                    state={item}

                    className="ecom-product-card"

                    key={getProductId(item)}

                    onClick={() =>

                      window.scrollTo({ top: 0, behavior: "smooth" })

                    }

                  >

                    <div className="ecom-product-img">



                      <div

                        className={`wishlist-box ${isWishlisted ? "active" : ""}`}

                        onClick={(e) => {

                          e.preventDefault();

                          e.stopPropagation();



                          if (isWishlisted) {

                            dispatch(removeFromWishlist(getProductId(item)));



                            window.showNotification(

                              "Removed from Wishlist",

                              "info"

                            );

                          } else {

                            dispatch(

                              addToWishlist({

                                ...item,

                                product_id: getProductId(item),

                              })

                            );



                            window.showNotification(

                              "Added to Wishlist",

                              "success"

                            );

                          }

                        }}

                      >

                        {isWishlisted ? (

                          <IoIosHeart className="wishlist-icon filled" />

                        ) : (

                          <IoIosHeartEmpty className="wishlist-icon" />

                        )}

                      </div>



                      <img

                        src={item.image_01 || "/no-image.png"}

                        alt={item.Product_Name}

                      />
                      {Number(item?.MRP || 0) <= 0 ? (
                        <button type="button" className="related-add-to-cart-btn get-latest-price-btn" onClick={(e) => { e.preventDefault(); e.stopPropagation(); openPriceRequest(item); }}>
                          Get Latest Price
                        </button>
                      ) : (
                        <button type="button" className="related-add-to-cart-btn" disabled={!isValidProduct(item)} onClick={(e) => handleRecommendedAddToCart(e, item)}>
                          {isValidProduct(item) ? (<> <FaCartPlus /> Add to Cart </>) : "Out of Stock"}
                        </button>
                      )}



                    </div>



                    <div className="ecom-product-info">

                      <h5 className="ecom-brand">

                        {item.Brand_Name}

                      </h5>



                      <p className="ecom-model">

                        Model - {item.Model_number}

                      </p>



                      <p className="ecom-type">

                        {item.Product_Category}

                      </p>



                      <div className="ecom-price-box">
                        {Number(item.MRP || 0) <= 0 ? (
                          <span className="ecom-price price-on-request-card">Get Latest Price</span>
                        ) : (
                          <span className="ecom-price">
                            MRP ₹{Math.round(Number(item.MRP || 0)).toLocaleString("en-IN")}
                          </span>
                        )}



                        {Number(item.totalReviews || 0) > 0 && (

                          <span className="ecom-rating">

                            <FaStar className="rating-star" />

                            {Number(item.averageRating || 0).toFixed(1)} (

                            {item.totalReviews})

                          </span>

                        )}



                        {Number(item.Product_price || 0) > Number(item.MRP || 0) && (

                          <span className="ecom-old-price">

                            ₹{Math.round(Number(item.Product_price || 0)).toLocaleString("en-IN")}

                          </span>

                        )}

                      </div>

                    </div>

                  </Link>

                );

              })}

            </div>



          </div>

        </div>

      )}



      {productDetails && (
        <RecentlyViewed product={productDetails} />
      )}

      {showPriceModal && (
        <div
          className="price-enquiry-overlay"
          onClick={() => !priceSubmitting && setShowPriceModal(false)}
        >
          <div
            className="price-enquiry-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="price-enquiry-close"
              onClick={() => !priceSubmitting && setShowPriceModal(false)}
              aria-label="Close"
              disabled={priceSubmitting}
            >
              ×
            </button>

            <>
              <h2>Get Latest Price</h2>

              <p className="price-enquiry-product">
                {enquiryProduct?.Product_Name || "Product"}
                {enquiryProduct?.Model_number
                  ? ` • ${enquiryProduct.Model_number}`
                  : ""}
              </p>

              <form onSubmit={submitPriceRequest}>
                <div className="price-enquiry-row">
                  <input
                    type="text"
                    name="firstName"
                    placeholder="First Name *"
                    value={priceForm.firstName}
                    onChange={handlePriceFormChange}
                    autoComplete="given-name"
                    required
                  />

                  <input
                    type="text"
                    name="lastName"
                    placeholder="Last Name *"
                    value={priceForm.lastName}
                    onChange={handlePriceFormChange}
                    autoComplete="family-name"
                    required
                  />
                </div>

                <input
                  type="tel"
                  name="phone"
                  placeholder="Mobile Number"
                  value={priceForm.phone}
                  onChange={handlePriceFormChange}
                  autoComplete="tel"
                />

                <input
                  type="email"
                  name="email"
                  placeholder="Email Address"
                  value={priceForm.email}
                  onChange={handlePriceFormChange}
                  autoComplete="email"
                />

                <p className="price-enquiry-note">
                  Please provide either your mobile number or email address.
                </p>

                <textarea
                  name="message"
                  rows="4"
                  placeholder="Your message"
                  value={priceForm.message}
                  onChange={handlePriceFormChange}
                />

                <button type="submit" disabled={priceSubmitting}>
                  {priceSubmitting ? "Submitting..." : "Submit Enquiry"}
                </button>
              </form>
            </>
          </div>
        </div>
      )}

      <Toast message={toastMsg} show={showToast} setShow={setShowToast} />

    </>

  );

}