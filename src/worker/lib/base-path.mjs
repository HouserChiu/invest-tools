// Lets the whole app be mounted under a sub-path such as /tools/investment-tracker.
// Requests arrive with the prefix, are routed without it, and every
// root-relative URL the app emits gets the prefix added back.

export function normalizeBasePath(value) {
  const trimmed = String(value || "").trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

export function stripBasePath(request, basePath) {
  if (!basePath) return request;

  const url = new URL(request.url);
  if (url.pathname !== basePath && !url.pathname.startsWith(`${basePath}/`)) {
    return request;
  }

  url.pathname = url.pathname.slice(basePath.length) || "/";
  return new Request(url.toString(), request);
}

export function withBasePath(pathname, basePath) {
  if (!basePath || !pathname.startsWith("/") || pathname.startsWith("//")) {
    return pathname;
  }
  if (pathname === basePath || pathname.startsWith(`${basePath}/`)) {
    return pathname;
  }
  return `${basePath}${pathname}`;
}

class PrefixAttribute {
  constructor(attribute, basePath) {
    this.attribute = attribute;
    this.basePath = basePath;
  }

  element(element) {
    // Links marked data-site-root point at the host site, outside the app.
    if (element.hasAttribute("data-site-root")) return;
    const value = element.getAttribute(this.attribute);
    if (value) {
      element.setAttribute(this.attribute, withBasePath(value, this.basePath));
    }
  }
}

export function applyBasePath(response, basePath, requestUrl) {
  if (!basePath) return response;

  const location = response.headers.get("Location");
  if (location) {
    const target = new URL(location, requestUrl);
    if (target.origin !== new URL(requestUrl).origin) return response;

    target.pathname = withBasePath(target.pathname, basePath);
    const headers = new Headers(response.headers);
    headers.set("Location", target.toString());
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  }

  const contentType = response.headers.get("Content-Type") || "";
  if (!contentType.includes("text/html")) return response;

  return new HTMLRewriter()
    .on("html", {
      element(element) {
        element.setAttribute("data-base-path", basePath);
      },
    })
    .on("[href]", new PrefixAttribute("href", basePath))
    .on("[src]", new PrefixAttribute("src", basePath))
    .on("form[action]", new PrefixAttribute("action", basePath))
    .transform(response);
}
