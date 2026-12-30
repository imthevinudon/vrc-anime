function authorized(request, env) {
  const h = request.headers.get("Authorization") || "";
  return !!env.ADMIN_PASSWORD && h === `Bearer ${env.ADMIN_PASSWORD}`;
}
export async function onRequestGet({ request, env }) {
  const isAdmin = authorized(request, env);
  const listed = await env.VIDEOS.list({ limit: 500 });
  const items = listed.objects.map(o => ({ id:o.key, ...(o.customMetadata || {}) }));
  return Response.json(isAdmin ? items : items.filter(x => x.published === "true").map(({published,...x})=>x));
}
