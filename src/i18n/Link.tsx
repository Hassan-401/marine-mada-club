"use client";

import NextLink from "next/link";
import type { ComponentProps } from "react";
import { useHref } from "./client";

/** next/link that prefixes app paths with the active language ("/en/..."). */
export default function Link({ href, ...rest }: Omit<ComponentProps<typeof NextLink>, "href"> & { href: string }) {
  const h = useHref();
  return <NextLink href={h(href)} {...rest} />;
}
