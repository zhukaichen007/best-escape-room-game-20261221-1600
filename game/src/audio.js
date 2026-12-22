'use strict';
/* Salt & Starlight — all sound is synthesised with WebAudio at runtime.
   No audio files, no network. A soft sea-and-wind bed under small
   mechanical noises: clicks, creaks, clockwork, iron and brass. */
(function () {
  var ctx = null;
  var master = null;
  var ambientNodes = null;
  var muted = false;
  var started = false;

  function ensure() {
    if (ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.85;
      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -20;
      comp.ratio.value = 6;
      master.connect(comp);
      comp.connect(ctx.destination);
    } catch (e) {
      ctx = null;
      return false;
    }
    return true;
  }

  function now() { return ctx.currentTime; }

  function tone(freq, dur, type, vol, glideTo, delay) {
    if (!ensure()) return;
    var t = now() + (delay || 0);
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, glideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(master);
    osc.start(t); osc.stop(t + dur + 0.05);
  }

  function noiseBurst(dur, vol, filterFreq, type, delay, sweepTo) {
    if (!ensure()) return;
    var t = now() + (delay || 0);
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource();
    src.buffer = buf;
    var f = ctx.createBiquadFilter();
    f.type = type || 'bandpass';
    f.frequency.setValueAtTime(filterFreq || 1200, t);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    f.Q.value = 0.9;
    var g = ctx.createGain();
    g.gain.setValueAtTime(vol || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t);
  }

  /* A creak is a slow, wobbling sawtooth dragged through a narrow filter. */
  function creak(dur, base, vol, delay) {
    if (!ensure()) return;
    var t = now() + (delay || 0);
    var osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(base, t);
    var steps = 7;
    for (var i = 1; i <= steps; i++) {
      var f = base * (1 + 0.35 * Math.sin(i * 1.7) + i * 0.05);
      osc.frequency.linearRampToValueAtTime(f, t + (dur * i) / steps);
    }
    var filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = base * 5;
    filt.Q.value = 7;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.06, t + dur * 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(filt); filt.connect(g); g.connect(master);
    osc.start(t); osc.stop(t + dur + 0.05);
  }

  function clunk(vol, delay) {
    tone(96, 0.22, 'sine', vol || 0.3, 48, delay);
    noiseBurst(0.09, 0.1, 420, 'lowpass', delay);
  }

  function metallic(freq, dur, vol, delay) {
    tone(freq, dur, 'triangle', vol, freq * 0.995, delay);
    tone(freq * 2.76, dur * 0.55, 'sine', vol * 0.35, null, delay);
    tone(freq * 5.4, dur * 0.3, 'sine', vol * 0.14, null, delay);
  }

  var sfx = {
    click: function () { noiseBurst(0.045, 0.08, 2400, 'highpass'); tone(1500, 0.05, 'square', 0.02, 900); },
    hover: function () { tone(1900, 0.03, 'sine', 0.012); },
    pick: function () { metallic(1320, 0.35, 0.1); tone(880, 0.18, 'sine', 0.06, 1174, 0.05); },
    paper: function () { noiseBurst(0.28, 0.07, 2600, 'bandpass', 0, 1500); noiseBurst(0.2, 0.05, 3400, 'bandpass', 0.12, 2100); },
    slide: function () { noiseBurst(0.5, 0.09, 700, 'bandpass', 0, 380); creak(0.45, 82, 0.045); },
    locked: function () { clunk(0.22); metallic(520, 0.16, 0.07, 0.03); metallic(430, 0.14, 0.06, 0.14); },
    unlock: function () { metallic(780, 0.2, 0.1); clunk(0.26, 0.1); metallic(1180, 0.4, 0.1, 0.18); },
    drawer: function () { noiseBurst(0.55, 0.1, 520, 'bandpass', 0, 300); creak(0.5, 64, 0.05); clunk(0.18, 0.5); },
    keypad: function (n) { tone(660 + (n || 0) * 45, 0.11, 'square', 0.035); metallic(1560, 0.08, 0.03); },
    deny: function () { tone(196, 0.22, 'square', 0.05, 185); tone(185, 0.3, 'square', 0.05, 147, 0.16); clunk(0.16, 0.05); },
    safeOpen: function () {
      metallic(660, 0.25, 0.09); metallic(880, 0.25, 0.09, 0.12); metallic(1320, 0.45, 0.1, 0.24);
      creak(0.9, 55, 0.07, 0.3); clunk(0.3, 1.05);
    },
    dial: function () { noiseBurst(0.05, 0.09, 1800, 'bandpass'); metallic(990, 0.1, 0.05, 0.02); },
    crank: function () {
      for (var i = 0; i < 5; i++) {
        noiseBurst(0.06, 0.08, 900 + i * 160, 'bandpass', i * 0.17);
        creak(0.16, 70 + i * 9, 0.04, i * 0.17);
      }
      tone(220, 1.1, 'sine', 0.05, 440, 0.75);
    },
    reveal: function () {
      tone(523, 0.7, 'sine', 0.07); tone(784, 0.8, 'sine', 0.07, null, 0.14);
      tone(1046, 1.1, 'sine', 0.08, null, 0.3); noiseBurst(0.9, 0.03, 5200, 'highpass', 0.1);
    },
    cabinet: function () { metallic(740, 0.2, 0.09); creak(0.8, 74, 0.06, 0.1); noiseBurst(0.4, 0.04, 4200, 'highpass', 0.15, 2600); },
    door: function () {
      metallic(392, 0.3, 0.1); clunk(0.34, 0.22); creak(1.5, 48, 0.09, 0.35);
      noiseBurst(1.6, 0.05, 600, 'lowpass', 0.5, 240);
    },
    gull: function () {
      tone(1420, 0.28, 'sawtooth', 0.016, 980);
      tone(1520, 0.34, 'sawtooth', 0.014, 1040, 0.34);
    },
    bell: function () { metallic(659, 1.6, 0.09); metallic(659, 1.4, 0.06, 0.9); },
    hint: function () { tone(987, 0.35, 'sine', 0.06); tone(1318, 0.5, 'sine', 0.06, null, 0.12); },
    win: function () {
      var notes = [523, 659, 784, 1046, 784, 1046, 1318];
      for (var i = 0; i < notes.length; i++) tone(notes[i], 0.85, 'triangle', 0.09, null, i * 0.17);
      metallic(1568, 1.6, 0.07, 1.15);
      noiseBurst(2.2, 0.035, 900, 'lowpass', 0.2, 300);
    }
  };

  /* Ambient bed: filtered noise swelling like surf, a low room tone,
     and a slow wind whistle that wanders. Started on first gesture. */
  function startAmbient() {
    if (!ensure() || ambientNodes) return;
    if (ctx.state === 'suspended') ctx.resume();
    var len = ctx.sampleRate * 4;
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    var last = 0;
    for (var i = 0; i < len; i++) {
      var white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02; /* brownish */
      d[i] = last * 3.2;
    }
    var surf = ctx.createBufferSource();
    surf.buffer = buf; surf.loop = true;
    var surfFilter = ctx.createBiquadFilter();
    surfFilter.type = 'lowpass'; surfFilter.frequency.value = 520;
    var surfGain = ctx.createGain(); surfGain.gain.value = 0.16;
    var swell = ctx.createOscillator(); swell.frequency.value = 0.09;
    var swellDepth = ctx.createGain(); swellDepth.gain.value = 0.075;
    swell.connect(swellDepth); swellDepth.connect(surfGain.gain);
    surf.connect(surfFilter); surfFilter.connect(surfGain); surfGain.connect(master);

    var wind = ctx.createBufferSource();
    wind.buffer = buf; wind.loop = true; wind.playbackRate.value = 0.7;
    var windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass'; windFilter.frequency.value = 780; windFilter.Q.value = 2.4;
    var windGain = ctx.createGain(); windGain.gain.value = 0.028;
    var wander = ctx.createOscillator(); wander.frequency.value = 0.05;
    var wanderDepth = ctx.createGain(); wanderDepth.gain.value = 260;
    wander.connect(wanderDepth); wanderDepth.connect(windFilter.frequency);
    wind.connect(windFilter); windFilter.connect(windGain); windGain.connect(master);

    var room = ctx.createOscillator();
    room.type = 'sine'; room.frequency.value = 58;
    var roomGain = ctx.createGain(); roomGain.gain.value = 0.012;
    room.connect(roomGain); roomGain.connect(master);

    surf.start(); swell.start(); wind.start(); wander.start(); room.start();
    ambientNodes = { surf: surf, wind: wind, room: room, swell: swell, wander: wander };
    started = true;
  }

  function setMuted(m) {
    muted = !!m;
    if (master) master.gain.linearRampToValueAtTime(muted ? 0 : 0.85, now() + 0.15);
    return muted;
  }

  window.KeeperAudio = {
    unlock: function () { if (ensure() && ctx.state === 'suspended') ctx.resume(); },
    startAmbient: startAmbient,
    play: function (name, arg) {
      if (muted) return;
      if (sfx[name]) { try { sfx[name](arg); } catch (e) { /* sound never breaks the game */ } }
    },
    toggleMute: function () { return setMuted(!muted); },
    isMuted: function () { return muted; },
    ambientStarted: function () { return started; }
  };
})();
