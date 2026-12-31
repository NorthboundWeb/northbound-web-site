/**
 * Tiny scripts that must run before first paint, inlined by the root layout.
 *
 * They live here, not in the client components, because a string exported
 * from a 'use client' file reaches the server as a client reference, not as
 * the string, and the inline script would be broken.
 */
export const INTRO_KEY = 'nb-intro-seen'
export const TIME_KEY = 'nb-time'

/**
 * Skip the intro if it already played this session. The server has already lit
 * the page for the time it is in the UK; a time chosen in this tab (lib/clock.ts)
 * replaces it.
 */
export const bootScript =
  `try{if(sessionStorage.getItem('${INTRO_KEY}'))document.documentElement.dataset.nbIntro='seen'}catch(e){}` +
  `try{localStorage.removeItem('nb-theme');var t=JSON.parse(sessionStorage.getItem('${TIME_KEY}')||'null'),h=document.documentElement;if(t&&t.a){h.dataset.theme=t.theme==='light'?'light':'dark';h.dataset.light=t.light;h.style.setProperty('--sky-a',t.a);h.style.setProperty('--sky-b',t.b)}}catch(e){}`
