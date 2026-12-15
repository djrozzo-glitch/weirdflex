'use strict';
const $ = s => document.querySelector(s);
const shows=window.SHOWS;
const animationIds=new Set(["simpsons","futurama","bob-burgers","south-park","lilo-stitch","kim-possible","phineas-ferb","ducktales","big-hero-6"]);
const KEYS={watched:'christmas-episodes-watched-v1',favorites:'christmas-episodes-favorites-v1'};
const read=key=>{try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}};
let watched=read(KEYS.watched),favorites=read(KEYS.favorites),activeFilter='all',activeShow=null,lastFocus=null;
const save=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
const epKey=(show,ep)=>[show.id,...ep.slice(0,3)].join(':');
const clean=str=>str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const pad=num=>String(num).padStart(2,'0');
const seasonLabel=ep=>ep[1]===0?'SPECIAL':`S${pad(ep[0])} E${pad(ep[1])}`;
const posters={
'friends':'/2koX1xLkpTQM4IZebYvKysFW1Nh.jpg',
'the-office':'/7DJKHzAi83BmQrWLrYYOqcoKfhR.jpg',
'himym':'/b34jPzmB0wZy7EjUZoleXOl2RRI.jpg',
'big-bang':'/ooBGRQBdbGzBxAVfExiO8r7kloA.jpg',
'modern-family':'/fu5vEUHgxkAPmX26ISQXqHmlPMq.jpg',
'brooklyn99':'/hgRMSOt7a1b8qyQR68vUixJPang.jpg',
'simpsons':'/vHqeLzYl3dEAutojCO26g0LIkom.jpg',
'community':'/3KUjDt8XY7w2Ku70UE0SECmv1zP.jpg',
'new-girl':'/dSx5bq5C7LqJMTKcL8V7kEHILJ.jpg',
'parks-rec':'/dDuzrl9rUIBYieZjqmt2Z2Oq7ol.jpg',
'30rock':'/k3RbNzPEPW0cmkfkn1xVCTk3Qde.jpg',
'seinfeld':'/aCw8ONfyz3AhngVQa1E2Ss4KSUQ.jpg',
'schitts-creek':'/iRfKFTLgv2sMMKmkV9ygOqDRX3R.jpg',
'ted-lasso':'/5fhZdwP1DVJ0FyVH6vrFdHwpXIn.jpg',
'doctor-who':'/4edFyasCrkH4MKs6H4mHqlrxA6b.jpg',
'futurama':'/sdJcX2cXirwQurLLlrDLYov7hcD.jpg',
'bob-burgers':'/8wLv6YmG9HvBIEtfmL09Ure8q9q.jpg',
'always-sunny':'/xS7M8IZw8k0rE9bFSS6n9KcbRnS.jpg',
'south-park':'/xJnbMTrJ2fl1AXAKx34U4BPvOhs.jpg',
'scrubs':'/uC3o0UuSg3rPYHUqzKZSzdbbnmE.jpg',
'frasier':'/g9f5J0Xv5V3GP7xwBMsEhfWWuRa.jpg'};
const posterIds={'friends':431,'the-office':526,'himym':170,'big-bang':66,'modern-family':80,'brooklyn99':49,'simpsons':83,'community':90,'new-girl':98,'parks-rec':174,'30rock':432,'seinfeld':530,'schitts-creek':1877,'ted-lasso':44458,'doctor-who':210,'futurama':538,'bob-burgers':107,'always-sunny':347,'south-park':112,'scrubs':438,'frasier':579};
const posterRequests=new Map();
function resolvePoster(show){
 if(!posterRequests.has(show.id)){
 const query=show.title.replace(/\s*\([^)]*\)/g,'');
 const url='https://api.tvmaze.com/search/shows?q='+encodeURIComponent(query);
 posterRequests.set(show.id,fetch(url).then(r=>{if(!r.ok)throw Error('TVmaze');return r.json()}).then(results=>{
 const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
 const match=results.map(x=>x.show).find(x=>normalize(x.name)===normalize(query)&&Number((x.premiered||'').slice(0,4))===show.year);
 return match?.image?.original||match?.image?.medium||null;
 }).catch(()=>null));
 }
 return posterRequests.get(show.id);
}
function poster(show,className='',loading='eager'){
 const div=document.createElement('div');div.className=className;div.style.position='relative';
 const fallback=document.createElement('div');fallback.className='poster-fallback';fallback.style.position='absolute';fallback.style.inset='0';
 const icon=document.createElement('span');icon.textContent='✳';fallback.append(icon,document.createTextNode(show.title));div.append(fallback);
 const image=document.createElement('img');image.alt=show.title+' poster';image.loading='eager';image.decoding='async';image.style.opacity='0';image.style.position='absolute';image.style.inset='0';image.style.width='100%';image.style.height='100%';image.style.objectFit='cover';div.append(image);
 image.addEventListener('load',()=>{image.style.opacity='1';fallback.remove()});
 let tried=false;
 image.addEventListener('error',()=>{if(!tried&&posters[show.id]){tried=true;image.src='https://image.tmdb.org/t/p/w342'+posters[show.id]}});
 resolvePoster(show).then(url=>{if(url)image.src=url;else if(posters[show.id]){tried=true;image.src='https://image.tmdb.org/t/p/w342'+posters[show.id]}});
 return div;
}
function showToast(message){const toast=$('#toast');toast.textContent=message;toast.classList.add('visible');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>toast.classList.remove('visible'),2500)}
function favoriteButtonFor(show){const btn=document.createElement('button');btn.className='card-fav'+(favorites[show.id]?' is-favorite':'');btn.textContent=favorites[show.id]?'♥':'♡';btn.type='button';btn.setAttribute('aria-label',(favorites[show.id]?'Remove ':'Add ')+show.title+(favorites[show.id]?' from':' to')+' My list');btn.addEventListener('click',e=>{e.stopPropagation();toggleFavorite(show)});return btn}
function toggleFavorite(show){favorites[show.id]=!favorites[show.id];save(KEYS.favorites,favorites);render();if(activeShow?.id===show.id)renderFavoriteControl()}
function render(){const q=clean($('#searchInput').value.trim());const list=shows.filter(s=>(activeFilter!=='favorites'||favorites[s.id])&&(activeFilter!=='animation'||animationIds.has(s.id))&&clean(s.title+' '+s.description).includes(q));const grid=$('#showGrid');grid.replaceChildren();list.forEach(show=>{const card=document.createElement('article');card.className='show-card';card.tabIndex=0;card.setAttribute('role','button');card.setAttribute('aria-label',`View ${show.episodes.length} holiday episodes of ${show.title}`);card.append(poster(show,'poster-wrap'),favoriteButtonFor(show));const title=document.createElement('h3');title.textContent=show.title;const sub=document.createElement('p');sub.textContent=`${show.episodes.length} holiday episodes`;card.append(title,sub);card.addEventListener('click',()=>openShow(show));card.addEventListener('keydown',e=>{if(e.target===card&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openShow(show)}});grid.append(card)});$('#emptyState').hidden=list.length>0;$('#showCount').textContent=shows.length;$('#episodeCount').textContent=shows.reduce((n,s)=>n+s.episodes.length,0);$('#favoriteCount').textContent=Object.values(favorites).filter(Boolean).length||''}
function renderFavoriteControl(){const b=$('#favoriteButton');b.classList.toggle('active',!!favorites[activeShow.id]);b.textContent=favorites[activeShow.id]?'♥ In my list':'♡ Add to my list'}
const streamingRequests=new Map();
function loadStreaming(show){const region=$('#streamRegion').value,key=show.id+':'+region;const status=$('#streamStatus');status.textContent='Checking streaming services…';if(!streamingRequests.has(key))streamingRequests.set(key,fetch('/api/christmas-streaming?show='+encodeURIComponent(show.id)+'&region='+region+'&v=2').then(async r=>{if(!(r.headers.get('content-type')||'').includes('application/json'))throw Error('Streaming server returned HTTP '+r.status+' (not JSON). Try again later.');const d=await r.json();if(!r.ok)throw Error(d.error);return d}).catch(e=>{streamingRequests.delete(key);throw e}));streamingRequests.get(key).then(d=>{if(activeShow!==show||$('#streamRegion').value!==region)return;let count=0;show.episodes.forEach((ep,i)=>{const holder=document.querySelector('.episode[data-index="'+i+'"] .stream-links');if(!holder)return;holder.replaceChildren();const norm=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]/g,'');const match=d.episodes.find(e=>norm(e.title)===norm(ep[2]))||d.episodes.find(e=>e.season===ep[0]&&e.episode===ep[1]&&!e.title);const seen=new Set();const direct=match?.sources||[];for(const s of direct.length?direct:(d.titleSources||[])){if(seen.has(s.name+':'+s.type))continue;seen.add(s.name+':'+s.type);const a=document.createElement('a');a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';a.className='stream-link';a.textContent=s.name+(direct.length?'':' · Series')+(s.type==='buy'?' · Buy':s.type==='rent'?' · Rent':'');holder.append(a);count++}});status.textContent=count?'Watchmode · Series links do not confirm individual episodes':'No verified episode links for this region.'}).catch(e=>{if(activeShow===show&&$('#streamRegion').value===region)status.textContent=e.message||'Streaming availability unavailable'})}
function renderEpisodes(){const show=activeShow;if(!show)return;const list=$('#episodesList');list.replaceChildren();show.episodes.forEach((ep,i)=>{const row=document.createElement('div');row.className='episode';row.dataset.index=String(i);const code=document.createElement('span');code.className='episode-code';code.textContent=seasonLabel(ep);const info=document.createElement('div');info.className='episode-info';const title=document.createElement('div');title.className='episode-name';title.textContent=ep[2];info.append(title);if(ep[3]){const desc=document.createElement('div');desc.className='episode-description';desc.textContent=ep[3];info.append(desc)}const links=document.createElement('div');links.className='stream-links';info.append(links);const cb=document.createElement('input');cb.type='checkbox';cb.className='episode-check';cb.checked=!!watched[epKey(show,ep)];cb.setAttribute('aria-label',`Mark ${ep[2]} watched`);cb.addEventListener('change',()=>{watched[epKey(show,ep)]=cb.checked;save(KEYS.watched,watched);renderEpisodeTotal()});row.append(code,info,cb);list.append(row)});renderEpisodeTotal();loadStreaming(show)}
function renderEpisodeTotal(){const all=activeShow.episodes;const done=all.filter(ep=>watched[epKey(activeShow,ep)]).length;$('#modalTotal').textContent=`${all.length} HOLIDAY EPISODES · ${done} WATCHED`}
function openShow(show){lastFocus=document.activeElement;activeShow=show;$('#modalTitle').textContent=show.title;$('#modalSubtitle').textContent=show.description;const holder=$('.modal-poster-wrap');holder.replaceChildren(poster(show,'poster-wrap','eager'));renderFavoriteControl();renderEpisodes();$('#modalBackdrop').hidden=false;document.body.style.overflow='hidden';$('#modalClose').focus();history.replaceState(null,'',`#${show.id}`)}
function closeShow(){if($('#modalBackdrop').hidden)return;$('#modalBackdrop').hidden=true;document.body.style.overflow='';activeShow=null;history.replaceState(null,'',location.pathname+location.search);lastFocus?.focus?.()}
function surprise(){if(!activeShow)return;const candidates=activeShow.episodes.map((ep,i)=>({ep,i}));const unseen=candidates.filter(({ep})=>!watched[epKey(activeShow,ep)]);const chosen=(unseen.length?unseen:candidates)[Math.floor(Math.random()*(unseen.length?unseen.length:candidates.length))];document.querySelectorAll('.episode.surprise').forEach(el=>el.classList.remove('surprise'));const target=$(`.episode[data-index="${chosen.i}"]`);target.classList.add('surprise');target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});showToast(`Tonight: ${chosen.ep[2]} 🎄`)}
$('#streamRegion').value=['NL','GB','US'].includes(localStorage.getItem('christmas-region'))?localStorage.getItem('christmas-region'):'NL';$('#streamRegion').addEventListener('change',()=>{localStorage.setItem('christmas-region',$('#streamRegion').value);if(activeShow)renderEpisodes()});$('#searchInput').addEventListener('input',render);document.querySelectorAll('.filter').forEach(btn=>btn.addEventListener('click',()=>{activeFilter=btn.dataset.filter;document.querySelectorAll('.filter').forEach(b=>b.classList.toggle('active',b===btn));render()}));$('#modalClose').addEventListener('click',closeShow);$('#modalBackdrop').addEventListener('click',e=>{if(e.target.id==='modalBackdrop')closeShow()});$('#favoriteButton').addEventListener('click',()=>{if(activeShow)toggleFavorite(activeShow)});$('#randomEpisode').addEventListener('click',surprise);document.addEventListener('keydown',e=>{if(e.key==='Escape')closeShow();if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();closeShow();$('#searchInput').focus()}if(activeShow&&e.key==='Tab'){const focusable=[...$('.episode-modal').querySelectorAll('button,input,select,a[href]')].filter(el=>el.getClientRects().length);if(e.shiftKey&&document.activeElement===focusable[0]){e.preventDefault();focusable.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===focusable.at(-1)){e.preventDefault();focusable[0].focus()}}});$('#shareButton').addEventListener('click',async()=>{try{if(navigator.share)await navigator.share({title:'Christmas Episodes',url:location.href});else{await navigator.clipboard.writeText(location.href);showToast('Link copied to clipboard!')}}catch(e){if(e.name!=='AbortError')showToast('Could not share the link')}});$('#currentYear').textContent=new Date().getFullYear();render();const slug=decodeURIComponent(location.hash.slice(1));const match=shows.find(s=>s.id===slug);if(match)openShow(match);
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){const n=innerWidth<600?7:14;for(let i=0;i<n;i++){const f=document.createElement('span');f.className='flake';f.setAttribute('aria-hidden','true');f.style.left=(i*67%100)+'%';f.style.width=f.style.height=(9+(i*7%13))+'px';f.style.opacity=String(0.25+(i%5)*0.1);f.style.animationDuration=(15+(i*11%21))+'s';f.style.animationDelay=(-i*3)+'s';$('#snow').append(f)}}
