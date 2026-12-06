import { notFound } from "next/navigation";

/** Unmatched URLs inside a language fall through to [lang]/not-found.tsx. */
export default function CatchAll() {
  notFound();
}
