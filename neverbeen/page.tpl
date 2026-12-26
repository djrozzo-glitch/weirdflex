<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#090812">
<meta name="description" content="An imaginary Berlin nightclub. Explore two dance floors, bring friends into a private room or take the decks.">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%2313101c'/%3E%3Cpath d='M4 23 10 9M12 23 18 9M20 23 26 9' stroke='%23d4ff39' stroke-width='5'/%3E%3C/svg%3E">
<title>NEVER BEEN · An imaginary Berlin nightclub</title>
<link rel="canonical" href="https://weirdflex.online/neverbeen/">
<!-- critical -->
</head>
<body>
<svg style="display:none" xmlns="http://www.w3.org/2000/svg">
 <symbol id="plus" viewBox="0 0 24 24"><path d="M12 4v16M4 12h16"/></symbol>
 <symbol id="invite" viewBox="0 0 24 24"><path d="M9 15l6-6m-5.5-.5 3.2-3.2a4.25 4.25 0 1 1 6 6l-3.2 3.2m-7  -5-3.2 3.2a4.25 4.25 0 1 0 6 6l3.2-3.2"/></symbol>
 <symbol id="chat" viewBox="0 0 24 24"><path d="M4 16a8.8 8.8 0 0 1-1-4c0-5 4-9 9-9s9 4 9 9-4 9-9 9a9.3 9.3 0 0 1-4-1l-5 1Z"/><path d="M8 11h8m-8 4h5"/></symbol>
 <symbol id="exit" viewBox="0 0 24 24"><path d="M14 4H4v16h10m-3-8h10m-4-4 4 4-4 4"/></symbol>
 <symbol id="x" viewBox="0 0 24 24"><path d="m6 6 12 12M6 18 18 6"/></symbol>
 <symbol id="sound" viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3ZM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/></symbol>
 <symbol id="silent" viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3Zm13 1 5 5m0-5-5 5"/></symbol>
 <symbol id="micIcon" viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v1a7 7 0 0 0 14 0v-1M12 18v4M9 22h6"/></symbol>
 <symbol id="micOff" viewBox="0 0 24 24"><path d="M9 5a3 3 0 0 1 6 0v6M9 9v3a3 3 0 0 0 4 2.8M5 10v1a7 7 0 0 0 11.6 5.3M19 12v-2M12 18v4M9 22h6M3 3l18 18"/></symbol>
 <symbol id="dance" viewBox="0 0 24 24"><circle cx="12" cy="4" r="2"/><path d="M3 7l7 3 4-1 6-6m-7 6-2 6-5 6m5-6 6 1 2 5"/></symbol>
 <symbol id="disc" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M6.5 12A5.5 5.5 0 0 1 12 6.5m5.5 5.5a5.5 5.5 0 0 1-5.5 5.5"/></symbol>
 <symbol id="group" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.3"/><path d="M2 20c0-4 3-6 7-6s7 2 7 6M16 5a3 3 0 0 1 0 6m2 3c3 1 4 3 4 6"/></symbol>
</svg>
<canvas id="view" aria-label="Never Been nightclub" tabindex="0"></canvas>
<section id="lobby">
 <header><div class="brand"><svg viewBox="0 0 30 26"><path d="M1 22 9 4h5L6 22zm8 0 8-18h5l-8 18zm8 0 8-18h5l-8 18z"/></svg>WeirdFlex</div>
 </header>
 <main id="hero">
  <div class="over"><span class="spark"></span>BERLIN &nbsp; / &nbsp; VIRTUAL CLUB</div>
  <h1>NEVER BEEN</h1>
  <p>An imaginary Berlin nightclub inspired by stories from Berghain visitors and architectural research.</p>
  <p class="independent">Independent art project. No affiliation with or endorsement by Berghain OstGut GmbH.</p>
  <div class="choices">
   <button class="hot" id="start">Enter the club<svg viewBox="0 0 24 24"><path d="M3 12h17m-7-7 7 7-7 7"/></svg></button>
   <div class="together">
   <button id="join"><svg><use href="#invite"/></svg>Join with code</button></div>
  </div>
 </main>
 <div id="floorline"><span><b>01</b> Main Floor <i>/</i> <b>02</b> Upstairs</span>
 <button id="listen"><svg><use href="#sound"/></svg><span>Preview set</span><i class="bars"></i></button></div>
 <form hidden id="setup">
  <button type="button" class="plain" id="cancel">Back</button>
  <h2>Join friends</h2>
  <label for="code">Code or link</label><input id="code" placeholder="Room code" required autocapitalize="characters" autocomplete="off" spellcheck="false">
  <fieldset id="profile">
   <label for="nick">Your name</label><input id="nick" placeholder="Nickname (optional)" autocomplete="nickname" maxlength="18">
   <label>Look <span id="styleName"></span></label><div id="looks" role="group" aria-label="Choose your look"></div>
  </fieldset>
  <button id="enter" class="hot" type="submit">Join friends</button>
  <small>Connect directly to the host via WebRTC. Only accept invites from people you know.</small><div id="error" role="alert"></div>
 </form>
