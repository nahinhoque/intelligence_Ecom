import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import HeaderOne from "../components/HeaderOne";
import FooterOne from "../components/FooterOne";
import { resolveFileUrl } from "../helper/config";
import { fetchComparisonSummary, fetchProductComparison } from "../helper/compareApi";
import cartStore from "../store/cartStore";
import Preloader from "../helper/Preloader";
import "./ComparePage.css";

const formatPrice = (price) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(Number(price) || 0);

const messageFromError = (error) =>
  error?.response?.data?.message ||
  "Could not load this comparison. Please try again.";

const ComparePage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const idsParam = searchParams.get("ids") || "";
  const ids = useMemo(
    () => idsParam.split(",").map((id) => id.trim()).filter(Boolean),
    [idsParam]
  );
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [differenceOnly, setDifferenceOnly] = useState(false);
  const [language, setLanguage] = useState("en");
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState("");
  const [summaryAttempt, setSummaryAttempt] = useState(0);
  const { createCartLoading, createCartRequest, allCartRequest } = cartStore();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setComparison(null);
    setSummary(null);

    fetchProductComparison(ids)
      .then((data) => {
        if (active) {
          setComparison(data);
          setLoading(false);
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(messageFromError(requestError));
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [ids]);

  useEffect(() => {
    if (!comparison?.products?.length) {
      return undefined;
    }

    let active = true;
    setSummaryLoading(true);
    setSummaryError("");
    setSummary(null);

    fetchComparisonSummary(
      comparison.products.map((product) => product.id),
      language
    )
      .then((data) => {
        if (active) {
          setSummary(data);
          setSummaryLoading(false);
        }
      })
      .catch((requestError) => {
        if (active) {
          setSummaryError(
            requestError?.response?.data?.message ||
              "The AI summary is unavailable. Product details below are still available."
          );
          setSummaryLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [comparison, language, summaryAttempt]);

  const addSimpleProductToCart = async (product) => {
    const result = await createCartRequest({
      product_id: product.id,
      product_name: product.title,
      color: "",
      size: "",
      qty: 1,
    });

    if (result === 401) {
      navigate("/login");
      return;
    }
    if (result) {
      await allCartRequest();
    }
  };

  const visibleRows = (comparison?.matrix || []).filter(
    (row) => !differenceOnly || row.differs
  );

  if (loading) {
    return (
      <ComparePageLayout>
        <main className='container compare-page'>
          <p className='compare-page__loading' role='status'>
            Loading product comparison...
          </p>
        </main>
      </ComparePageLayout>
    );
  }

  if (error || !comparison) {
    return (
      <ComparePageLayout>
        <main className='container compare-page'>
          <div className='compare-page__error' role='alert'>
            <h1>We could not compare these products</h1>
            <p>{error || "No comparison data was returned."}</p>
            <Link className='btn btn-main pill' to='/all-products'>
              Browse instruments
            </Link>
          </div>
        </main>
      </ComparePageLayout>
    );
  }

  const { products, badges } = comparison;

  return (
    <ComparePageLayout>
      <main className='container compare-page'>
      <header className='compare-page__heading'>
        <div>
          <span className='compare-page__eyebrow'>Compare instruments</span>
          <h1 className='mb-1'>A clear side-by-side view</h1>
          <p className='mb-0'>
            Catalog specifications and current store data. A blank spec means
            it has not been listed by the seller.
          </p>
        </div>
        <Link to='/all-products' className='btn btn-outline-main pill'>
          Browse products
        </Link>
      </header>

      <section className='compare-page__summary' aria-labelledby='ai-summary-title'>
        <div className='compare-page__summary-header'>
          <div>
            <h2 id='ai-summary-title' className='h4 mb-1'>
              AI comparison guide
            </h2>
            <p className='compare-page__summary-note mb-0'>
              Generated only from the product details and aggregate ratings
              shown here. It can miss context; check the specifications before
              buying.
            </p>
          </div>
          <label className='compare-page__language'>
            Summary language
            <select
              className='form-select form-select-sm'
              value={language}
              onChange={(event) => setLanguage(event.target.value)}
            >
              <option value='en'>English</option>
              <option value='bn'>বাংলা</option>
            </select>
          </label>
        </div>

        {summaryLoading && (
          <p className='mt-3 mb-0' role='status'>
            Preparing a catalog-grounded summary...
          </p>
        )}
        {summaryError && (
          <div className='compare-page__summary-error mt-3' role='status'>
            <p className='mb-2'>{summaryError}</p>
            <button
              type='button'
              className='btn btn-outline-main btn-sm pill'
              onClick={() => setSummaryAttempt((attempt) => attempt + 1)}
            >
              Try AI summary again
            </button>
          </div>
        )}
        {summary && (
          <div className='mt-3'>
            <p>{summary.overview}</p>
            <div className='compare-page__summary-cards'>
              {summary.products.map((item) => {
                const product = products.find(
                  (entry) => entry.id === item.id
                );
                return (
                  <article className='compare-page__summary-card' key={item.id}>
                    <h3>{product?.title || "Compared product"}</h3>
                    <strong>Good points</strong>
                    <ul>
                      {item.pros.map((point, index) => (
                        <li className='is-pro' key={`pro-${index}`}>
                          {point}
                        </li>
                      ))}
                    </ul>
                    <strong>Limitations / not listed</strong>
                    <ul>
                      {item.cons.map((point, index) => (
                        <li className='is-con' key={`con-${index}`}>
                          {point}
                        </li>
                      ))}
                    </ul>
                    <p className='mb-0'>
                      <strong>Best suited for:</strong> {item.best_for}
                    </p>
                  </article>
                );
              })}
            </div>
            <h3 className='h6'>Key differences</h3>
            <ul>
              {summary.key_differences.map((difference, index) => (
                <li key={`difference-${index}`}>{difference}</li>
              ))}
            </ul>
            <p className='mb-1'>
              <strong>Summary:</strong> {summary.verdict}
            </p>
            <span className='compare-page__summary-note'>
              {summary.cached
                ? "This summary was reused from a recent cached comparison."
                : "This summary was generated for this comparison and may be cached for later."}
            </span>
          </div>
        )}
      </section>

      <div className='compare-page__filters'>
        <label className='form-check form-switch mb-0'>
          <input
            className='form-check-input'
            type='checkbox'
            checked={differenceOnly}
            onChange={(event) => setDifferenceOnly(event.target.checked)}
          />
          <span className='form-check-label'>Show differences only</span>
        </label>
      </div>

      <section className='compare-page__table-wrap'>
        <table className='table compare-page__table'>
          <thead>
            <tr>
              <th scope='col'>Product</th>
              {products.map((product) => (
                <th scope='col' key={product.id}>
                  <div className='compare-page__product-heading'>
                    <img
                      src={resolveFileUrl(product.image)}
                      alt={product.title}
                    />
                    <div className='compare-page__product-badges'>
                      {badges.lowest_price === product.id && (
                        <span className='compare-page__badge'>
                          Lowest price
                        </span>
                      )}
                      {badges.top_rated === product.id && (
                        <span className='compare-page__badge'>Top rated</span>
                      )}
                    </div>
                    <Link
                      to={`/product-details?product_id=${product.id}`}
                      title={product.title}
                    >
                      {product.title}
                    </Link>
                    <div className='compare-page__product-actions'>
                      {product.stock < 1 ? (
                        <button
                          type='button'
                          className='btn btn-main btn-sm'
                          disabled
                        >
                          Out of stock
                        </button>
                      ) : product.hasOptions ? (
                        <Link
                          className='btn btn-main btn-sm'
                          to={`/product-details?product_id=${product.id}`}
                        >
                          Choose options
                        </Link>
                      ) : (
                        <button
                          type='button'
                          className='btn btn-main btn-sm'
                          disabled={createCartLoading}
                          onClick={() => addSimpleProductToCart(product)}
                        >
                          Add to cart
                        </button>
                      )}
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope='row'>Price</th>
              {products.map((product) => (
                <td key={product.id}>
                  <strong>{formatPrice(product.price)}</strong>
                  {product.isDiscount &&
                    product.originalPrice > product.price && (
                      <span className='compare-page__old-price'>
                        {formatPrice(product.originalPrice)}
                      </span>
                    )}
                </td>
              ))}
            </tr>
            <tr>
              <th scope='row'>Rating</th>
              {products.map((product) => (
                <td key={product.id}>
                  {product.ratingAvg === null
                    ? "No ratings yet"
                    : `${product.ratingAvg} / 5 (${product.ratingCount} reviews)`}
                </td>
              ))}
            </tr>
            <tr>
              <th scope='row'>Availability</th>
              {products.map((product) => (
                <td key={product.id}>
                  {product.stock > 0
                    ? `In stock (${product.stock})`
                    : "Out of stock"}
                </td>
              ))}
            </tr>
            <tr>
              <th scope='row'>Brand</th>
              {products.map((product) => (
                <td key={product.id}>{product.brandName || "Not listed"}</td>
              ))}
            </tr>
            <tr>
              <th scope='row'>Description</th>
              {products.map((product) => (
                <td key={product.id}>
                  {product.description || "Not listed"}
                </td>
              ))}
            </tr>
            {visibleRows.map((row) => (
              <tr
                key={row.label}
                className={row.differs ? "is-different" : ""}
              >
                <th scope='row'>{row.label}</th>
                {row.values.map((value, index) => (
                  <td key={`${products[index].id}-${row.label}`}>
                    {value || "Not listed"}
                  </td>
                ))}
              </tr>
            ))}
            {differenceOnly && visibleRows.length === 0 && (
              <tr>
                <td colSpan={products.length + 1}>
                  No specification differences were found in the listed data.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
      </main>
    </ComparePageLayout>
  );
};

const ComparePageLayout = ({ children }) => (
  <>
    <Preloader />
    <HeaderOne />
    {children}
    <FooterOne />
  </>
);

export default ComparePage;
