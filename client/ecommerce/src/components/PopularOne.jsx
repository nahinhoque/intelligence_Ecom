import { Link } from "react-router-dom";
import Slider from "react-slick";
import categoryStore from "../store/categoryStore";
import { useEffect } from "react";
import { resolveFileUrl } from "../helper/config";
import "./PopularOne.css";

const PopularOne = () => {
  let { allCategory, allCategoryRequest } = categoryStore();
  useEffect(() => {
    (async () => {
      await allCategoryRequest(100, 1);
    })();
  }, [allCategoryRequest]);

  function SampleNextArrow(props) {
    const { className, onClick } = props;
    return (
      <button className={className} onClick={onClick}>
        <i className='las la-arrow-right' />
      </button>
    );
  }
  function SamplePrevArrow(props) {
    const { className, onClick } = props;

    return (
      <button className={className} onClick={onClick}>
        <i className='las la-arrow-left' />
      </button>
    );
  }
  const settings = {
    dots: false,
    arrows: true,
    infinite: true,
    speed: 1000,
    slidesToShow: 6,
    slidesToScroll: 1,
    initialSlide: 0,
    nextArrow: <SampleNextArrow />,
    prevArrow: <SamplePrevArrow />,
    responsive: [
      {
        breakpoint: 1400,
        settings: {
          slidesToShow: 5,
          slidesToScroll: 3,
          infinite: true,
          dots: true,
        },
      },
      {
        breakpoint: 992,
        settings: {
          slidesToShow: 4,
          slidesToScroll: 2,
          initialSlide: 2,
          arrows: false,
        },
      },
      {
        breakpoint: 768,
        settings: {
          slidesToShow: 3,
          slidesToScroll: 1,
          arrows: false,
        },
      },
      {
        breakpoint: 576,
        settings: {
          slidesToShow: 2,
          slidesToScroll: 1,
          arrows: false,
        },
      },
    ],
  };
  return (
    <section className='popular padding-y-120 overflow-hidden'>
      <div className='container container-two'>
        <div className='section-heading style-left mb-64'>
          <h5 className='section-heading__title'>Shop by instrument</h5>
          <p className='section-heading__desc'>
            Browse the instruments and gear in our collection.
          </p>
        </div>
        <div className='popular-slider popular-slider--categories arrow-style-two row gy-4'>
          <Slider {...settings}>
            {allCategory?.map((item, index) => (
              <div className='popular-category-slide' key={index}>
                <Link
                  to={`all-products?category_id=${item?._id}&brand_id=0&remark=0&keyword=0&per_page=12&page_no=1`}
                  className='popular-item popular-category-card w-100'
                >
                  <span className='popular-item__icon popular-category-card__image'>
                    <img
                      src={resolveFileUrl(item?.category_img)}
                      alt={`${item?.category_name || "Category"} category`}
                      onError={(event) => {
                        event.currentTarget.onerror = null;
                        event.currentTarget.src =
                          "/assets/images/icons/camera-two.svg";
                      }}
                    />{" "}
                  </span>
                  <h6 className='popular-item__title font-18'>
                    {item?.category_name}
                  </h6>
                  <p>
                    <span className='popular-item__qty text-body'>
                      {" "}
                      {item?.totalProduct}
                    </span>
                  </p>
                </Link>
              </div>
            ))}
          </Slider>
        </div>
        <div className='popular__button text-center'>
          <Link
            to='/all-products?category_id=0&brand_id=0&remark=0&keyword=0&per_page=12&page_no=1'
            className='font-18 fw-600 text-heading hover-text-main text-decoration-underline font-heading'
          >
            Explore all instruments
          </Link>
        </div>
      </div>
    </section>
  );
};

export default PopularOne;
