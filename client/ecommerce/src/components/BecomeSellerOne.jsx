import { FaArrowRight, FaGuitar, FaHeadphones } from "react-icons/fa6";
import { Link } from "react-router-dom";

const ALL_PRODUCTS_URL =
  "/all-products?category_id=0&brand_id=0&remark=0&keyword=0&per_page=12&page_no=1";

const BecomeSellerOne = () => (
  <section className='seller music-shop-section padding-y-120'>
    <div className='container container-two'>
      <div className='row gy-4'>
        <div className='col-lg-6'>
          <article className='music-promo-card music-promo-card--cream'>
            <span className='music-promo-card__icon' aria-hidden='true'>
              <FaGuitar />
            </span>
            <span className='music-section-eyebrow'>Explore the collection</span>
            <h2 className='music-promo-card__title'>
              Your next instrument is waiting.
            </h2>
            <p className='music-promo-card__description'>
              Browse guitars, keyboards, drums, and more to find the right sound
              for your next song.
            </p>
            <Link to={ALL_PRODUCTS_URL} className='music-secondary-link'>
              Shop all instruments
              <FaArrowRight aria-hidden='true' />
            </Link>
          </article>
        </div>
        <div className='col-lg-6'>
          <article className='music-promo-card music-promo-card--sage'>
            <span className='music-promo-card__icon' aria-hidden='true'>
              <FaHeadphones />
            </span>
            <span className='music-section-eyebrow'>A little help goes a long way</span>
            <h2 className='music-promo-card__title'>
              Not sure what fits your setup?
            </h2>
            <p className='music-promo-card__description'>
              Tell us what you’re looking for and our team can help you explore
              the options in our catalog.
            </p>
            <Link to='/contact' className='music-secondary-link'>
              Contact our team
              <FaArrowRight aria-hidden='true' />
            </Link>
          </article>
        </div>
        <div className='col-lg-12'>
          <section className='music-support-panel' aria-labelledby='music-support-title'>
            <div className='music-support-panel__icon' aria-hidden='true'>
              <FaHeadphones />
            </div>
            <div className='music-support-panel__copy'>
              <span className='music-section-eyebrow'>Here when you need us</span>
              <h2 id='music-support-title'>Questions about an instrument or order?</h2>
              <p>
                Send us a message and we’ll help you find the information you
                need.
              </p>
            </div>
            <Link to='/contact' className='music-support-panel__link'>
              Get in touch
              <FaArrowRight aria-hidden='true' />
            </Link>
          </section>
        </div>
      </div>
    </div>
  </section>
);

export default BecomeSellerOne;
