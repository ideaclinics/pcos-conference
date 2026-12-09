import { onRequestPost, onRequestOptions } from "./register.js";
import { onExport } from "./export.js";
import { handleLive } from "./live.js";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const host = url.hostname;

    // join.ideaclinics.com: partner invitation form. Hidden from search engines.
    if (host.startsWith("join.")) {
      if (url.pathname === "/robots.txt")
        return new Response("User-agent: *\nDisallow: /\n", { headers: { "Content-Type": "text/plain" } });
      if (url.pathname === "/api/register") {
        if (request.method === "POST") return onRequestPost({ request, env, ctx });
        if (request.method === "OPTIONS") return onRequestOptions();
        return new Response("Method not allowed", { status: 405 });
      }
      const path = url.pathname === "/" ? "/join/" : url.pathname;
      if (path !== "/join/" && path !== "/idea-logo.png") return Response.redirect(url.origin + "/", 302);
      const res = await env.ASSETS.fetch(new Request(url.origin + path, request));
      const out = new Response(res.body, res);
      out.headers.set("X-Robots-Tag", "noindex, nofollow");
      return out;
    }

    // pmos. and foot. events are over: send visitors to the main site (API stays up for the Sheets sync).
    if ((host.startsWith("pmos.") || host.startsWith("foot.")) && !url.pathname.startsWith("/api/"))
      return Response.redirect("https://ideaclinics.com/", 301);

    if (url.pathname === "/api/register") {
      if (request.method === "POST") return onRequestPost({ request, env, ctx });
      if (request.method === "OPTIONS") return onRequestOptions();
      return new Response("Method not allowed", { status: 405 });
    }

    if (url.pathname === "/api/export" && request.method === "GET") return onExport({ request, env });

    const live = await handleLive(request, env, ctx, url);
    if (live) return live;

    // The old public webinar pages now live on the main page. Temporary redirects (302).
    const LIVE_URL = "https://pmos.ideaclinics.com/";
    if (url.hostname.startsWith("foot.")) return Response.redirect(LIVE_URL, 302);
    if (url.pathname === "/webinar.html" || url.pathname === "/webinar") return Response.redirect(LIVE_URL, 302);

    // One link per webinar for the moderator and the stage screen. /operator and /stage alone show both.
    const m = url.pathname.match(/^\/(operator|stage)\/(pmos|diabetes)\/?$/);
    if (m) return env.ASSETS.fetch(new Request(url.origin + "/" + m[1], request));

    return env.ASSETS.fetch(request);
  },
};
