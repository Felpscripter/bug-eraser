export function Logo() {
  return (
    <svg className="logo" viewBox="0 0 48 48" aria-hidden="true">
      <rect x="2" y="2" width="44" height="44" rx="11" className="logo-bg" />
      <path d="M19.5 13.5 16 9M28.5 13.5 32 9" className="logo-stroke" />
      <circle cx="15.6" cy="8.6" r="1.7" className="logo-mark" />
      <circle cx="32.4" cy="8.6" r="1.7" className="logo-mark" />
      <path d="M16.5 23 10.5 20.5M15.8 28.5h-6M16.8 34l-5.5 3M31.5 23l6-2.5M32.2 28.5h6M31.2 34l5.5 3" className="logo-stroke" />
      <circle cx="24" cy="15.5" r="4.4" className="logo-mark" />
      <ellipse cx="24" cy="28.5" rx="8.6" ry="10" className="logo-mark" />
      <circle cx="22.4" cy="15" r="1" className="logo-detail" />
      <circle cx="25.6" cy="15" r="1" className="logo-detail" />
      <path d="m18.6 28.6 3.9 3.9 7-8.2" className="logo-check" />
    </svg>
  );
}
