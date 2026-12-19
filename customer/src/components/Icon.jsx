/** Renders a Material Symbols Outlined icon with consistent sizing and alignment. */
export default function Icon({ name, className = '' }) {
  return (
    <span className={`material-symbols-outlined select-none ${className}`} aria-hidden="true">
      {name}
    </span>
  );
}
