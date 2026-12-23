import { FaArrowRotateRight } from "react-icons/fa6";
import { FaArrowRight, FaWandMagicSparkles } from "react-icons/fa6";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Paginate from "../helper/Paginate";
import Skeleton from "react-loading-skeleton";
import { useEffect, useRef, useState } from "react";
import productStore from "../store/productStore";
import categoryStore from "../store/categoryStore";
import brandStore from "../store/brandStore";
import { resolveFileUrl } from "../helper/config";
import CompareButton from "./CompareButton";
import "./AllProduct.css";

const AI_SEARCH_SUGGESTIONS = [
  { label: "Stratocaster under ৳500", query: "Stratocaster under 500 BDT" },
  { label: "AXE under ৳800", query: "AXE guitar under 800 BDT" },
  { label: "Pearl under ৳1500", query: "Pearl under 1500 BDT" },
];

const AllProduct = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [activeButton, setActiveButton] = useState("grid-view");
  const [search, setSearch] = useState("");
  const lastAiRequestKey = useRef(null);

  const category_id = searchParams.get("category_id") || 0;
  const brand_id = searchParams.get("brand_id") || 0;
  const remark = searchParams.get("remark") || 0;
  const keyword = searchParams.get("keyword") || 0;
  const isAiSearch = searchParams.get("ai") === "1";
  const per_page = 12;
  const page_no = searchParams.get("page_no") || 1;

  let {
    allProductsRequest,
    aiProductSearchRequest,
    aiSearchLoading,
    aiSearchError,
    aiSearchIntent,
    allProducts,
    totalProducts,
  } = productStore();
  let { allCategory, allCategoryRequest } = categoryStore();
  let { allBrand, allBrandRequest } = brandStore();

  useEffect(() => {
    setSearch(keyword && String(keyword) !== "0" ? String(keyword) : "");
  }, [keyword]);

  useEffect(() => {
    if (isAiSearch) {
      const requestKey = `${keyword}|${page_no}`;
      if (lastAiRequestKey.current === requestKey) {
        return;
      }
      lastAiRequestKey.current = requestKey;
      aiProductSearchRequest(keyword, per_page, page_no);
      return;
    }

    lastAiRequestKey.current = null;
    allProductsRequest(
      category_id,
      brand_id,
      remark,
      keyword,
      per_page,
      page_no
    );
  }, [
    allProductsRequest,
    aiProductSearchRequest,
    brand_id,
    category_id,
    isAiSearch,
    keyword,
    page_no,
    per_page,
    remark,
  ]);

  useEffect(() => {
    (async () => {
      await allCategoryRequest(100, 1);
      await allBrandRequest(100, 1);
    })();
  }, [allBrandRequest, allCategoryRequest]);

  //! pagination function
  const productListUrl = ({
    category = 0,
    brand = 0,
    productRemark = 0,
    productKeyword = 0,
    page = 1,
    ai = false,
  }) => {
    const params = new URLSearchParams({
      category_id: String(category),
      brand_id: String(brand),
      remark: String(productRemark),
      keyword: String(productKeyword),
      per_page: String(per_page),
      page_no: String(page),
    });
    if (ai) {
      params.set("ai", "1");
    }
    return `/all-products?${params.toString()}`;
  };

  const handelPageClick = (event) => {
    navigate(
      productListUrl({
        category: category_id,
        brand: brand_id,
        productRemark: remark,
        productKeyword: keyword,
        page: event.selected + 1,
        ai: isAiSearch,
      })
    );
  };

  const handelSearchClick = (event) => {
    event.preventDefault();
    const query = search.trim();
    if (!query) {
      return;
    }
    navigate(productListUrl({ productKeyword: query }));
  };

  const handleAiSearchClick = (searchQuery = search) => {
    const query = searchQuery.trim();
    if (!query) {
      return;
    }

    if (isAiSearch && String(keyword) === query && Number(page_no) === 1) {
      aiProductSearchRequest(query, per_page, 1);
      return;
    }

    navigate(productListUrl({ productKeyword: query, ai: true }));
  };

  const handelCategoryClick = (cat_id) => {
    navigate(productListUrl({ category: cat_id }));
  };

  const handelBrandClick = (br_id) => {
    navigate(productListUrl({ brand: br_id }));
  };

  const resetClick = () => {
    setSearch("");
    navigate(productListUrl({}));
  };

  const handleClick = (buttonName) => {
    setActiveButton(buttonName);
  };
  return (
    <>
      <section className='breadcrumb breadcrumb-one padding-y-60 section-bg position-relative z-index-1 overflow-hidden'>
        <img
          src='assets/images/gradients/breadcrumb-gradient-bg.png'
          alt=''
          className='bg--gradient'
        />
        <img
          src='assets/images/shapes/element-moon3.png'
          alt=''
          className='element one'
        />
        <img
          src='assets/images/shapes/element-moon1.png'
          alt=''
          className='element three'
        />
        <div className='container container-two'>
          <div className='row justify-content-center'>
            <div className='col-lg-7'>
              <div className='breadcrumb-one-content'>
                <h3 className='breadcrumb-one-content__title text-center mb-3 text-capitalize'>
                  {totalProducts === null
                    ? "Loading instruments..."
                    : `${totalProducts} ${
                        totalProducts === 1 ? "instrument" : "instruments"
                      } available`}
                </h3>
                <p className='breadcrumb-one-content__desc text-center text-black-three'>
                  Explore guitars, keyboards, drums, and wind instruments.
                  Find the right sound for practice, recording, or the stage.
                </p>
                <form className='search-box' onSubmit={handelSearchClick}>
                  <input
                    onChange={(e) => setSearch(e.target.value)}
                    value={search}
                    type='text'
                    className='common-input common-input--lg pill shadow-sm'
                    placeholder='Search guitars, keyboards, drums...'
                    maxLength={300}
                  />
                  <button
                    type='submit'
                    className='btn btn-main btn-icon icon border-0'
                    aria-label='Search products'
                  >
                    <img src='assets/images/icons/search.svg' alt='' />
                  </button>
                </form>
                <div
                  className={`ai-search-card ${isAiSearch ? "is-active" : ""}`}
                >
                  <div className='ai-search-card__intro'>
                    <span className='ai-search-card__icon' aria-hidden='true'>
                      <FaWandMagicSparkles />
                    </span>
                    <div>
                      <strong className='ai-search-card__title'>
                        Find the right instrument
                      </strong>
                      <p>
                        Describe what you need—instrument, budget, color, or
                        availability.
                      </p>
                    </div>
                  </div>
                  <div className='ai-search-card__actions'>
                    <div className='ai-search-card__suggestions'>
                      {AI_SEARCH_SUGGESTIONS.map((suggestion) => (
                        <button
                          key={suggestion.label}
                          type='button'
                          className='ai-search-suggestion'
                          onClick={() => {
                            setSearch(suggestion.query);
                            handleAiSearchClick(suggestion.query);
                          }}
                          disabled={aiSearchLoading}
                        >
                          {suggestion.label}
                        </button>
                      ))}
                    </div>
                    <button
                      type='button'
                      onClick={() => handleAiSearchClick()}
                      className='ai-search-submit'
                      disabled={aiSearchLoading || !search.trim()}
                      aria-pressed={isAiSearch}
                    >
                      {aiSearchLoading ? (
                        <span
                          className='ai-search-spinner'
                          aria-hidden='true'
                        />
                      ) : (
                        <FaWandMagicSparkles aria-hidden='true' />
                      )}
                      <span>
                        {aiSearchLoading ? "Finding matches..." : "Search with AI"}
                      </span>
                      {!aiSearchLoading && (
                        <FaArrowRight
                          className='ai-search-submit__arrow'
                          aria-hidden='true'
                        />
                      )}
                    </button>
                  </div>
                  <p className='ai-search-card__privacy'>
                    Don’t include personal or payment details.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section
        className={`all-product padding-y-120 ${
          activeButton === "list-view" ? "list-view" : ""
        }`}
      >
        <div className='container container-two'>
          <div className='row'>
            <div className='col-lg-12'>
              <div className='filter-tab gap-3 flx-between'>
                <div className='gap-3 flx-between'>
                  <button
                    onClick={resetClick}
                    type='button'
                    className='filter-tab__button btn btn-outline-light pill d-flex align-items-center'
                  >
                    <span className='icon icon-left'>
                      <FaArrowRotateRight />
                    </span>
                    <span className='font-18 fw-500'>Reset</span>
                  </button>
                </div>

                <div className='list-grid d-flex align-items-center gap-2'>
                  <button
                    className={`list-grid__button list-button d-sm-flex d-none text-body ${
                      activeButton === "list-view" ? "active" : ""
                    }`}
                    onClick={() => handleClick("list-view")}
                  >
                    <i className='las la-list' />
                  </button>
                  <button
                    className={`list-grid__button grid-button d-sm-flex d-none  text-body ${
                      activeButton === "grid-view" ? "active" : ""
                    }`}
                    onClick={() => handleClick("grid-view")}
                  >
                    <i className='las la-border-all' />
                  </button>
                  <button className='list-grid__button sidebar-btn text-body d-lg-none d-flex'>
                    <i className='las la-bars' />
                  </button>
                </div>
              </div>
            </div>
            <div className='col-xl-3 col-lg-4'>
              {/* ===================== Filter Sidebar Start ============================= */}
              <div className={`filter-sidebar`}>
                <button
                  type='button'
                  className='filter-sidebar__close p-2 position-absolute end-0 top-0 z-index-1 text-body hover-text-main font-20 d-lg-none d-block'
                >
                  <i className='las la-times' />
                </button>

                {/* sidebar item */}
                <div className='filter-sidebar__item'>
                  <div>
                    <button
                      type='button'
                      className='filter-sidebar__button font-16 text-capitalize fw-500'
                    >
                      Category
                    </button>
                    <div className='filter-sidebar__content'>
                      <ul className='filter-sidebar-list'>
                        {allCategory?.map((item, index) => (
                          <li
                            key={index}
                            onClick={() => handelCategoryClick(item?._id)}
                            className='filter-sidebar-list__item courser'
                          >
                            <span className='filter-sidebar-list__text'>
                              {item?.category_name}{" "}
                              <span className='qty'>{item?.totalProduct}</span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className='mt-5'>
                    <button
                      type='button'
                      className='filter-sidebar__button font-16 text-capitalize fw-500'
                    >
                      Brands
                    </button>
                    <div className='filter-sidebar__content'>
                      <ul className='filter-sidebar-list'>
                        {allBrand?.map((item, index) => (
                          <li
                            onClick={() => handelBrandClick(item?._id)}
                            key={index}
                            className='filter-sidebar-list__item courser'
                          >
                            <span className='filter-sidebar-list__text'>
                              {item?.brand_name}{" "}
                              <span className='qty'>{item?.totalProduct}</span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
              {/* ===================== Filter Sidebar End ============================= */}
            </div>
            <div className='col-xl-9 col-lg-8'>
              <div className='tab-content'>
                <div
                  className='tab-pane fade show active'
                  id='pills-product'
                  role='tabpanel'
                  aria-labelledby='pills-product-tab'
                  tabIndex={0}
                >
                  {aiSearchError && (
                    <div className='alert alert-warning' role='alert'>
                      {aiSearchError}
                    </div>
                  )}
                  {isAiSearch && aiSearchIntent && (
                    <p className='text-body mb-3'>
                      AI search filters:
                      {[
                        aiSearchIntent.searchTerms?.join(" "),
                        aiSearchIntent.category,
                        aiSearchIntent.brand,
                        aiSearchIntent.color &&
                          `color: ${aiSearchIntent.color}`,
                        aiSearchIntent.size &&
                          `size: ${aiSearchIntent.size}`,
                        aiSearchIntent.minPrice !== null &&
                          `from ৳${aiSearchIntent.minPrice}`,
                        aiSearchIntent.maxPrice !== null &&
                          `up to ৳${aiSearchIntent.maxPrice}`,
                        aiSearchIntent.inStockOnly && "in stock",
                      ]
                        .filter(Boolean)
                        .map((filter) => ` ${filter}`)
                        .join(" · ") || " matching product descriptions"}
                    </p>
                  )}
                  {allProducts?.length === 0 && !aiSearchError && (
                    <div className=' flx-align gap-2 justify-content-center'>
                      <h4>
                        <p className='mt-5'>No product found!</p>
                      </h4>
                    </div>
                  )}
                  <div className='row gy-4 list-grid-wrapper'>
                    {allProducts === null ? (
                      <>
                        {[...Array(4)].map(() => (
                          <div className='col-xl-4 col-sm-6'>
                            <div className='Skeleton'>
                              <Skeleton count={8} />
                            </div>
                          </div>
                        ))}
                      </>
                    ) : (
                      <>
                        {allProducts?.map((item, index) => (
                          <div
                            key={index}
                            className='col-xl-3 col-lg-4 col-sm-6 product-grid-column'
                          >
                            <div className='product-item product-grid-card'>
                              <div className='product-item__thumb d-flex'>
                                <Link
                                  to={`/product-details?product_id=${item?._id}`}
                                  className='link w-100'
                                >
                                  <img
                                    src={resolveFileUrl(item?.images?.[0])}
                                    alt={item?.title || "Musical instrument"}
                                    className='cover-img'
                                  />
                                </Link>
                              </div>
                              <div className='product-item__content'>
                                <h6 className='product-item__title'>
                                  <Link
                                    to={`/product-details?product_id=${item?._id}`}
                                    className='link'
                                  >
                                    {item?.title}{" "}
                                  </Link>
                                </h6>
                                <div className='product-item__info flx-between gap-2'>
                                  <span className='product-item__author'>
                                    <span className='link hover-text-decoration-underline'>
                                      Admin
                                    </span>
                                  </span>
                                  <span className='product-item__author'>
                                    <span className='btn btn-main pill category'>
                                      {item?.category?.[0]?.category_name}
                                    </span>
                                  </span>
                                </div>
                                <div className='product-item__bottom flx-between  gap-2'>
                                  <div className='flx-align gap-2'>
                                    <h6 className='product-item__price mb-0'>
                                      {item?.is_discount === false
                                        ? `৳${item?.price}`
                                        : `৳${item?.discount_price}`}
                                    </h6>
                                    <span className='product-item__prevPrice text-decoration-line-through'>
                                      {item?.is_discount === false
                                        ? ""
                                        : `৳${item?.price}`}
                                    </span>
                                  </div>
                                  <div className='d-flex align-items-center gap-2'>
                                    <CompareButton product={item} />
                                    <Link
                                      to={`/product-details?product_id=${item?._id}`}
                                      className='btn btn-outline-light btn-sm pill'
                                    >
                                      View Product
                                    </Link>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </>
                    )}
                  </div>

                  <nav aria-label='Page navigation example'>
                    {/* Paginate */}

                    {allProducts?.length > 0 && (
                      <Paginate
                        handelPageClick={handelPageClick}
                        page_no={page_no}
                        per_page={per_page}
                        totalCount={totalProducts}
                      />
                    )}
                  </nav>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default AllProduct;
