const ORIGIN = "https://qoj.ac";
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36";
const HOST_RE = /(?:https?:)?\/\/(?:[a-z0-9-]+\.)*qoj\.ac/gi;
const CF_COOKIE = /^(cf_clearance|_cfuvid|__cf_bm|__cfwaitingroom|cf_chl_)/i;
const HOP = ["host", "cf-connecting-ip", "cf-ipcountry", "cf-ray", "cf-visitor", "x-forwarded-for", "x-real-ip"];

const keep = (c) => !CF_COOKIE.test(c.trim().split("=")[0]);

export default {
  async fetch(request) {
    const { pathname, search } = new URL(request.url);

    const headers = new Headers(request.headers);
    HOP.forEach((h) => headers.delete(h));

    const cookie = (request.headers.get("cookie") || "").split(";").map((c) => c.trim()).filter(Boolean).filter(keep);
    if (cookie.length) headers.set("cookie", cookie.join("; "));
    else headers.delete("cookie");

    if (!headers.get("user-agent")?.includes("Mozilla/5.0")) headers.set("user-agent", UA);
    headers.set("accept-encoding", "identity");
    headers.set("origin", ORIGIN);
    const referer = headers.get("referer");
    if (referer) headers.set("referer", referer.replace(HOST_RE, ORIGIN));

    const upstream = await fetch(ORIGIN + pathname + search, {
      method: request.method,
      headers,
      body: request.method === "GET" || request.method === "HEAD" ? undefined : request.body,
      redirect: "manual",
    });

    const out = new Headers(upstream.headers);
    out.delete("content-encoding");
    out.delete("content-length");

    const location = out.get("location");
    if (location) out.set("location", location.replace(HOST_RE, ""));

    out.delete("set-cookie");
    for (const c of upstream.headers.getSetCookie?.() ?? []) if (keep(c)) out.append("set-cookie", c);

    const isHtml = (out.get("content-type") || "").includes("text/html");
    const body = isHtml
      ? (await upstream.text()).replace(HOST_RE, "")
      : request.method === "HEAD"
        ? null
        : upstream.body;

    return new Response(body, { status: upstream.status, statusText: upstream.statusText, headers: out });
  },
};
