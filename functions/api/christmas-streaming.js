const catalog={"friends":{"title":"Friends","year":1994},"the-office":{"title":"The Office","year":2005},"himym":{"title":"How I Met Your Mother","year":2005},"big-bang":{"title":"The Big Bang Theory","year":2007},"modern-family":{"title":"Modern Family","year":2009},"brooklyn99":{"title":"Brooklyn Nine-Nine","year":2013},"simpsons":{"title":"The Simpsons","year":1989},"community":{"title":"Community","year":2009},"new-girl":{"title":"New Girl","year":2011},"parks-rec":{"title":"Parks and Recreation","year":2009},"30rock":{"title":"30 Rock","year":2006},"seinfeld":{"title":"Seinfeld","year":1989},"schitts-creek":{"title":"Schitt’s Creek","year":2015},"ted-lasso":{"title":"Ted Lasso","year":2020},"doctor-who":{"title":"Doctor Who","year":2005},"futurama":{"title":"Futurama","year":1999},"bob-burgers":{"title":"Bob’s Burgers","year":2011},"always-sunny":{"title":"It’s Always Sunny in Philadelphia","year":2005},"south-park":{"title":"South Park","year":1997},"scrubs":{"title":"Scrubs","year":2001},"frasier":{"title":"Frasier","year":1993},"lilo-stitch":{"title":"Lilo & Stitch: The Series","year":2003},"kim-possible":{"title":"Kim Possible","year":2002},"phineas-ferb":{"title":"Phineas and Ferb","year":2007},"ducktales":{"title":"DuckTales","year":2017},"big-hero-6":{"title":"Big Hero 6: The Series","year":2017}};
export async function onRequestGet({request,env,waitUntil}){
 const u=new URL(request.url),id=u.searchParams.get('show'),region=u.searchParams.get('region')||'NL';
 const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':status===200?'public, max-age=3600':'no-store'}});
 if(!Object.hasOwn(catalog,id)||!['NL','GB','US'].includes(region))return reply({error:'Invalid selection'},400);
 if(!env.WATCHMODE_API_KEY)return reply({error:'Streaming service not configured'},503);
 const cache=caches.default,key=new Request(u.origin+'/api/christmas-streaming?show='+id+'&region='+region);
 const hit=await cache.match(new Request(key.url+'&v=2'));if(hit)return hit;
 const api=async(path,params)=>{const url=new URL('https://api.watchmode.com/v1/'+path);url.search=new URLSearchParams(params);const r=await fetch(url,{headers:{'X-API-Key':env.WATCHMODE_API_KEY}});if(!r.ok)throw Error('Watchmode HTTP '+r.status);return r.json()};
 try{
 const s=catalog[id],found=await api('search/',{search_field:'name',search_value:s.title,types:'tv_series,tv_miniseries'});
 const norm=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const match=(found.title_results||[]).find(x=>norm(x.name)===norm(s.title)&&Number(x.year)===s.year);
 if(!match)return reply({episodes:[],message:'No matching series'});
 const titleRaw=await api('title/'+match.id+'/sources/',{regions:region});
 const titleSources=(Array.isArray(titleRaw)?titleRaw:[]).filter(x=>!x.region||x.region===region).map(x=>({name:x.name,type:x.type,url:x.web_url,source:x.source_id})).filter(x=>typeof x.url==='string'&&x.url.startsWith('https://'));
 const raw=await api('title/'+match.id+'/episodes/',{regions:region}).catch(()=>[]);
 const episodes=(Array.isArray(raw)?raw:raw.episodes||[]).map(e=>({season:e.season_number,episode:e.episode_number,title:e.title||e.name,sources:(e.sources||[]).filter(x=>!x.region||x.region===region).map(x=>({name:x.name,type:x.type,url:x.web_url,source:x.source_id})).filter(x=>typeof x.url==='string'&&x.url.startsWith('https://'))}));
 const response=Response.json({episodes,titleSources},{headers:{'Cache-Control':'public, max-age=86400'}});waitUntil(cache.put(new Request(key.url+'&v=2'),response.clone()));return response;
 }catch(e){return reply({error:/^Watchmode HTTP \d+$/.test(e.message)?e.message:'Streaming availability temporarily unavailable'},502)}
}