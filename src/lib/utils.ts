import { type ClassValue, clsx } from "clsx";
import type { Route } from "next";
import { twMerge } from "tailwind-merge";
import { getSafeRedirectUrl } from "@/lib/redirect";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * The function `redirectAfterLogin` generates a redirect URL with the provided pathname encoded as a
 * query parameter.
 * @param {Route} callbackUrl - The `callbackUrl` parameter in the `redirectAfterLogin` function is a Route,
 * which typically represents the current path or location in a web application. It is used to
 * construct a redirect URL for the login page with a query parameter indicating the original path the
 * user was trying to access before being redirected to
 * @returns The function `redirectAfterLogin` is returning a string that represents a URL for
 * redirecting the user to the login page with the original pathname encoded as a query parameter.
 */
export function redirectAfterLogin({
  callbackUrl,
}: {
  callbackUrl: Route;
}): Route {
  const safeCallbackUrl = getSafeRedirectUrl(callbackUrl);
  return `/auth/signin?callbackUrl=${encodeURIComponent(safeCallbackUrl)}`;
}

/**
 * Parse a string or number to a number.
 * @param {string | number} value - The value to parse.
 * @param {Object} options - The options to use for parsing.
 * @param {number} options.radix - The radix to use for parsing.
 * @returns {number} The parsed number.
 */
export function parseNumber(
  value: string | number,
  options: { radix?: number } = { radix: 10 }
): number {
  if (typeof value === "number") {
    return value;
  }
  return Number.parseInt(value, options.radix);
}

/**
 * Format a date to a human-readable string
 */
export function formatDate(date: Date | string): string {
  const dateObj = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(dateObj);
}
