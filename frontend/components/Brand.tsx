import Link from "next/link";
export function Mark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 36 36"
      width="32"
      height="32"
      fill="none"
    >
      <rect width="36" height="36" rx="9" fill="#204FC8" />
      <path d="m8 22 8-13h6l-8 13H8Zm7 5 8-13h6l-8 13h-6Z" fill="white" />
    </svg>
  );
}
export default function Brand() {
  return (
    <Link className="brand" href="/" aria-label="Concordat AI home">
      <Mark />
      <span>
        Concordat <b>AI</b>
      </span>
    </Link>
  );
}
