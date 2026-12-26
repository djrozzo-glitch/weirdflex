/* Shared by the WeirdFlex gallery and the Berghain lobby. */
(() => {
  'use strict'
  const token = 'phc_kBMPDkRHtZ9hUUwyBkZgGjj96TNCB626WBZWo2CmMTRq'
  const host = 'https://eu.i.posthog.com'
  const key = 'weirdflex_analytics_consent_v1'
  const club = !!document.getElementById('lobby')
  const dialog = document.createElement('dialog')
  dialog.id = 'wf-consent'
  dialog.setAttribute('aria-labelledby', 'wf-title')
  dialog.innerHTML = `
    <h2 id="wf-title">Allow analytics?</h2>
    <p>We use PostHog in the EU to measure visits, game starts and play time on WeirdFlex. No session recordings, chat or room codes. You can change this under Analytics.</p>
    <div><button type="button" value="no">No thanks</button><button type="button" value="yes">Allow analytics</button></div>`
  const settings = document.createElement('button')
  settings.type = 'button'
  settings.id = 'wf-settings'
  settings.textContent = 'Analytics'
  settings.setAttribute('aria-haspopup', 'dialog')
  const css = document.createElement('style')
  css.textContent = `
    #wf-settings{margin-left:auto;flex-shrink:0;background:transparent;color:inherit;border:0;padding:0 6px;height:40px;font:500 13px Arial,sans-serif;text-decoration:underline;text-underline-offset:4px;cursor:pointer}
    #wf-consent{box-sizing:border-box;margin:auto;width:min(380px,calc(100vw - 32px));max-height:90dvh;overflow:auto;background:var(--paper,#f5f3ee);color:#171715;border:none;padding:22px;border-radius:12px;font:15px/1.45 Arial,sans-serif;text-align:left;letter-spacing:normal;box-shadow:0 12px 64px #0004}
    #wf-consent::backdrop{background:#09081266}
    #wf-consent h2{margin:0;font:700 22px/1.2 Arial,sans-serif;letter-spacing:-.03em;color:inherit;text-transform:none}
    #wf-consent p{margin:12px 0 18px;font:inherit;color:inherit}
    #wf-consent div{display:flex;flex-wrap:wrap;gap:8px}
    #wf-consent button{flex:1;cursor:pointer;background:#171715;color:white;white-space:nowrap;font:600 14px Arial,sans-serif;border:0;padding:0 12px;height:44px;border-radius:6px}
    #wf-consent button[value=yes]{background:var(--signal,#bc432d);color:${club ? '#171715' : '#fff'}}
    #wf-consent button:focus-visible{outline:2px solid #171715;outline-offset:2px}`
  document.head.append(css)
  document.body.append(dialog)
  document.querySelector(club ? '#lobby header' : 'header').append(settings)

  const landing = new URL(location.href)
  const clean = new URL(landing.pathname, landing.origin)
  for (const name of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term']) {
    const value = landing.searchParams.get(name)
    if (value && /^[a-z0-9 ._-]{1,100}$/i.test(value)) clean.searchParams.set(name, value)
  }
  let referrer = ''
  try { referrer = new URL(document.referrer).hostname } catch {}
  const instagram = /(^|\.)instagram\.com$/i.test(referrer) || /\bInstagram\b/i.test(navigator.userAgent)
  const source = clean.searchParams.get('utm_source')?.toLowerCase() || (instagram ? 'instagram' : referrer || 'direct')
  let allowed = false
  let initialized = false
  // The room invitation lives in the URL fragment. Keep it out of pageviews,
  // SDK attribution fields, pageleaves and nested person properties.
  function sanitize(value) {
    if (typeof value === 'string') return value.split('#')[0]
    if (!value || typeof value !== 'object') return value
    const copy = Array.isArray(value) ? [] : {}
    for (const [k,v] of Object.entries(value)) {
      if (/^(fbclid|gclid|igsh|room|code)$/i.test(k)) continue
      if (typeof v === 'string' && /^https?:\/\//i.test(v)) {
        try {
          const u = new URL(v)
          copy[k] = u.origin === clean.origin && u.pathname === clean.pathname ? clean.href : u.origin + u.pathname
        } catch { copy[k] = '' }
      } else copy[k] = sanitize(v)
    }
    return copy
  }
  function beforeSend(event) {
    if (!allowed) return null
    const p = sanitize(event.properties)
    p.$current_url = clean.href
    if (club) p.wf_route = landing.pathname.split('/')[1]
    p.wf_source = source
    p.wf_page = club ? 'berghain' : 'gallery'
    if (clean.searchParams.has('utm_campaign')) p.wf_campaign = clean.searchParams.get('utm_campaign')
    return {...event, properties:p}
  }
  function load() {
    if (initialized) return
    initialized = true
    const queue = []
    queue.__SV = 1
    queue._i = [[token, {
      loaded(client) {
        if (allowed && client.has_opted_out_capturing()) client.opt_in_capturing({captureEventName:false})
      },
      api_host: host, person_profiles: 'identified_only', before_send: beforeSend,
      capture_pageview: true, capture_pageleave: true, autocapture: false,
      disable_session_recording: true, disable_surveys: true, capture_exceptions: false,
      advanced_disable_feature_flags: true, rageclick: false, capture_dead_clicks: false
    }]]
    queue.capture = (...args) => queue.push(['capture', ...args])
    window.posthog = queue
    const sdk = document.createElement('script')
    sdk.async = true
    sdk.src = host + '/static/array.js'
    sdk.onerror = () => { initialized = false }
    document.head.append(sdk)
  }
  window.wfTrack = (name, props = {}, options) => {
    if (!allowed) return
    try { window.posthog?.capture(name, props, options) } catch { /* Analytics must never interrupt a game. */ }
  }
  if (!club) document.addEventListener('click', e => {
    const game = e.target.closest('a.project')
    if (game) window.wfTrack('project_open', {project:game.getAttribute('href'), placement:'portfolio'})
  }, true)

  // Each segment contains only new, visible play time since the previous flush.
  let mode = null, since = null, timer
  function flush(reason) {
    if (since === null) return
    const seconds = Math.round(performance.now() - since) / 1000
    since = null
    clearInterval(timer)
    if (seconds > 0) window.wfTrack('berghain_play_time', {mode, seconds, reason}, {send_instantly:true, transport:'sendBeacon'})
  }
  function resume() {
    if (!mode || !allowed || document.hidden || since !== null) return
    since = performance.now()
    timer = setInterval(() => { flush('interval'); resume() }, 60000)
  }
  if (club) {
    window.wfClubStart = kind => {
      if (!allowed || mode || !['solo','host','guest'].includes(kind)) return
      mode = kind
      window.wfTrack('berghain_start', {mode})
      if (mode === 'host') window.wfTrack('berghain_room_created', {mode})
      if (mode === 'guest') window.wfTrack('berghain_room_joined', {mode})
      resume()
    }
    window.wfClubHost = () => {
      if (!allowed || mode !== 'solo') return
      flush('invite')
      mode = 'host'
      window.wfTrack('berghain_room_created', {mode})
      resume()
    }
    window.wfClubEnd = () => {
      if (!mode) return
      flush('leave')
      window.wfTrack('berghain_leave', {mode})
      mode = null
    }
    document.addEventListener('visibilitychange', () => document.hidden ? flush('hidden') : resume())
    addEventListener('pagehide', () => flush('pagehide'))
    addEventListener('pageshow', resume)
  }
  function apply(value) {
    allowed = value === 'yes'
    if (allowed) {
      if (initialized && window.posthog?.has_opted_out_capturing?.()) {
        window.posthog?.opt_in_capturing?.({captureEventName:false})
      } else load()
    } else {
      clearInterval(timer)
      since = mode = null
      if (initialized) window.posthog?.opt_out_capturing?.()
    }
  }
  settings.onclick = () => dialog.showModal()
  dialog.addEventListener('keydown', e => e.stopPropagation())
  dialog.addEventListener('click', e => {
    const choice = e.target.closest('button')?.value
    if (!choice) return
    try { localStorage.setItem(key, choice) } catch {}
    dialog.close()
    apply(choice)
  })
  addEventListener('storage', e => {
    if (e.key !== key && e.key !== null) return
    dialog.close()
    apply(e.newValue)
  })
  let saved
  try { saved = localStorage.getItem(key) } catch {}
  if (saved === 'yes' || saved === 'no') apply(saved)
  else dialog.showModal()
})()
