function authorized(request, env) {
  const h = request.headers.get("Authorization") || "";
  return !!env.ADMIN_PASSWORD && h === `Bearer ${env.ADMIN_PASSWORD}`;
}
export async function onRequestPost({ request, env }) {
  if (!authorized(request, env)) return Response.json({error:"Unauthorized"},{status:401});
  const ct = request.headers.get("content-type") || "";
  if (!ct.includes("multipart/form-data")) return Response.json({error:"Expected multipart form data"},{status:415});
  const form = await request.formData();
  const file = form.get("video");
  if (!(file instanceof File) || !file.size) return Response.json({error:"Choose a video file"},{status:400});
  if (file.size > 100 * 1024 * 1024) return Response.json({error:"File exceeds 100 MB starter limit. Use resumable uploads for larger videos."},{status:413});
  if (!["video/mp4","video/webm","video/quicktime"].includes(file.type)) return Response.json({error:"Only MP4, WebM or MOV video files are accepted."},{status:415});
  const anime = String(form.get("anime")||"").trim();
  const title = String(form.get("title")||"").trim();
  const season = String(form.get("season")||"1");
  const episode = String(form.get("episode")||"1");
  if (!anime || !title || !/^\d+$/.test(season) || !/^\d+$/.test(episode)) return Response.json({error:"Anime, episode title, season and episode number are required."},{status:400});
  const id = crypto.randomUUID();
  const ext = file.type==="video/webm"?"webm":file.type==="video/quicktime"?"mov":"mp4";
  const key = `${id}.${ext}`;
  const metadata = {
    anime: anime.slice(0,120), title:title.slice(0,160), genre:String(form.get("genre")||"").slice(0,80),
    description:String(form.get("description")||"").slice(0,1200), poster:String(form.get("poster")||"").slice(0,1000),
    season, episode, published:"true", mime:file.type, uploadedAt:new Date().toISOString()
  };
  await env.VIDEOS.put(key, file.stream(), { httpMetadata:{contentType:file.type,cacheControl:"public, max-age=3600"}, customMetadata:metadata });
  return Response.json({ok:true,id:key});
}
