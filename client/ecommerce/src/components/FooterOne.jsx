import { Link } from "react-router-dom";

const FooterOne = () => {
  const allProductsUrl =
    "/all-products?category_id=0&brand_id=0&remark=0&keyword=0&per_page=12&page_no=1";

  return (
    <>
      <footer className='footer-section music-footer-section'>
        <img
          src='assets/images/shapes/pattern.png'
          alt=''
          className='bg-pattern'
        />
        <img
          src='assets/images/shapes/element1.png'
          alt=''
          className='element one'
        />
        <img
          src='assets/images/shapes/element2.png'
          alt=''
          className='element two'
        />
        <img
          src='assets/images/gradients/footer-gradient.png'
          alt=''
          className='bg--gradient'
        />
        <div className='container container-two'>
          <div className='row gy-5'>
            <div className='col-xl-4 col-sm-6'>
              <div className='footer-widget'>
                <div className='footer-widget__logo'>
                  <Link to='/'>
                    <img
                      src='assets/images/logo/pixbo-music-light.svg'
                      alt='PIXBO music store'
                    />
                  </Link>
                </div>
                <p className='footer-widget__desc'>
                  Instruments for every kind of music maker. Explore guitars,
                  keyboards, drums, and wind instruments for practice and
                  performance.
                </p>
              </div>
            </div>
            <div className='col-xl-2 col-sm-6 col-xs-6'>
              <div className='footer-widget'>
                <h5 className='footer-widget__title text-white'>Shop</h5>
                <ul className='footer-lists'>
                  <li className='footer-lists__item'>
                    <Link to={allProductsUrl} className='footer-lists__link'>
                      All instruments
                    </Link>
                  </li>
                  <li className='footer-lists__item'>
                    <Link
                      to='/dashboard-profile'
                      className='footer-lists__link'
                    >
                      My account
                    </Link>
                  </li>
                  <li className='footer-lists__item'>
                    <Link to='/cart' className='footer-lists__link'>
                      Shopping Cart
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
            <div className='col-xl-2 col-sm-6 col-xs-6 ps-xl-5'>
              <div className='footer-widget'>
                <h5 className='footer-widget__title text-white'>Customer care</h5>
                <ul className='footer-lists'>
                  <li className='footer-lists__item'>
                    <Link to='/contact' className='footer-lists__link'>
                      Contact us
                    </Link>
                  </li>
                  <li className='footer-lists__item'>
                    <Link to='/login' className='footer-lists__link'>
                      Sign in
                    </Link>
                  </li>
                  <li className='footer-lists__item'>
                    <Link to='/register' className='footer-lists__link'>
                      Create account
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
            <div className='col-xl-4 col-sm-6'>
              <div className='footer-widget'>
                <h5 className='footer-widget__title text-white'>
                  Find your sound
                </h5>
                <p className='footer-widget__desc'>
                  Start with a product search or browse the full instrument
                  collection to discover your next favorite.
                </p>
                <Link to={allProductsUrl} className='music-footer-cta'>
                  Explore instruments <span aria-hidden='true'>→</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </footer>
      {/* bottom Footer */}
      <div className='bottom-footer music-bottom-footer'>
        <div className='container container-two'>
          <div className='bottom-footer__inner flx-between gap-3'>
            <p className='bottom-footer__text font-14'>
              © {new Date().getFullYear()} PIXBO Music. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </>
  );
};

export default FooterOne;
