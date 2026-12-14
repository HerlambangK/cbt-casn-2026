import { ValidationError } from "@/lib/utils/errors";

const DANGEROUS_SVG_TAGS =
  /<\s*(script|foreignObject|iframe|object|embed|link|meta|base)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>|<\s*(script|foreignObject|iframe|object|embed|link|meta|base)[^>]*\/?\s*>/gi;
const EVENT_HANDLER_ATTRS = /\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi;
const JAVASCRIPT_URI = /(href|xlink:href|src)\s*=\s*["']\s*(javascript|data:text\/html)[^"']*["']/gi;
const EXTERNAL_USE_REF = /<use[^>]+(href|xlink:href)\s*=\s*["']https?:\/\/[^"']*["'][^>]*\/?>/gi;

export function sanitizeSvgContent(rawSvg: string): string {
  const trimmed = rawSvg.trim();
  if (!trimmed.toLowerCase().includes("<svg")) {
    throw new ValidationError("Konten berkas bukan SVG yang valid.");
  }

  const sanitized = trimmed
    .replace(DANGEROUS_SVG_TAGS, "")
    .replace(EVENT_HANDLER_ATTRS, "")
    .replace(JAVASCRIPT_URI, "")
    .replace(EXTERNAL_USE_REF, "");

  if (!sanitized.toLowerCase().includes("<svg")) {
    throw new ValidationError("SVG tidak valid setelah sanitasi.");
  }

  return sanitized;
}
