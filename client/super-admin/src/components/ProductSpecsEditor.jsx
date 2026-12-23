const SPEC_TEMPLATES = [
  {
    match: /guitar|bass/,
    label: "Guitar / bass",
    keys: [
      "Body type",
      "Top wood",
      "Back and sides",
      "Neck wood",
      "Strings",
      "Scale length",
      "Pickup",
    ],
  },
  {
    match: /keyboard|piano/,
    label: "Keyboard",
    keys: [
      "Number of keys",
      "Touch response",
      "Polyphony",
      "Voices",
      "Speakers",
      "Connectivity",
    ],
  },
  {
    match: /drum|percussion/,
    label: "Drums / percussion",
    keys: ["Pieces", "Shell material", "Drum sizes", "Heads", "Hardware"],
  },
  {
    match: /microphone|mic/,
    label: "Microphone",
    keys: ["Type", "Polar pattern", "Frequency response", "Connection"],
  },
];

const MAX_SPECS = 30;

const ProductSpecsEditor = ({ specs = [], categoryName = "", onChange }) => {
  const template = SPEC_TEMPLATES.find((item) =>
    item.match.test(categoryName)
  );

  const updateSpec = (index, field, value) => {
    onChange(
      specs.map((spec, specIndex) =>
        specIndex === index ? { ...spec, [field]: value } : spec
      )
    );
  };

  const addTemplate = () => {
    if (!template) {
      return;
    }
    const existingKeys = new Set(
      specs.map((spec) => String(spec.key || "").trim().toLowerCase())
    );
    const missingSpecs = template.keys
      .filter((key) => !existingKeys.has(key.toLowerCase()))
      .map((key) => ({ key, value: "", unit: "" }));
    onChange([...specs, ...missingSpecs].slice(0, MAX_SPECS));
  };

  return (
    <div className='col-12'>
      <div className='d-flex flex-wrap justify-content-between align-items-end gap-2'>
        <div>
          <label className='form-label mb-1 font-18 font-heading fw-600'>
            Comparison specifications
          </label>
          <small className='d-block'>
            Add verified details shoppers can compare. Leave this empty if a
            specification is unknown.
          </small>
        </div>
        <div className='d-flex gap-2'>
          {template && (
            <button
              type='button'
              className='btn btn-outline-main btn-sm'
              onClick={addTemplate}
              disabled={specs.length >= MAX_SPECS}
            >
              Add {template.label} template
            </button>
          )}
          <button
            type='button'
            className='btn btn-outline-secondary btn-sm'
            onClick={() =>
              onChange([...specs, { key: "", value: "", unit: "" }])
            }
            disabled={specs.length >= MAX_SPECS}
          >
            Add specification
          </button>
        </div>
      </div>

      {specs.length > 0 && (
        <div className='d-grid gap-2 mt-3'>
          {specs.map((spec, index) => (
            <div className='row g-2 align-items-end' key={`spec-${index}`}>
              <div className='col-md-4'>
                <label
                  className='form-label mb-1'
                  htmlFor={`product-spec-key-${index}`}
                >
                  Name
                </label>
                <input
                  id={`product-spec-key-${index}`}
                  className='common-input border'
                  value={spec.key || ""}
                  maxLength={60}
                  placeholder='e.g. Body type'
                  onChange={(event) =>
                    updateSpec(index, "key", event.target.value)
                  }
                />
              </div>
              <div className='col-md-5'>
                <label
                  className='form-label mb-1'
                  htmlFor={`product-spec-value-${index}`}
                >
                  Value
                </label>
                <input
                  id={`product-spec-value-${index}`}
                  className='common-input border'
                  value={spec.value || ""}
                  maxLength={200}
                  placeholder='e.g. Dreadnought'
                  onChange={(event) =>
                    updateSpec(index, "value", event.target.value)
                  }
                />
              </div>
              <div className='col-md-2'>
                <label
                  className='form-label mb-1'
                  htmlFor={`product-spec-unit-${index}`}
                >
                  Unit
                </label>
                <input
                  id={`product-spec-unit-${index}`}
                  className='common-input border'
                  value={spec.unit || ""}
                  maxLength={20}
                  placeholder='e.g. mm'
                  onChange={(event) =>
                    updateSpec(index, "unit", event.target.value)
                  }
                />
              </div>
              <div className='col-md-1'>
                <button
                  type='button'
                  className='btn btn-outline-danger w-100'
                  aria-label={`Remove specification ${spec.key || index + 1}`}
                  onClick={() =>
                    onChange(specs.filter((_, specIndex) => specIndex !== index))
                  }
                >
                  ×
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductSpecsEditor;
