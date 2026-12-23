import { Link } from "react-router-dom";
import { resolveFileUrl } from "../helper/config";
import compareStore from "../store/compareStore";
import "./Compare.css";

const CompareBar = () => {
  const items = compareStore((state) => state.items);
  const remove = compareStore((state) => state.remove);
  const clear = compareStore((state) => state.clear);

  if (!items.length) {
    return null;
  }

  const comparisonUrl = `/compare?ids=${encodeURIComponent(
    items.map((item) => item.id).join(",")
  )}`;

  return (
    <aside className='compare-bar' aria-label='Selected products to compare'>
      <div className='compare-bar__products'>
        <strong className='compare-bar__count'>
          Compare ({items.length}/3)
        </strong>
        {items.map((item) => (
          <div className='compare-bar__item' key={item.id}>
            <img src={resolveFileUrl(item.image)} alt='' />
            <span title={item.title}>{item.title}</span>
            <button
              type='button'
              aria-label={`Remove ${item.title || "product"} from comparison`}
              onClick={() => remove(item.id)}
            >
              ×
            </button>
          </div>
        ))}
      </div>
      <div className='compare-bar__actions'>
        <button type='button' className='compare-bar__clear' onClick={clear}>
          Clear
        </button>
        {items.length < 2 ? (
          <button type='button' className='compare-bar__submit' disabled>
            Add one more
          </button>
        ) : (
          <Link className='compare-bar__submit' to={comparisonUrl}>
            Compare now
          </Link>
        )}
      </div>
    </aside>
  );
};

export default CompareBar;
