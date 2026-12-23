import { useEffect, useRef, useState } from "react";
import { FaComments, FaPaperPlane, FaRobot, FaTimes } from "react-icons/fa";
import { Link, useNavigate } from "react-router-dom";
import { resolveFileUrl } from "../helper/config";
import cartStore from "../store/cartStore";
import advisorStore from "../store/advisorStore";
import "./AdvisorChat.css";

const STARTER_QUESTIONS = [
  "A beginner guitar under 15,000 BDT",
  "Help me choose an instrument for a child",
  "What should I consider when buying a keyboard?",
];

const formatPrice = (price) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(Number(price) || 0);

const shouldShowFollowUp = (message) =>
  Boolean(
    message.followUp &&
    !message.content
      .toLocaleLowerCase()
      .includes(message.followUp.trim().toLocaleLowerCase())
  );

const AdvisorChat = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const messagesEndRef = useRef(null);
  const navigate = useNavigate();
  const { messages, loading, error, sendMessage, resetConversation } =
    advisorStore();
  const { createCartLoading, createCartRequest, allCartRequest } = cartStore();

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [isOpen, messages, loading, error]);

  const submitMessage = async (value = draft) => {
    const message = value.trim();
    if (!message || loading) {
      return;
    }

    setDraft("");
    await sendMessage(message);
  };

  const addSimpleProductToCart = async (product) => {
    const result = await createCartRequest({
      product_id: product._id,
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

  return (
    <div className='advisor-chat'>
      {isOpen && (
        <section
          className='advisor-chat__panel'
          aria-label='Instrument advisor chat'
          aria-live='polite'
        >
          <header className='advisor-chat__header'>
            <div className='advisor-chat__title'>
              <span className='advisor-chat__avatar' aria-hidden='true'>
                <FaRobot />
              </span>
              <div>
                <strong>Instrument advisor</strong>
                <span>AI guidance · shop catalog matches</span>
              </div>
            </div>
            <div className='advisor-chat__header-actions'>
              <button
                type='button'
                className='advisor-chat__icon-button'
                aria-label='Start a new conversation'
                title='Start a new conversation'
                disabled={loading}
                onClick={resetConversation}
              >
                ↻
              </button>
              <button
                type='button'
                className='advisor-chat__icon-button'
                aria-label='Close advisor'
                onClick={() => setIsOpen(false)}
              >
                <FaTimes />
              </button>
            </div>
          </header>

          <div
            className='advisor-chat__messages'
            role='log'
            aria-relevant='additions'
          >
            {messages.map((message, index) => (
              <article
                className={`advisor-chat__message advisor-chat__message--${message.role}`}
                key={`${message.role}-${index}`}
              >
                <p>{message.content}</p>
                {shouldShowFollowUp(message) && (
                  <p className='advisor-chat__follow-up'>{message.followUp}</p>
                )}
                {message.products?.length > 0 && (
                  <div className='advisor-chat__products'>
                    <span className='advisor-chat__products-label'>
                      In-stock catalog matches
                    </span>
                    {message.products.map((product) => (
                      <div
                        className='advisor-chat__product'
                        key={String(product._id)}
                      >
                        <Link
                          className='advisor-chat__product-link'
                          to={`/product-details?product_id=${encodeURIComponent(product._id)}`}
                          onClick={() => setIsOpen(false)}
                        >
                          <img
                            src={resolveFileUrl(product.image)}
                            alt=''
                            loading='lazy'
                          />
                          <span>
                            <strong>{product.title}</strong>
                            <small>{formatPrice(product.price)}</small>
                          </span>
                        </Link>
                        {product.hasOptions ? (
                          <Link
                            className='advisor-chat__product-action'
                            to={`/product-details?product_id=${encodeURIComponent(product._id)}`}
                            onClick={() => setIsOpen(false)}
                          >
                            Choose options
                          </Link>
                        ) : (
                          <button
                            type='button'
                            className='advisor-chat__product-action'
                            disabled={createCartLoading}
                            onClick={() => addSimpleProductToCart(product)}
                          >
                            Add to cart
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </article>
            ))}

            {messages.length === 1 && !loading && (
              <div
                className='advisor-chat__starters'
                aria-label='Suggested questions'
              >
                {STARTER_QUESTIONS.map((question) => (
                  <button
                    type='button'
                    key={question}
                    onClick={() => submitMessage(question)}
                  >
                    {question}
                  </button>
                ))}
              </div>
            )}

            {loading && (
              <p className='advisor-chat__status' role='status'>
                Thinking and checking the catalog…
              </p>
            )}
            {error && (
              <p className='advisor-chat__error' role='alert'>
                {error}
              </p>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form
            className='advisor-chat__form'
            onSubmit={(event) => {
              event.preventDefault();
              submitMessage();
            }}
          >
            <label className='advisor-chat__sr-only' htmlFor='advisor-message'>
              Your message
            </label>
            <input
              id='advisor-message'
              value={draft}
              maxLength={300}
              onChange={(event) => setDraft(event.target.value)}
              placeholder='Ask about an instrument…'
              disabled={loading}
            />
            <button
              type='submit'
              aria-label='Send message'
              disabled={loading || !draft.trim()}
            >
              <FaPaperPlane />
            </button>
          </form>
          <p className='advisor-chat__privacy'>
            AI advice can be imperfect. Products are matched from current
            in-stock items; confirm details before ordering. Don’t share
            personal or payment information.
          </p>
        </section>
      )}

      <button
        type='button'
        className='advisor-chat__launcher'
        aria-label={
          isOpen ? "Close instrument advisor" : "Open instrument advisor"
        }
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
      >
        {isOpen ? <FaTimes /> : <FaComments />}
        <span>{isOpen ? "Close" : "Ask an advisor"}</span>
      </button>
    </div>
  );
};

export default AdvisorChat;
