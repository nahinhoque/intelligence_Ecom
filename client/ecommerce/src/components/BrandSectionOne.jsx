import Slider from "react-slick";
import brandStore from "../store/brandStore";
import { useEffect } from "react";
import { resolveFileUrl } from "../helper/config";
const BrandSectionOne = () => {
  let { allBrandRequest, allBrand } = brandStore();

  useEffect(() => {
    (() => {
      allBrandRequest(100, 1);
    })();
  }, [allBrandRequest]);

  const settings = {
    dots: false,
    arrows: false,
    infinite: (allBrand?.length || 0) > 5,
    speed: 650,
    slidesToShow: 5,
    slidesToScroll: 1,
    initialSlide: 0,
    autoplay: (allBrand?.length || 0) > 5,
    autoplaySpeed: 3200,
    pauseOnHover: true,

    responsive: [
      {
        breakpoint: 1024,
        settings: {
          slidesToShow: 4,
          slidesToScroll: 1,
          dots: false,
        },
      },
      {
        breakpoint: 992,
        settings: {
          slidesToShow: 4,
          slidesToScroll: 1,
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
    <section className='brand music-brand-section' aria-labelledby='music-brands-title'>
      <div className='container container-two'>
        <div className='music-brand-heading'>
          <span className='music-section-eyebrow'>Instrument makers</span>
          <h2 id='music-brands-title'>Brands on our shelves</h2>
          <p>Explore instruments from the makers in our catalog.</p>
        </div>
        {allBrand?.length > 0 && (
          <div className='brand-slider music-brand-slider'>
            <Slider {...settings}>
              {allBrand.map((item) => (
                <div key={item?._id || item?.brand_name} className='music-brand-slide'>
                  <article className='music-brand-card'>
                    <div className='music-brand-card__logo'>
                      {item?.brand_img ? (
                        <img
                          src={resolveFileUrl(item.brand_img)}
                          alt={`${item?.brand_name || "Brand"} logo`}
                          loading='lazy'
                          onError={(event) => {
                            event.currentTarget.onerror = null;
                            event.currentTarget.src =
                              "/assets/images/icons/camera-two.svg";
                          }}
                        />
                      ) : (
                        <span aria-hidden='true'>
                          {item?.brand_name?.slice(0, 1)?.toUpperCase()}
                        </span>
                      )}
                    </div>
                    <p>{item?.brand_name}</p>
                  </article>
                </div>
              ))}
            </Slider>
          </div>
        )}
        {allBrand?.length === 0 && (
          <p className='music-brand-empty'>
            Brand details will appear here as the catalog is updated.
          </p>
        )}
      </div>
    </section>
  );
};

export default BrandSectionOne;
