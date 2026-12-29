// Gjør spillet til en app: lagrer filene på telefonen, sier fra om nye versjoner og viser en installer-knapp i menyen.
const $ = q => document.querySelector(q), css = document.createElement('style');
css.textContent = '#app{display:flex;gap:8px;align-items:center;flex-wrap:wrap}#app button{min-height:44px;padding:0 14px;border-radius:3px;font-weight:600;background:var(--paper);color:var(--ink)}#app small{color:#dcebf2}';
document.head.append(css); const box = document.createElement('div'); box.id = 'app'; ($('#gfx')?.closest('div') || document.body).append(box); // hører til i menyen, ikke over spillet
const btn = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.onclick = f; box.append(b); return b; };
// Liggende skjerm låses her og ikke i manifestet: ber manifestet om liggende, snur Android skjermen under oppstartsbildet, og da
// mister appen sitt eget navn og ikon i oversikten over åpne apper (den føres opp som «Nettprogram» i Chrome).
const app = matchMedia('(display-mode: fullscreen)'), snu = () => { if (app.matches && !document.fullscreenElement) screen.orientation?.lock?.('landscape').catch(() => addEventListener('pointerdown', snu, { once: true })); };
{ const f = () => setTimeout(snu, 500); document.readyState === 'complete' ? f() : addEventListener('load', f); document.addEventListener('visibilitychange', () => { if (!document.hidden) f(); }); }
let ask, inst; addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); ask = ev; inst ||= btn('Installer spillet', async () => { ask.prompt(); await ask.userChoice; inst.remove(); inst = null; }); }); addEventListener('appinstalled', () => { inst?.remove(); inst = null; });
if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') (async () => {
  const had = !!navigator.serviceWorker.controller, r = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); let go = false, up;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (go) location.reload(); });
  const swap = w => { go = true; w.postMessage('bytt'); };
  // en ny versjon som lå klar da spillet ble åpnet, tas i bruk med en gang; kommer den mens du spiller, venter den til du ber om den
  // merket øverst i pausemenyen, og prikken på pauseknappen. Nummeret hentes fra nettet, for fila i lageret er den gamle
  const merke = async (w, klar) => { const b = $('#bNy'); if (!b) return; b.hidden = false; b.disabled = !klar; const vis = n => { b.textContent = klar ? n ? `Versjon ${n} er klar. Oppdater` : 'Ny versjon er klar. Oppdater' : 'Henter ny versjon …'; }; vis(); if (!klar) return; b.onclick = () => { b.disabled = true; b.textContent = 'Oppdaterer …'; swap(w); }; $('#bPause')?.classList.add('ny'); try { const n = parseInt(await (await fetch('assets/versjon.txt?t=' + Date.now(), { cache: 'no-store' })).text()); if (n && !b.disabled) vis(n); window.nyTekst?.(n || 0, () => swap(w)); } catch { } };
  const found = (w, first) => { if (!navigator.serviceWorker.controller) return; if (first && !document.body.classList.contains('ready')) swap(w); else { up ||= btn('Ny versjon. Oppdater', () => swap(w)); merke(w, true); } };
  if (r.waiting) found(r.waiting, true); r.addEventListener('updatefound', () => { const w = r.installing; if (w && navigator.serviceWorker.controller) merke(w, false); w?.addEventListener('statechange', () => { if (w.state === 'installed') found(w, false); else if (w.state === 'redundant' && !up) { const b = $('#bNy'); if (b) b.hidden = true; } }); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => { }); });
  let sist = 0; const se = () => { if (Date.now() - sist < 3e4) return; sist = Date.now(); r.update().catch(() => { }); }; addEventListener('pauseapen', se); setInterval(() => { if (!document.hidden) se(); }, 6e5);
  // resten av kartet hentes i ro og mak på trådløst nett, så spillet virker uten dekning
  const all = () => { if (window.__game?.e?.qname === 'enkel') return; /* an old tablet has no memory to spare for the whole map */ const c = navigator.connection; if (c && (c.saveData || c.type === 'cellular')) return; navigator.storage?.persist?.(); (r.active || navigator.serviceWorker.controller)?.postMessage('alt'); }; setTimeout(all, had ? 15000 : 40000); navigator.connection?.addEventListener?.('change', all);
  let note; navigator.serviceWorker.addEventListener('message', ev => { if (ev.data?.ferdig) { note ||= document.createElement('small'); note.textContent = 'Kartet er lagret. Spillet virker uten nett.'; box.append(note); setTimeout(() => { note?.remove(); note = null; }, 9000); } });
})().catch(() => { });
