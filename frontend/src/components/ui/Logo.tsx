export function Logo() {
  return (
    <span className="brand">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" fill="none">
          <path
            d="m8 26 5-20h6l5 20M16 8v4m0 4v4m0 4v2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="m5 12 2-6m18 6-2-6"
            stroke="currentColor"
            strokeWidth="1.5"
            opacity=".5"
          />
        </svg>
      </span>
      <span className="brand-text">
        RoadGuard <span>AI</span>
        <small>SMARTER STREETS. SAFER CITIES.</small>
      </span>
    </span>
  );
}
