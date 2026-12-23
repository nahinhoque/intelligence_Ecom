import compareStore from "../store/compareStore";
import { ErrorToast } from "../helper/helper";

const CompareButton = ({ product, className = "" }) => {
  const items = compareStore((state) => state.items);
  const add = compareStore((state) => state.add);
  const remove = compareStore((state) => state.remove);
  const productId = String(product?._id || "");
  const isSelected = items.some((item) => item.id === productId.toLowerCase());

  const toggleProduct = () => {
    if (isSelected) {
      remove(productId.toLowerCase());
      return;
    }

    const result = add(product);
    if (result.ok) {
      return;
    }

    const messages = {
      already: "This product is already in your comparison.",
      full: "Compare up to three products at a time.",
      category: "Choose products from the same category.",
      invalid: "This product cannot be added to comparison.",
    };
    ErrorToast(messages[result.reason] || "Could not add this product.");
  };

  return (
    <button
      type='button'
      className={`compare-button ${isSelected ? "is-selected" : ""} ${className}`.trim()}
      aria-pressed={isSelected}
      onClick={toggleProduct}
    >
      {isSelected ? "✓ Comparing" : "Compare"}
    </button>
  );
};

export default CompareButton;
