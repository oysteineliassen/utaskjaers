// Keeps the beat: sixty pictures a second come first, and the picture is drawn as finely as there is time for. Counted is how many
// come too late, not how long a typical one takes: every third one late is a picture that stutters, though most of them are on time.
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export class Takt {
  constructor(e, min = .5) { this.e = e; this.min = min; this.n = 0; this.ro(); this.vent = 2; this.tak = 1; this.straff = 12; this.t = 0; this.igjen = 0; this.god = 0; this.fps = 0; this.nytt = null; this.cpu = 0; }
  ro() { this.f = []; } // forget what is counted so far
  hold(s = 1.5) { this.ro(); this.vent = Math.max(this.vent, s); }
  frame(dt, on = true) { // dt: seconds since the last picture, unclipped
    this.t += dt; if (!on) { this.hold(.6); return; } if (dt > .25) { if ((this.lang = (this.lang || 0) + 1) < 3) { this.hold(.6); return; } dt = Math.min(dt, 1); } else this.lang = 0; // one long stop is something being fetched, three in a row is a phone that cannot keep up
    if (this.vent > 0) { this.vent -= dt; return; } this.f.push(dt); this.sum = this.f.length > 1 ? this.sum + dt : dt; if (this.f.length < 42 && !(this.sum > 1.3 && this.f.length > 4)) return;
    const f = this.f; this.f = []; const m = f.reduce((a, b) => a + b) / f.length, sen = f.filter(x => x > .0222).length / f.length; this.fps = this.fps ? this.fps * .6 + .4 / m : 1 / m; this.sen = sen; const e = this.e, s = e.scale;
    if (this.nytt) { // a step down was just taken: did it help?
      const q = this.nytt; this.nytt = null; if (sen > q.sen - .10 && sen > .2 && m > q.m * .93) { if (++this.cpu >= 3) { this.cpu = 0; this.sett(Math.min(1, q.fra)); this.vent = 25; return; } } else this.cpu = 0; }
    if (sen > .14 && s > this.min + .005) { if (this.prov) { this.tak = this.prov * .985; this.igjen = this.t + this.straff; this.straff = Math.min(180, this.straff * 2); } const til = Math.max(this.min, s * (this.prov ? .94 : sen > .75 ? .80 : sen > .4 ? .87 : .93)); this.nytt = { sen, m, fra: this.nytt0 ?? s }; if (this.nytt0 === undefined) this.nytt0 = s; this.prov = 0; this.god = 0; this.sett(til); this.vent = .15; return; }
    if (s <= this.min + .005) { this.nod = sen > .3 ? (this.nod || 0) + 1 : sen < .05 ? (this.nod || 0) - .34 : this.nod || 0; if (this.nod >= 3) { e.spar = 1; this.nod = 3; } } else if (s > this.min + .15) { e.spar = 0; this.nod = 0; } // at the bottom and still late: mirror less often, no blur
    this.nytt0 = undefined; if (sen > .05) { this.god = 0; this.prov = 0; return; } if (this.prov && ++this.god >= 3) { this.prov = 0; this.straff = Math.max(12, this.straff * .7); } else if (!this.prov) this.god++;
    if (this.t > this.igjen) this.tak = 1; if (this.god >= 3 && s < Math.min(1, this.tak) - .004) { const til = Math.min(1, this.tak, s * 1.06); this.god = 0; this.prov = til; this.sett(til); this.vent = .15; } }
  sett(s) { this.e.sett(clamp(s, this.min, 1)); }
  line() { return this.fps ? ` · ${Math.round(Math.min(this.fps, 120))} bilder/s · oppløsning ${Math.round(this.e.scale * 100)} %` : ''; }
}
