import { createElement } from "react";
import { FaDrum, FaGuitar, FaKeyboard, FaMusic } from "react-icons/fa6";
import { Link } from "react-router-dom";

const instrumentHighlights = [
  {
    title: "Guitars",
    detail: "Find your tone",
    Icon: FaGuitar,
  },
  {
    title: "Keyboards",
    detail: "Create your sound",
    Icon: FaKeyboard,
  },
  {
    title: "Drums",
    detail: "Keep the rhythm",
    Icon: FaDrum,
  },
  {
    title: "Wind instruments",
    detail: "Play your melody",
    Icon: FaMusic,
  },
];

const PerformanceAuthor = () => (
  <section className='top-performance music-performance-section overflow-hidden padding-y-120 position-relative z-index-1'>
    <div className='container container-two'>
      <div className='row gy-5 align-items-center'>
        <div className='col-lg-7 pe-lg-5'>
          <div className='music-performance-grid'>
            {instrumentHighlights.map(({ title, detail, Icon }) => (
              <article className='music-performance-card' key={title}>
                <span className='music-performance-card__icon' aria-hidden='true'>
                  {createElement(Icon)}
                </span>
                <span className='music-performance-card__title'>{title}</span>
                <h4 className='music-performance-card__detail'>{detail}</h4>
              </article>
            ))}
          </div>
        </div>
        <div className='col-lg-5'>
          <div className='section-content music-performance-copy'>
            <span className='music-section-eyebrow'>Made for music makers</span>
            <div className='section-heading style-left'>
              <h2 className='section-heading__title'>
                Find the sound that feels like you.
              </h2>
              <p className='section-heading__desc font-18 w-sm'>
                Explore guitars, keyboards, drums, and wind instruments for
                practice, recording, and the stage.
              </p>
            </div>
            <Link
              to='/all-products?category_id=0&brand_id=0&remark=0&keyword=0&per_page=12&page_no=1'
              className='music-primary-link'
            >
              Shop instruments
              <span aria-hidden='true'>→</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  </section>
);

export default PerformanceAuthor;
