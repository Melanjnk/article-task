import type { LinkType } from "@/domain/article";

export function classifyLink(url: string, clientDomain: string): LinkType {
  if (!url || url.trim() === "" || url === "#") {
    return "external";
  }

  if (/drive\.google\.com/i.test(url)) {
    return "image";
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return "external";
  }

  const hostname = parsed.hostname.replace(/^www\./, "").toLowerCase();
  const domain = clientDomain.replace(/^www\./, "").toLowerCase();

  if (hostname !== domain) {
    return "external";
  }

  const path = parsed.pathname.replace(/\/+$/, "") || "/";

  if (path === "/" || path === "") {
    return "homepage";
  }

  if (path.startsWith("/products/")) {
    return "product";
  }

  if (path.startsWith("/collections/")) {
    return "collection";
  }

  return "internal";
}
