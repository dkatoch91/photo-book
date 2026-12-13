type PageNavProps = {
  label: string;
  onPrevious: (() => void) | null;
  onNext: (() => void) | null;
};

function Chevron({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d={direction === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PageNav({ label, onPrevious, onNext }: PageNavProps) {
  return (
    <nav className="page-nav" aria-label="Book pages">
      <button
        type="button"
        className="icon-button"
        onClick={onPrevious ?? undefined}
        disabled={!onPrevious}
        aria-label="Previous pages"
      >
        <Chevron direction="left" />
      </button>
      <span className="page-nav-label" aria-live="polite">
        {label}
      </span>
      <button type="button" className="icon-button" onClick={onNext ?? undefined} disabled={!onNext} aria-label="Next pages">
        <Chevron direction="right" />
      </button>
    </nav>
  );
}

export default PageNav;