</section>
<section hidden id="session">
 <button id="where" title="Switch floors (G)" aria-label="Club map"><svg viewBox="0 0 24 24"><path d="m2 8 10-5 10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5"/></svg><span id="zone">Hof</span><kbd>G</kbd></button>
 <div id="floors" class="pane" hidden>
  <div class="bar"><h3>Go to floor</h3><div class="break"></div><button id="hideFloors" class="plain" aria-label="Close map"><svg><use href="#x"/></svg></button></div>
  <div id="destinations"></div>
 </div>
 <div id="barMenu" class="pane" role="dialog" aria-labelledby="barTitle" hidden>
  <div class="bar"><h3 id="barTitle"></h3><div class="break"></div><button id="closeBar" class="plain" aria-label="Close bar"><svg><use href="#x"/></svg></button></div>
  <p>What are you having?</p>
  <div id="barList"></div>
 </div>
 <svg id="hand" hidden viewBox="0 0 310 290" aria-hidden="true">
  <defs>
   <linearGradient id="glass"><stop stop-color="#18132c"/><stop offset=".08" stop-color="#c1ccff" stop-opacity=".7"/><stop offset=".19" stop-color="#382037" stop-opacity=".45"/><stop offset=".57" stop-color="#130e23" stop-opacity=".82"/><stop offset=".87" stop-color="#714b88" stop-opacity=".25"/><stop offset="1" stop-color="#ff7059" stop-opacity=".82"/></linearGradient>
   <linearGradient id="leather" x2=".28" y2="1"><stop stop-color="#664967"/><stop offset=".26" stop-color="#282335"/><stop offset=".72" stop-color="#100f1c"/><stop offset="1" stop-color="#090812"/></linearGradient>
   <clipPath id="inside"><path d="M37 24H174L158 190Q104 210 54 190Z"/></clipPath>
  </defs>
  <path fill="url(#leather)" d="M310 237L214 126Q209 80 165 61L103 197L194 290H310Z"/>
  <g id="beaker">
  <g clip-path="url(#inside)">
   <rect id="liquid" x="30" y="36" width="150" height="180" fill="var(--drink)"/>
   <path fill="url(#glass)" d="M28 20H188V200H28Z"/>
   <path d="M51 31L65 178M158 50L148 164" stroke="#fff5" stroke-width="4"/>
   <path d="M30 74Q98 99 180 72V116Q110 144 30 114Z" fill="#14111d"/>
   <path d="M69 94v18m6-20v22m6-18v15m6-12v10m6-15v18" stroke="var(--drink)" stroke-width="3"/>
   <text x="100" y="109" fill="#fff" font-size="12" font-weight="900">B / 01</text>
  </g>
  <ellipse cx="105" cy="24" rx="69" ry="17" fill="#271c32" stroke="#e0dfef" stroke-width="2"/>
  <ellipse id="surface" cx="105" cy="27" rx="62" ry="12" fill="var(--drink)" opacity=".55"/>
  </g>
  <g id="scoops">
   <path d="M29 79L48 184Q104 208 164 184L183 79" fill="#efe6d5"/>
   <path d="M31 87L46 172Q105 194 166 172L181 87" fill="#241926"/>
   <ellipse cx="106" cy="80" rx="77" ry="18" fill="#472d30" stroke="#fff1d9" stroke-width="5"/>
   <path d="M134 74L183 10Q197 -2 205 12L152 80" fill="#d5dddf"/>
   <g id="vanilla">
    <circle cx="82" cy="67" r="36" fill="#f3c395"/><path d="M49 66Q84 39 111 51Q77 12 49 66" fill="#fff1cf"/>
   </g>
   <g id="berry">
    <circle cx="124" cy="47" r="41" fill="#e77180"/><path d="M87 36Q130 8 159 38Q132 -16 87 36" fill="#ffb5af"/>
    <path d="M93 50L113 38M107 53L121 46M134 60L157 43" stroke="#c34e67" stroke-width="4"/>
   </g>
   <path d="M30 79Q98 111 182 79L172 120Q105 145 38 120Z" fill="#241926"/>
   <path d="M31 79Q101 110 181 79" stroke="#fff1df" stroke-width="6"/>
   <text x="66" y="126" fill="#ffa4a6" font-size="18" font-weight="900">EISBAR</text>
  </g>
  <path d="M38 104Q65 105 73 125L67 138L50 138Q78 141 75 158L65 166Q83 169 78 187L55 194L28 176L18 128Z" fill="url(#leather)"/>
  <path d="M235 174L198 126L141 106Q119 97 113 113Q104 136 153 149L167 176L151 198L207 249Z" fill="url(#leather)" stroke="#785677"/>
  <path d="M186 242L239 179L316 219V294H208Z" fill="#100f1b"/>
  <path d="M197 250L250 185" stroke="var(--drink)" stroke-width="5"/>
 </svg>
 <div id="barControls">
  <button id="order" hidden><span id="orderLabel">Order drink</span> <kbd>B</kbd></button>
  <button id="sip" hidden><span id="sipText"></span><kbd>R</kbd></button>
 </div>
 <div id="labels"></div>
 <div id="hudtop">
  <button id="share" aria-controls="inviteBox" aria-expanded="false" aria-label="Invite friends" title="Invite friends"><svg><use href="#invite"/></svg>Invite<span>friends</span></button>
  <button id="who" aria-label="Guest list"><svg><use href="#group"/></svg><span id="count"></span></button>
  <div class="break"></div>
   <button id="booth" disabled><svg><use href="#disc"/></svg><span>DJ booth</span><kbd>E</kbd></button>
  <button id="library" aria-label="Room tracks" title="Room tracks"><svg><use href="#disc"/></svg><span>Tracks</span></button>
  <button id="volume" aria-label="Mute audio"><svg><use href="#sound"/></svg></button>
  <button id="voiceBtn" aria-label="Voice chat" title="Voice chat · V" aria-controls="voicePanel" aria-expanded="false"><svg><use href="#micOff"/></svg></button>
  <button id="showChat" aria-label="Chat"><svg><use href="#chat"/></svg></button>
  <button id="quit" aria-label="Leave club"><svg><use href="#exit"/></svg></button>
 </div>
 <section id="inviteBox" class="pane" hidden aria-labelledby="inviteTitle">
  <div class="bar"><h3 id="inviteTitle">Invite friends</h3><button class="plain" id="closeInvite" aria-label="Close invite"><svg><use href="#x"/></svg></button></div>
  <form id="publish">
   <small>Friends can join you here, chat and take turns on the decks. Keep this tab open to host.</small>
   <small id="uploadNotice">Guests receive a copy of any MP3s you add, including tracks already in this session.</small>
   <button class="hot" id="getLink">Get invite link</button>
  </form>
  <div id="inviteReady" hidden>
   <small>Share this link or give friends the code to enter under “Join with code”.</small>
   <button id="copyCode" title="Copy code"><span id="roomID"></span> Copy code</button>
   <input readonly aria-label="Room link" id="roomLink">
   <button class="hot" id="copy">Copy link</button>
   <small id="invitePrivacy"></small>
  </div>
  <small id="network" role="status"></small>
 </section>
 <div id="roster" class="pane" hidden></div>
 <section id="voicePanel" class="pane" hidden aria-label="Proximity chat">
  <div class="bar"><b>Proximity chat</b><button class="plain" id="closeVoice" aria-label="Close voice chat"><svg><use href="#x"/></svg></button></div>
  <small>Voices carry up to 7 m. Move closer to hear people better. Use headphones when talking.</small>
  <button id="micToggle" class="hot" aria-pressed="false"><svg><use href="#micIcon"/></svg><span>Enable mic</span></button>
  <small id="micStatus" role="status">Listening only</small>
  <div class="bar"><label for="voiceLevel">Voice volume</label><output id="voicePercent" for="voiceLevel">85%</output></div>
  <input id="voiceLevel" type="range" min="0" max="100" value="85">
  <div id="neighbors"></div>
 </section>
 <div id="songs" class="pane" hidden>
   <div class="bar"><b>Room tracks</b><button class="plain" id="closeSongs" aria-label="Close tracks"><svg><use href="#x"/></svg></button></div>
   <div id="catalog"></div>
   <form id="import">
    <small id="sharedHelp">Guests receive a copy of the MP3 over a direct connection. Only share music you have permission to share. Up to 3 files of 12 MB each, up to 6 minutes.</small>
    <small hidden id="soloHelp">Tracks stay private until you invite friends. Up to 3 MP3s of 12 MB each, up to 6 minutes.</small>
    <input id="mp3" aria-label="MP3 file" required type="file" accept=".mp3,audio/mpeg">
    <div class="bar"><label for="tempo">BPM</label><input id="tempo" type="number" step=".1" value="124" required min="50" max="240"><button class="hot" id="addSong">Add to room</button></div>
    <small id="fileStatus" role="status"></small>
   </form>
   <small id="guestHelp">The host can add MP3s. Look for them in the track list on either deck.</small>
 </div>
 <div id="chatPanel" class="pane" hidden>
  <div class="bar"><b>Room chat</b><button class="plain" id="closeChat" aria-label="Close chat"><svg><use href="#x"/></svg></button></div>
  <div id="messages" role="log"></div>
  <form id="post"><input id="say" placeholder="Say something…" aria-label="Message" maxlength="180" autocomplete="off"><button type="submit" class="hot">Send</button></form>
 </div>
 <div id="msg" role="status" hidden></div>
 <div id="dances" role="group" aria-label="Choose a dance" hidden></div>
 <div id="hudbottom">
  <div id="now"><i class="bars"></i><div><b id="track"></b><span id="artist"></span></div></div>
  <div id="actions"><button id="move"><svg><use href="#dance"/></svg><span>Dance</span><kbd>Space</kbd></button>
   <button id="seat" hidden><svg viewBox="0 0 24 24"><path d="M5 11V5h14v6M5 15h14M3 11h2v8h14v-8h2M6 19v2m12-2v2"/></svg><span>Sit</span><kbd>C</kbd></button>
   <button id="slide" hidden><svg viewBox="0 0 24 24"><path d="M3 21V3h18v18M6 3v18h12V3M14 11v3"/></svg><span>Open</span><kbd>F</kbd></button>
  </div>
  <div id="instructions"><span>WASD · Move &nbsp; V · Voice</span><span>Drag to look around</span></div>
 </div>
 <section id="mixer" class="pane" hidden aria-label="DJ controller">
  <div class="boothBar">
   <span class="air">LIVE</span><strong id="djName"></strong><small id="line"></small>
   <button id="give">End set</button>
   <button id="fold" aria-label="Minimize controller" title="Minimize controller · E"><svg viewBox="0 0 24 24"><path d="m5 9 7 7 7-7"/></svg></button>
  </div>
  <div id="decks">
   <div id="channels">
    <strong class="make"><svg viewBox="0 0 30 26"><path d="M1 22 9 4h5L6 22zm8 0 8-18h5l-8 18zm8 0 8-18h5l-8 18z"/></svg>NEVER BEEN</strong>
    <div id="tone"></div>
    <div id="levels"></div>
    <div class="cross"><b>A</b><label class="rail" title="Crossfader"><i></i><input id="fade" aria-label="Crossfader" type="range" min="0" max="1" step=".01"></label><b>B</b></div>
   </div>
  </div>
 </section>
 <div id="confirm" class="pane" hidden><h3 id="exitHead"></h3><p id="exitInfo"></p><div class="choices"><button id="stay">Stay</button><button id="leave" class="hot">Leave</button></div></div>
