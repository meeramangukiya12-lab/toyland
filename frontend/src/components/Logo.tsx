import Link from "next/link";

const LETTERS: [string, string][] = [
  ["T", "#FF5C8A"],
  ["o", "#F5A300"],
  ["y", "#2AA9EC"],
  ["L", "#1FBF9F"],
  ["a", "#7C5CFF"],
  ["n", "#FF7A3D"],
  ["d", "#FF5C8A"],
];

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className={`logo${light ? " logo-light" : ""}`} aria-label="ToyLand home">
      <span className="logo-badge" aria-hidden>
        🧸
      </span>
      <span className="logo-word" aria-hidden>
        {LETTERS.map(([letter, color], i) => (
          <span key={i} style={{ color }}>
            {letter}
          </span>
        ))}
      </span>
    </Link>
  );
}
