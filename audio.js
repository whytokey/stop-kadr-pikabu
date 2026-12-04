/* =========================================================
   ЗВУК И МУЗЫКА НА WebAudio (без внешних файлов)
   ------------------------------------------------------------
   Всё синтезируется в браузере: пад Am-F-C-G, арпеджио,
   кик, шумовой ревер и 12 коротких эффектов.
   Музыка и звуки глушатся отдельно, гейн гасится в фоне
   (требование Пикабу: фоновый звук не должен играть).
   ========================================================= */
(function (global) {
  'use strict';

  var Sound = {
    ctx: null,
    master: null,
    musicGain: null,
    sfxGain: null,
    conv: null,
    musicTimer: null,
    step: 0,
    settings: { sound: true, music: true },
    started: false,
    _muted: false,
  };

  var CHORDS = [
    [220.00, 261.63, 329.63],  // Am
    [174.61, 220.00, 261.63],  // F
    [196.00, 246.94, 293.66],  // G
    [130.81, 164.81, 196.00],  // C
  ];

  function ctx() {
    if (!Sound.ctx) {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      Sound.ctx = new AC();
      Sound.master = Sound.ctx.createGain();
      Sound.master.gain.value = 0.9;
      Sound.master.connect(Sound.ctx.destination);

      Sound.musicGain = Sound.ctx.createGain();
      Sound.musicGain.gain.value = Sound.settings.music ? 0.16 : 0;
      Sound.musicGain.connect(Sound.master);

      Sound.sfxGain = Sound.ctx.createGain();
      Sound.sfxGain.gain.value = Sound.settings.sound ? 0.55 : 0;
      Sound.sfxGain.connect(Sound.master);

      // Простой ревер: шумовой импульс + свёртка.
      var len = Math.floor(Sound.ctx.sampleRate * 1.6);
      var buf = Sound.ctx.createBuffer(2, len, Sound.ctx.sampleRate);
      for (var ch = 0; ch < 2; ch++) {
        var d = buf.getChannelData(ch);
        for (var i = 0; i < len; i++) {
          d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
        }
      }
      Sound.conv = Sound.ctx.createConvolver();
      Sound.conv.buffer = buf;
      var wet = Sound.ctx.createGain();
      wet.gain.value = 0.16;
      Sound.conv.connect(wet);
      wet.connect(Sound.master);
    }
    return Sound.ctx;
  }

  function resume() {
    var c = ctx();
    if (c && c.state === 'suspended') c.resume();
  }

  function note(freq, dur, type, gain, when, dest) {
    var c = ctx();
    if (!c) return;
    var t = when || c.currentTime;
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(gain || 0.2, 0.0002), t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(dest || Sound.sfxGain);
    o.start(t);
    o.stop(t + dur + 0.05);
    return { osc: o, gain: g };
  }

  function noise(dur, gain, when, filterFreq) {
    var c = ctx();
    if (!c) return;
    var t = when || c.currentTime;
    var len = Math.floor(c.sampleRate * dur);
    var buf = c.createBuffer(1, len, c.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = c.createBufferSource();
    src.buffer = buf;
    var f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = filterFreq || 2200;
    var g = c.createGain();
    g.gain.value = gain || 0.2;
    src.connect(f); f.connect(g); g.connect(Sound.sfxGain);
    src.start(t);
  }

  var SFX = {
    tap: function () { note(660, 0.06, 'triangle', 0.12); },
    click: function () { note(440, 0.05, 'square', 0.07); note(660, 0.06, 'square', 0.05); },
    correct: function () {
      var c = ctx(); if (!c) return;
      var t = c.currentTime;
      [523.25, 659.25, 783.99].forEach(function (f, i) { note(f, 0.28, 'triangle', 0.22, t + i * 0.075); });
    },
    wrong: function () {
      var c = ctx(); if (!c) return;
      var t = c.currentTime;
      note(196, 0.22, 'sawtooth', 0.16, t);
      note(146.83, 0.3, 'sawtooth', 0.14, t + 0.12);
    },
    coin: function () {
      var c = ctx(); if (!c) return;
      var t = c.currentTime;
      note(1046.5, 0.09, 'square', 0.11, t);
      note(1567.98, 0.16, 'square', 0.09, t + 0.06);
    },
    tick: function () { note(1200, 0.04, 'square', 0.05); },
    levelup: function () {
      var c = ctx(); if (!c) return;
      var t = c.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { note(f, 0.32, 'triangle', 0.2, t + i * 0.09); });
      noise(0.3, 0.05, t + 0.3, 1200);
    },
    buy: function () {
      var c = ctx(); if (!c) return;
      var t = c.currentTime;
      note(587.33, 0.14, 'triangle', 0.18, t);
      note(880, 0.2, 'triangle', 0.16, t + 0.1);
      note(1174.66, 0.3, 'triangle', 0.12, t + 0.2);
    },
    heart: function () {
      var c = ctx(); if (!c) return;
      var t = c.currentTime;
      note(392, 0.18, 'sine', 0.2, t);
      note(523.25, 0.22, 'sine', 0.16, t + 0.08);
    },
    ad: function () {
      var c = ctx(); if (!c) return;
      var t = c.currentTime;
      [392, 523.25, 659.25].forEach(function (f, i) { note(f, 0.2, 'sine', 0.16, t + i * 0.07); });
    },
    hint: function () {
      var c = ctx(); if (!c) return;
      var t = c.currentTime;
      note(880, 0.12, 'sine', 0.14, t);
      note(1174.66, 0.2, 'sine', 0.12, t + 0.09);
    },
    skip: function () {
      var c = ctx(); if (!c) return;
      var t = c.currentTime;
      var o = c.createOscillator();
      var g = c.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(420, t);
      o.frequency.exponentialRampToValueAtTime(980, t + 0.22);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
      o.connect(g); g.connect(Sound.sfxGain);
      o.start(t); o.stop(t + 0.3);
    }
  };

  function musicStep() {
    var c = ctx();
    if (!c || !Sound.settings.music || Sound._muted) return;
    var t = c.currentTime;
    var chord = CHORDS[Sound.step % CHORDS.length];
    chord.forEach(function (f) {
      var o = c.createOscillator();
      var g = c.createGain();
      o.type = 'sawtooth';
      o.frequency.value = f / 2;
      var flt = c.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(520, t);
      flt.frequency.linearRampToValueAtTime(900, t + 1.6);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.05, t + 0.5);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 3.4);
      o.connect(flt); flt.connect(g); g.connect(Sound.musicGain); g.connect(Sound.conv);
      o.start(t); o.stop(t + 3.6);
    });
    // Арпеджио
    var arp = [chord[0], chord[1], chord[2], chord[1] * 2, chord[2], chord[1] * 2];
    arp.forEach(function (f, i) {
      note(f, 0.3, 'triangle', 0.055, t + 0.35 + i * 0.22, Sound.musicGain);
    });
    // Кик на 1 и 3
    if (Sound.step % 2 === 0) {
      var o = c.createOscillator();
      var g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(120, t);
      o.frequency.exponentialRampToValueAtTime(45, t + 0.16);
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      o.connect(g); g.connect(Sound.musicGain);
      o.start(t); o.stop(t + 0.24);
    }
    Sound.step++;
  }

  Sound.init = function () {
    resume();
    if (Sound.started) return;
    Sound.started = true;
    Sound.musicTimer = setInterval(musicStep, 3400);
  };

  Sound.play = function (name) {
    if (!Sound.settings.sound) return;
    resume();
    var fn = SFX[name];
    if (fn) { try { fn(); } catch (e) { } }
  };

  Sound.setSettings = function (s) {
    if (s && typeof s.sound === 'boolean') Sound.settings.sound = s.sound;
    if (s && typeof s.music === 'boolean') Sound.settings.music = s.music;
    resume();
    if (Sound.musicGain) Sound.musicGain.gain.value = Sound.settings.music && !Sound._muted ? 0.16 : 0;
    if (Sound.sfxGain) Sound.sfxGain.gain.value = Sound.settings.sound && !Sound._muted ? 0.55 : 0;
  };

  /* Фон приложения: глушим всё, но контекст держим живым. */
  Sound.setBackground = function (hidden) {
    Sound._muted = !!hidden;
    if (Sound.musicGain) Sound.musicGain.gain.value = Sound.settings.music && !Sound._muted ? 0.16 : 0;
    if (Sound.sfxGain) Sound.sfxGain.gain.value = Sound.settings.sound && !Sound._muted ? 0.55 : 0;
    if (Sound.master) Sound.master.gain.value = hidden ? 0 : 0.9;
  };

  global.Sound = Sound;
})(typeof window !== 'undefined' ? window : this);
