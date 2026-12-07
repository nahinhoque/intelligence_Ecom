
import { Link } from "react-router-dom";

const ALL_PRODUCTS_URL =
  "/all-products?category_id=0&brand_id=0&remark=0&keyword=0&per_page=12&page_no=1";

const BannerOne = () => {
  return (
    <>
      <section className='hero section-bg z-index-1'>
        <img
          src='assets/images/gradients/banner-gradient.png'
          alt=''
          className='bg--gradient white-version'
        />
        <img
          src='assets/images/shapes/element-moon1.png'
          alt=''
          className='element one'
        />
        <img
          src='assets/images/shapes/element-moon2.png'
          alt=''
          className='element two'
        />
        <div className='container container-two'>
          <div className='row align-items-center gy-sm-5 gy-4'>
            <div className='col-lg-6'>
              <div className='hero-inner position-relative pe-lg-5'>
                <div>
                  <h1 className='hero-inner__title'>
                    Find your sound. Play your way.
                  </h1>
                  <p className='hero-inner__desc font-18'>
                    Explore guitars, keyboards, drums, and wind instruments
                    for practice, recording, and the stage.
                  </p>
                  <div className='music-hero-actions'>
                    <Link to={ALL_PRODUCTS_URL} className='music-primary-link'>
                      Shop instruments <span aria-hidden='true'>→</span>
                    </Link>
                    <span className='music-hero-note'>
                      Discover your next favorite instrument
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <div className='col-lg-6'>
              <div className='hero-thumb '>
                <img src='assets/images/thumbs/banner-img.png' alt='' />
                <img
                  src='assets/images/shapes/dots.png'
                  alt=''
                  className='dotted-img white-version'
                />
                <img
                  src='assets/images/shapes/dots-white.png'
                  alt=''
                  className='dotted-img dark-version'
                />
                <img
                  src='assets/images/shapes/element2.png'
                  alt=''
                  className='element two end-0'
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default BannerOne;
