import { Link } from "@tanstack/react-router";

export function PublicBrand() {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <img src="/favicon.svg" alt="" width={36} height={36} className="size-9" />
      <span className="text-xl font-semibold tracking-tight text-foreground">MessMate</span>
    </Link>
  );
}
