import { getDomain } from "tldts";

const dnsLabel = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const loopbackHosts = ["localhost", "127.0.0.1", "[::1]"];

export function isLoopbackHost(hostname: string) {
  return loopbackHosts.includes(hostname);
}

function readWildcardUrl(value: string) {
  if (/[#\\\s]/.test(value)) return null;
  const parts = /^https?:\/\/([^/?]+)(\/[^?]*)?(\?.*)?$/i.exec(value);
  if (!parts || parts[1].includes("@")) return null;

  const url = URL.parse(value);
  const pathname = parts[2] ?? "/";
  // Both the registered prefix and the request must have unambiguous path boundaries.
  if (!url || url.pathname !== pathname || /%(?:25|2f|5c)/i.test(pathname)) return null;
  if (url.protocol === "http:" && !isLoopbackHost(url.hostname)) return null;
  return { url, authority: parts[1], query: parts[3] ?? "" };
}

function readWildcardCallback(value: string) {
  const parsed = readWildcardUrl(value);
  if (!parsed) return null;

  const { url, authority, query } = parsed;
  const wildcardHost = authority.split(".")[0].includes("*");
  const wildcardPath = url.pathname.endsWith("/*");
  const wildcardCount = Number(wildcardHost) + Number(wildcardPath);
  if (!wildcardCount || value.split("*").length !== wildcardCount + 1) return null;

  if (wildcardHost) {
    const [label, ...parents] = url.hostname.split(".");
    const domain = parents.join(".");
    // The wildcard can sit beside literal text, as in preview-*, but the whole label must stay valid DNS.
    if (url.protocol !== "https:" || !label.includes("*") || !dnsLabel.test(label.replace("*", "a")) ||
        !domain.split(".").every((label) => dnsLabel.test(label)) ||
        !getDomain(domain, { allowPrivateDomains: true, extractHostname: false })) return null;
  } else if (url.hostname.includes("*")) {
    return null;
  }

  return { url, query, wildcardHost, wildcardPath };
}

export function isWildcardCallbackUrl(value: string) {
  return readWildcardCallback(value) !== null;
}

export function validateApplicationRedirectUri(redirectUri: string, registeredUris: readonly string[], defaultResult: boolean) {
  if (redirectUri.includes("*")) return false;
  if (defaultResult) return true;
  const requested = readWildcardUrl(redirectUri);
  if (!requested) return false;

  return registeredUris.some((value) => {
    if (!value.includes("*")) return false;
    const pattern = readWildcardCallback(value);
    if (!pattern) return false;
    const { protocol, hostname, port, pathname } = requested.url;
    if (protocol !== pattern.url.protocol || port !== pattern.url.port || requested.query !== pattern.query) return false;

    if (pattern.wildcardHost) {
      const [prefix, suffix] = pattern.url.hostname.split("*");
      const label = hostname.split(".")[0];
      // The length check stops the prefix and suffix from overlapping and makes * match at least one character.
      if (hostname.length <= prefix.length + suffix.length || !hostname.startsWith(prefix) ||
          !hostname.endsWith(suffix) || !dnsLabel.test(label) ||
          hostname.slice(label.length) !== suffix.slice(suffix.indexOf("."))) return false;
    } else if (hostname !== pattern.url.hostname) {
      return false;
    }

    return pattern.wildcardPath
      ? pathname.startsWith(pattern.url.pathname.slice(0, -1))
      : pathname === pattern.url.pathname;
  });
}
