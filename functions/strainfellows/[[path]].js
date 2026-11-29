const mount = "/strainfellows/";
const source = "https://raw.githubusercontent.com/djrozzo-glitch/strain-fellows/main/";
const entryFiles = new Set(["index.html", "style.css", "game.js", "audio.js", "achievements.js"]);
const runtimeAsset = /^assets\/(?:brand|collectibles|hero|platforms|environment\/(?:composed|lounge))\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.(?:png|webp)$/;

export async function onRequest({ request }) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  }

  const url = new URL(request.url);
  if (url.pathname === "/strainfellows") {
    url.pathname = mount;
    return Response.redirect(url, 308);
  }
  if (!url.pathname.startsWith(mount)) return new Response("Not found", { status: 404 });

  const path = url.pathname.slice(mount.length);
  if (path && !entryFiles.has(path) && !runtimeAsset.test(path)) {
    return new Response("Not found", { status: 404 });
  }

  const file = path || "index.html";
  const upstream = new URL(file, source);
  upstream.search = url.search;
  const headers = new Headers();
  for (const name of ["If-None-Match", "If-Modified-Since"]) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }

  let response;
  try {
    response = await fetch(upstream, { method: request.method, headers, redirect: "error" });
  } catch {
    return new Response("Game temporarily unavailable. Please try again.", {
      status: 502,
      headers: { "Cache-Control": "no-store" }
    });
  }

  const responseHeaders = new Headers({ "X-Content-Type-Options": "nosniff" });
  for (const name of ["ETag", "Last-Modified", "Cache-Control"]) {
    const value = response.headers.get(name);
    if (value !== null) responseHeaders.set(name, value);
  }
  const types = {
    html: "text/html; charset=utf-8",
    css: "text/css; charset=utf-8",
    js: "text/javascript; charset=utf-8",
    png: "image/png",
    webp: "image/webp"
  };
  if (response.ok) responseHeaders.set("Content-Type", types[file.split(".").at(-1)]);
  if (file === "index.html") responseHeaders.set("Cache-Control", "no-cache");
  return new Response(response.body, { status: response.status, headers: responseHeaders });
}