</section>
<div id="load" role="status"><b>NEVER BEEN</b> Opening the club…</div>
<script src="/assets/wf-analytics.js?v=2" defer></script>
<script>
 ;(async()=>{
  const load=(path,retry=false)=>new Promise((resolve,reject)=>{
   const tag=document.createElement('script')
   tag.src=path+(retry?(path.includes('?')?'&':'?')+'retry=1':'')
   tag.onload=()=>resolve()
   tag.onerror=()=>{
    tag.remove()
    if(retry)reject(Error(path))
    else load(path,true).then(resolve,reject)
   }
   document.head.appendChild(tag)
  })
  // Keep the walk available even when WebRTC or the multiplayer files are unavailable.
  const optional=new Map()
  window.loadClubNetwork=()=>Promise.all(['peer.min.js','voice.js?v=17'].map(path=>{
   if(!optional.has(path))optional.set(path,load(path).catch(error=>{optional.delete(path);throw error}))
   return optional.get(path)
  }))
  await load('BUNDLE_URL')
 })().catch(error=>{
  const status=document.getElementById('load')
  status.textContent='Could not load '+error.message
  const retry=document.createElement('button')
  retry.textContent='Retry';retry.onclick=()=>location.reload()
  status.append(retry)
 })
</script>
</body></html>
