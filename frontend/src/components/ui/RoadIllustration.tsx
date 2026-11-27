/** Decorative street-grid schematic, not a live map or detection visualization. */
export function RoadIllustration() {
  return (
    <svg
      className="road-illustration"
      viewBox="0 0 530 350"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse">
          <path d="M28 0H0V28" stroke="#7a9dd0" strokeOpacity=".11" />
        </pattern>
        <linearGradient
          id="road"
          x1="100"
          y1="320"
          x2="430"
          y2="10"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#3c82f6" stopOpacity=".05" />
          <stop offset=".5" stopColor="#5795f6" stopOpacity=".7" />
          <stop offset="1" stopColor="#3c82f6" stopOpacity=".15" />
        </linearGradient>
      </defs>
      <rect width="530" height="350" fill="url(#grid)" />
      <g transform="translate(25 2) rotate(-27 250 175)">
        <g
          fill="#35547c"
          fillOpacity=".18"
          stroke="#7896bd"
          strokeOpacity=".16"
        >
          <rect x="65" y="38" width="82" height="64" rx="6" />
          <rect x="65" y="122" width="82" height="94" rx="6" />
          <rect x="173" y="38" width="68" height="64" rx="6" />
          <rect x="173" y="122" width="68" height="94" rx="6" />
          <rect x="300" y="38" width="96" height="64" rx="6" />
          <rect x="300" y="122" width="96" height="94" rx="6" />
          <rect x="65" y="270" width="176" height="68" rx="6" />
          <rect x="300" y="270" width="96" height="68" rx="6" />
        </g>
        <path d="M270-20v380M30 242h420" stroke="#284669" strokeWidth="35" />
        <path
          d="M270-20v380M30 242h420"
          stroke="#7690af"
          strokeOpacity=".35"
          strokeWidth="1.5"
          strokeDasharray="7 9"
        />
        <path
          d="M270 350V175q0-14 14-14h150"
          stroke="url(#road)"
          strokeWidth="38"
        />
        <path
          d="M270 350V175q0-14 14-14h150"
          stroke="#79aaff"
          strokeWidth="2"
        />
        <circle
          cx="270"
          cy="242"
          r="27"
          fill="#3d83f6"
          fillOpacity=".1"
          stroke="#6a9ff5"
          strokeOpacity=".3"
        />
        <circle
          cx="270"
          cy="242"
          r="14"
          fill="#3d83f6"
          fillOpacity=".2"
          stroke="#8eb8ff"
        />
        <circle cx="270" cy="242" r="4" fill="#d3e3ff" />
        <circle
          cx="375"
          cy="161"
          r="7"
          fill="#6a9ff5"
          stroke="#b6d1ff"
          strokeWidth="2"
        />
      </g>
    </svg>
  );
}
