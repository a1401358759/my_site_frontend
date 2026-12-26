import { useEffect, useRef, useState } from 'react';

function SelectMenu({ value, options, onChange, ariaLabel, className = '' }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const selected = options.find((item) => String(item.value) === String(value)) || options[0];

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const onDocumentClick = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const onDocumentKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocumentClick);
    document.addEventListener('keydown', onDocumentKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocumentClick);
      document.removeEventListener('keydown', onDocumentKeyDown);
    };
  }, [open]);

  const onSelect = (nextValue) => {
    onChange(nextValue);
    setOpen(false);
  };

  return (
    <div className={`select-menu ${className}`.trim()} ref={rootRef}>
      <button
        type="button"
        className={`select-menu__button ${open ? 'is-open' : ''}`.trim()}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="select-menu__value">{selected ? selected.label : ''}</span>
        <span className="select-menu__arrow" aria-hidden="true">
          ▾
        </span>
      </button>

      {open && (
        <ul className="select-menu__panel" role="listbox" aria-label={ariaLabel}>
          {options.map((item) => {
            const active = String(item.value) === String(value);
            return (
              <li key={item.value === '' ? '__empty__' : item.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  className={`select-menu__option ${active ? 'is-selected' : ''}`.trim()}
                  onClick={() => onSelect(item.value)}
                >
                  <span className="select-menu__check" aria-hidden="true">
                    {active ? '✓' : ''}
                  </span>
                  <span>{item.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default SelectMenu;
