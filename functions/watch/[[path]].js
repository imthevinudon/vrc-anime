export async function onRequest({ params, env, request }) {
  const key = params.path;
  if (!key || key.includes("..") || key.includes("/")) return new Response("Not found",{status:404});
  const obj = await env.VIDEOS.get(key, request.headers.has("Range") ? {range:request.headers.get("Range")} : {});
  if (!obj) return new Response("Not found",{status:404});
  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("Accept-Ranges","bytes");
  headers.set("Cache-Control","public, max-age=3600");
  headers.set("X-Content-Type-Options","nosniff");
  const status = obj.range ? 206 : 200;
  if (obj.range) {
    const r=obj.range; headers.set("Content-Range",`bytes ${r.offset}-${r.offset+r.length-1}/${obj.size}`);
  }
  headers.set("Content-Length",String(obj.range ? obj.range.length : obj.size));
  return new Response(obj.body,{status,headers});
}
