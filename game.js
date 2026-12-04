/* =========================================================
   СТОП-КАДР — игровая логика
   ------------------------------------------------------------
   Уровни, квиз дня, марафон, сезон, магазин, монетизация.
   Интерфейс — в стиле КиноКадра (тёмная тема, стекло, неон).
   ========================================================= */
(function () {
  'use strict';

  var SDK = window.PikabuSDK;

  var CFG = {
    questions: 10,
    lives: 3,
    timeLimit: 20,
    freeCoins: 50,
    dailyQuestions: 5,
    seasonLevels: 30,
    adFullscreenEvery: 3,
    adCooldownSec: 120,
    reviveCost: 100,
    answerCoins: 5,
    skipCost: 50,
    timeCost: 20,
    halfCost: 30,
    startCoins: 120,
  };

  var PRODUCTS = {
    coins_small:  { coins: 300,  price: 49,  title: '300 монет',      desc: 'На подсказки и жизнь', icon: 'coin' },
    coins_medium: { coins: 1000, price: 129, title: '1000 монет',     desc: 'Запас на сезон',       icon: 'coin' },
    coins_large:  { coins: 3000, price: 299, title: '3000 монет',     desc: 'Максимум выгоды',      icon: 'coin' },
    no_ads:       { price: 199, title: 'Без рекламы',         desc: 'Убирает всю рекламу',  icon: 'ad' },
    vip:          { price: 399, title: 'Статус «Знаток»',    desc: 'Без рекламы, ×2 монеты, +1 жизнь', icon: 'crown' },
    season_pass:  { price: 349, title: 'Сезонный пропуск',   desc: 'Премиум-ветка сезона', icon: 'gift' },
  };

  var I18N = {
    ru: {
      loading: 'Загрузка...', tagline: 'Угадай актёра по фото', play: 'Играть', menu: 'Меню', next: 'Дальше', retry: 'Ещё раз',
      daily: 'Квиз дня', streak: 'Серия', endless: 'Марафон', best: 'Рекорд', shop: 'Магазин', season: 'Сезон',
      records: 'Рекорды', settings: 'Опции', freeCoins: 'Бесплатные монеты', sound: 'Звук', music: 'Музыка',
      language: 'Язык', account: 'Аккаунт', score: 'Очки', correct: 'Верно', accuracy: 'Точность', coins: 'Монеты',
      level: 'уровень', question: 'Кто это?', sec: 'сек', hint: 'Подсказка', skip: 'Пропуск', share: 'Поделиться',
      outOfLives: 'Жизни закончились', reviveText: 'Продолжить игру и сохранить прогресс?',
      reviveAd: 'Продолжить за рекламу', reviveCoins: 'Продолжить за', giveUp: 'Завершить',
      noCoins: 'Не хватает монет', hintForAd: 'Получить за рекламу', toShop: 'В магазин', close: 'Закрыть',
      pause: 'Пауза', exitText: 'Выйти в меню? Прогресс раунда будет потерян.', exit: 'Выйти', resume: 'Продолжить',
      dailyDone: 'Квиз дня пройден', seasonName: 'Сезон 1 «Дебют»', quests: 'Квесты', levels: 'Уровни',
      sources: 'Источники фото', sourcesHint: 'Портреты — Википедия и Викисклад, свободные лицензии.',
      testAd: 'Тестовая реклама', levelDone: 'Уровень пройден!', gameOver: 'Игра окончена', levelUp: 'Новый уровень!',
      newRecord: 'Новый рекорд!', bought: 'Покупка совершена', adUnavailable: 'Реклама недоступна',
      noAdsOn: 'Реклама отключена', vipOn: 'Статус «Знаток» активен', seasonPassBought: 'Сезонный пропуск активирован',
      totalCorrect: 'Всего верных', levelsDone: 'Пройдено уровней', maxStreak: 'Лучшая серия',
      marathonBest: 'Лучший марафон', dailyStreak: 'Серия дней', bestDayStreak: 'Лучшая серия дней',
      claim: 'Забрать', claimed: 'Получено', bonusDouble: 'Награда удвоена', adThankYou: 'Спасибо за просмотр',
      purchaseFailed: 'Покупка не удалась', loggedIn: 'Вы вошли в аккаунт', login: 'Войти',
      shareTitle: 'СТОП-КАДР', shareSub: 'Угадай актёра по фото', noData: 'Нет данных для игры',
    },
    en: {
      loading: 'Loading...', tagline: 'Guess the actor from a photo', play: 'Play', menu: 'Menu', next: 'Next', retry: 'Again',
      daily: 'Daily quiz', streak: 'Streak', endless: 'Endless', best: 'Best', shop: 'Shop', season: 'Season',
      records: 'Records', settings: 'Options', freeCoins: 'Free coins', sound: 'Sound', music: 'Music',
      language: 'Language', account: 'Account', score: 'Score', correct: 'Correct', accuracy: 'Accuracy', coins: 'Coins',
      level: 'level', question: 'Who is it?', sec: 'sec', hint: 'Hint', skip: 'Skip', share: 'Share',
      outOfLives: 'Out of lives', reviveText: 'Continue the round and keep your progress?',
      reviveAd: 'Continue for an ad', reviveCoins: 'Continue for', giveUp: 'Give up',
      noCoins: 'Not enough coins', hintForAd: 'Get it for an ad', toShop: 'Shop', close: 'Close',
      pause: 'Paused', exitText: 'Leave to menu? Round progress will be lost.', exit: 'Leave', resume: 'Resume',
      dailyDone: 'Daily quiz complete', seasonName: 'Season 1 «Debut»', quests: 'Quests', levels: 'Levels',
      sources: 'Photo sources', sourcesHint: 'Portraits — Wikipedia and Wikimedia Commons, free licences.',
      testAd: 'Test ad', levelDone: 'Level complete!', gameOver: 'Game over', levelUp: 'New level!',
      newRecord: 'New record!', bought: 'Purchase completed', adUnavailable: 'Ad unavailable',
      noAdsOn: 'Ads disabled', vipOn: 'Expert status active', seasonPassBought: 'Season pass activated',
      totalCorrect: 'Correct total', levelsDone: 'Levels done', maxStreak: 'Best streak',
      marathonBest: 'Best marathon', dailyStreak: 'Day streak', bestDayStreak: 'Best day streak',
      claim: 'Claim', claimed: 'Claimed', bonusDouble: 'Reward doubled', adThankYou: 'Thanks for watching',
      purchaseFailed: 'Purchase failed', loggedIn: 'Signed in', login: 'Sign in',
      shareTitle: 'FREEZE FRAME', shareSub: 'Guess the actor from a photo', noData: 'No game data',
    },
  };

  var ADJ = {
    'Россия': 'российский', 'СССР': 'советский', 'США': 'американский', 'Великобритания': 'британский',
    'Франция': 'французский', 'Италия': 'итальянский', 'Германия': 'немецкий', 'Испания': 'испанский',
    'Швеция': 'шведский', 'Австралия': 'австралийский', 'Япония': 'японский', 'Индия': 'индийский',
    'Дания': 'датский', 'Канада': 'канадский', 'Нидерланды': 'нидерландский', 'Гонконг': 'гонконгский',
    'Китай': 'китайский', 'Южная Корея': 'южнокорейский', 'Австрия': 'австрийский', 'Мексика': 'мексиканский',
    'Бельгия': 'бельгийский', 'Новая Зеландия': 'новозеландский', 'Ирландия': 'ирландский',
  };

  var DEFAULT_SAVE = {
    coins: 120, best: 0, level: 1,
    stats: { correct: 0, answered: 0, levelsDone: 0, maxStreak: 0, bestMarathon: 0 },
    vip: false, noAds: false, seasonPass: false,
    season: { xp: 0, claimed: [] },
    daily: { date: '', done: false, streak: 0, best: 0, last: null },
    settings: { sound: true, music: true, lang: 'ru' },
  };

  var S = clone(DEFAULT_SAVE);
  var lang = 'ru';
  var ACTORS = (window.ACTORS && window.ACTORS.actors) || [];
  var productCatalog = {};

  var G = {
    mode: 'level', actor: null, options: [], index: 0, correct: 0, score: 0,
    lives: 3, timeLeft: CFG.timeLimit, timer: null, raf: 0, locked: false,
    hintsUsed: 0, usedHalf: false, usedTime: false, usedSkip: false,
    answered: 0, combo: 0, used: [], questionCount: CFG.questions, dailyIds: null,
    awaitingRevive: false,
  };

  var paused = false;
  var current = 'loader';
  var lastFullscreen = 0;
  var saveTimer = null;
  var toastTimer = null;

  /* ---------------- УТИЛИТЫ ---------------- */
  function $(sel) { return document.querySelector(sel); }
  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function t(key) { return (I18N[lang] && I18N[lang][key]) || I18N.ru[key] || key; }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var tmp = a[i]; a[i] = a[j]; a[j] = tmp; }
    return a;
  }
  function mulberry32(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      var x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }
  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function deepMerge(base, patch) {
    if (!patch || typeof patch !== 'object') return base;
    Object.keys(patch).forEach(function (k) {
      var v = patch[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        if (!base[k] || typeof base[k] !== 'object') base[k] = {};
        deepMerge(base[k], v);
      } else if (v !== undefined) base[k] = v;
    });
    return base;
  }
  function maskName(name) {
    var parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0][0] + '•'.repeat(Math.max(2, parts[0].length - 1));
    return parts[0][0] + ' ' + parts[parts.length - 1].replace(/[^\p{L}]/gu, '•');
  }

  /* ---------------- СОХРАНЕНИЯ ---------------- */
  function save(immediate) {
    try { localStorage.setItem('aktor_save', JSON.stringify(S)); } catch (e) {}
    if (SDK && SDK.available) {
      SDK.storageSet('save', S);
      clearTimeout(saveTimer);
      saveTimer = setTimeout(function () { SDK.storageFlush(); }, 800);
      if (immediate) SDK.storageFlush();
    }
  }
  function loadLocal() {
    try { var raw = localStorage.getItem('aktor_save'); if (raw) deepMerge(S, JSON.parse(raw)); } catch (e) {}
    lang = S.settings.lang || 'ru';
  }
  function loadCloud() {
    if (!SDK || !SDK.available) return;
    var data = SDK.storageGet('save');
    if (data && typeof data === 'object') { deepMerge(S, data); lang = S.settings.lang || 'ru'; }
  }

  /* ---------------- ТОСТЫ ---------------- */
  function toast(msg, kind) {
    var node = $('#toast');
    if (!node) return;
    node.textContent = msg;
    node.hidden = false;
    node.style.borderColor = kind === 'good' ? 'rgba(34,211,122,.5)' : kind === 'bad' ? 'rgba(255,75,92,.5)' : '';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { node.hidden = true; }, 1900);
  }

  /* ---------------- МОДАЛКИ ---------------- */
  var openModals = [];
  /* id можно передавать и с '#', и без — приводим к единому виду. */
  function normId(id) { return id.charAt(0) === '#' ? id : '#' + id; }
  function openModal(id) {
    var key = normId(id);
    var m = $(key);
    if (!m || !m.hidden) return;
    m.hidden = false;
    openModals.push(key);
    var bd = $('#modal-backdrop');
    if (bd) bd.hidden = false;
  }
  function closeModal(id) {
    var key = normId(id);
    var m = $(key);
    if (m) m.hidden = true;
    openModals = openModals.filter(function (x) { return x !== key; });
    if (!openModals.length) {
      var bd = $('#modal-backdrop');
      if (bd) bd.hidden = true;
    }
  }
  function hasOpenModal() { return openModals.length > 0; }

  /* ---------------- КОНФЕТТИ ---------------- */
  var confetti = { canvas: null, ctx: null, parts: [], raf: 0, active: false };
  function confettiInit() {
    confetti.canvas = $('#confetti');
    if (!confetti.canvas) return;
    confetti.ctx = confetti.canvas.getContext('2d');
    resizeConfetti();
    window.addEventListener('resize', resizeConfetti);
  }
  function resizeConfetti() {
    if (!confetti.canvas) return;
    confetti.canvas.width = window.innerWidth;
    confetti.canvas.height = window.innerHeight;
  }
  function confettiBurst() {
    if (!confetti.ctx) return;
    var colors = ['#ff2d55', '#ff9a3c', '#ffc53d', '#7c5cff', '#22d37a'];
    for (var i = 0; i < 90; i++) {
      confetti.parts.push({
        x: window.innerWidth / 2 + (Math.random() - 0.5) * 200,
        y: window.innerHeight * 0.35 + (Math.random() - 0.5) * 70,
        vx: (Math.random() - 0.5) * 9,
        vy: Math.random() * -9 - 3,
        s: Math.random() * 7 + 4,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        c: colors[i % colors.length],
        life: 150,
      });
    }
    if (!confetti.active) { confetti.active = true; confetti.canvas.classList.add('on'); confettiLoop(); }
  }
  function confettiLoop() {
    if (!confetti.ctx) return;
    confetti.ctx.clearRect(0, 0, confetti.canvas.width, confetti.canvas.height);
    confetti.parts = confetti.parts.filter(function (p) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.28; p.rot += p.vr; p.life--;
      if (p.life <= 0) return false;
      confetti.ctx.save();
      confetti.ctx.translate(p.x, p.y);
      confetti.ctx.rotate(p.rot);
      confetti.ctx.fillStyle = p.c;
      confetti.ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6);
      confetti.ctx.restore();
      return true;
    });
    if (confetti.parts.length) confetti.raf = requestAnimationFrame(confettiLoop);
    else {
      confetti.active = false;
      confetti.canvas.classList.remove('on');
      confetti.ctx.clearRect(0, 0, confetti.canvas.width, confetti.canvas.height);
    }
  }

  /* ---------------- РЕКЛАМА ---------------- */
  var Ads = {
    preloader: function () {
      if (!SDK || !SDK.available || S.noAds || S.vip) return Promise.resolve(false);
      if (!SDK.isAdSupported('preloader')) return Promise.resolve(false);
      var mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
      if (!mobile) return Promise.resolve(false);
      return SDK.canShowAd('preloader').then(function (can) {
        if (!can) return false;
        return SDK.showAd('preloader').then(function (res) { return !!(res && res.rendered); });
      }).catch(function () { return false; });
    },
    fullscreen: function () {
      if (!SDK || !SDK.available || S.noAds || S.vip) return Promise.resolve(false);
      if (!SDK.isAdSupported('fullscreen')) return Promise.resolve(false);
      if (Date.now() - lastFullscreen < CFG.adCooldownSec * 1000) return Promise.resolve(false);
      return SDK.canShowAd('fullscreen').then(function (can) {
        if (!can) return false;
        return SDK.showAd('fullscreen').then(function (res) {
          if (res && res.rendered) lastFullscreen = Date.now();
          return !!(res && res.rendered);
        });
      }).catch(function () { return false; });
    },
    /* Награда — только по флагу reward (иначе ломается блокировщик рекламы). */
    rewarded: function () {
      if (!SDK || !SDK.available) return mockAd();
      if (S.noAds || S.vip) return Promise.resolve(true);
      if (!SDK.isAdSupported('rewarded')) return Promise.resolve(false);
      return SDK.canShowAd('rewarded').then(function (can) {
        if (!can) { toast(t('adUnavailable'), 'bad'); return false; }
        return SDK.showAd('rewarded').then(function (res) {
          if (!res || !res.rendered || !res.reward) { toast(t('adUnavailable'), 'bad'); return false; }
          return true;
        });
      }).catch(function () { toast(t('adUnavailable'), 'bad'); return false; });
    },
  };

  /* Тестовая реклама вне платформы Пикабу. */
  function mockAd() {
    return new Promise(function (resolve) {
      var box = $('#ad-mock');
      var counter = $('#ad-mock-count');
      if (!box) return resolve(true);
      var n = 3;
      counter.textContent = n;
      box.hidden = false;
      Sound.setBackground(true);
      var iv = setInterval(function () {
        n -= 1;
        counter.textContent = n;
        if (n <= 0) {
          clearInterval(iv);
          box.hidden = true;
          Sound.setBackground(false);
          resolve(true);
        }
      }, 700);
    });
  }

  /* ---------------- ЭКРАНЫ ---------------- */
  function showScreen(name) {
    current = name;
    $$('.screen').forEach(function (s) { s.classList.remove('active'); });
    var scr = $('#screen-' + name);
    if (scr) scr.classList.add('active');
    if (name === 'menu') renderMenu();
    if (name === 'season') renderSeason();
    if (name === 'records') renderRecords();
  }
  function updateCoins() {
    $$('.coins-value').forEach(function (n) { n.textContent = S.coins; });
    var st = $('.stars-value');
    if (st) st.textContent = S.best || 0;
  }
  function addCoins(n) {
    S.coins += Math.round(n * (S.vip ? 2 : 1));
    updateCoins();
    save();
  }
  function spendCoins(n) {
    if (S.coins < n) return false;
    S.coins -= n;
    updateCoins();
    save();
    return true;
  }

  /* ---------------- МЕНЮ ---------------- */
  function renderMenu() {
    updateCoins();
    $('#best-score').textContent = S.stats.bestMarathon || 0;
    $('#daily-streak').textContent = (S.daily && S.daily.streak) || 0;
    var sub = $('#play-sub');
    if (sub) sub.textContent = t('level') + ' ' + (S.level || 1);
  }

  /* ---------------- ВОПРОСЫ ---------------- */
  function tierLimit(level) {
    if (level >= 7) return 3;
    if (level >= 4) return 2;
    return 1;
  }
  function pickActor(maxTier) {
    var pool = ACTORS.filter(function (a) { return a.tier <= maxTier && G.used.indexOf(a.id) < 0; });
    if (!pool.length) pool = ACTORS.filter(function (a) { return G.used.indexOf(a.id) < 0; });
    if (!pool.length) return null;
    return pool[Math.floor(Math.random() * pool.length)];
  }
  function pickOptions(actor) {
    var others = ACTORS.filter(function (a) { return a.id !== actor.id; });
    var same = others.filter(function (a) { return a.tier === actor.tier; });
    var rest = others.filter(function (a) { return a.tier !== actor.tier; });
    var opts = shuffle(same).slice(0, 2).concat(shuffle(rest).slice(0, 2));
    while (opts.length < 3) opts.push(shuffle(others)[0]);
    return shuffle(opts.slice(0, 3).concat([actor]));
  }

  function startLevel(opts) {
    opts = opts || {};
    G.mode = opts.mode || 'level';
    G.index = 0; G.correct = 0; G.score = 0; G.answered = 0; G.combo = 0;
    clearNextTimer();
    G.used = [];
    G.results = [];
    G.lives = Math.min(CFG.lives + (S.vip ? 1 : 0), 5);
    G.locked = false;
    G.usedHalf = false; G.usedTime = false; G.usedSkip = false; G.hintsUsed = 0;
    G.dailyIds = opts.ids || null;
    G.awaitingRevive = false;
    G.questionCount = opts.count || CFG.questions;
    $('#reveal').hidden = true;
    $('#combo-badge').hidden = true;
    $('#hud-title').textContent = G.mode === 'daily' ? t('daily') : G.mode === 'marathon' ? t('endless') : t('level') + ' ' + S.level;
    renderRoundDots();
    renderLives();
    showScreen('game');
    nextQuestion();
  }

  function renderRoundDots() {
    var box = $('#round-dots');
    box.innerHTML = '';
    var total = Math.min(G.questionCount, 12);
    for (var i = 0; i < total; i++) {
      var d = document.createElement('i');
      if (G.results && G.results[i]) d.className = G.results[i];
      else if (i === G.index) d.className = 'cur';
      box.appendChild(d);
    }
    var c = document.createElement('span');
    c.className = 'round-count';
    c.textContent = Math.min(G.index + 1, G.questionCount) + '/' + G.questionCount;
    box.appendChild(c);
  }
  function markRound(result) {
    if (G.results) G.results[G.index] = result;
    var dots = $$('#round-dots i');
    var d = dots[G.index];
    if (d) d.className = result;
  }

  function renderLives() {
    var box = $('#hud-lives');
    box.innerHTML = '';
    var NS = 'http://www.w3.org/2000/svg';
    for (var i = 0; i < Math.min(G.lives, 5); i++) {
      var svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'i');
      var use = document.createElementNS(NS, 'use');
      use.setAttribute('href', '#i-heart');
      svg.appendChild(use);
      box.appendChild(svg);
    }
  }

  function nextQuestion() {
    if (G.index >= G.questionCount) { finishRound(); return; }
    var actor = null;
    if (G.mode === 'daily' && G.dailyIds) {
      actor = ACTORS.filter(function (a) { return a.id === G.dailyIds[G.index]; })[0];
    } else {
      actor = pickActor(tierLimit(S.level));
    }
    if (!actor) { finishRound(); return; }
    G.used.push(actor.id);
    G.actor = actor;
    G.options = pickOptions(actor);
    clearNextTimer();
    G.hintsUsed = 0; G.usedHalf = false; G.usedTime = false; G.timeLeft = CFG.timeLimit;
    G.locked = false;
    $('#reveal').hidden = true;
    $('#hints').innerHTML = '';
    $('#hud-score').textContent = G.score;
    renderRoundDots();
    renderOptions();
    renderPhoto(actor);
    updateTools();
    startTimer();
  }

  function renderPhoto(actor) {
    var wrap = $('#photo-wrap');
    var img = $('#actor-photo');
    wrap.classList.remove('revealed', 'shake', 'gold');
    if (S.vip) wrap.classList.add('gold');
    img.style.opacity = '0';
    img.src = actor.photo;
    img.alt = actor.name;
    var credit = $('#photo-credit');
    var c = actor.credit || {};
    var parts = [];
    if (c.author && c.author !== '—') parts.push(c.author);
    if (c.license && c.license !== '—') parts.push(c.license);
    parts.push('Wikimedia Commons');
    credit.textContent = parts.join(' · ');
    var show = function () {
      img.style.transition = 'opacity .35s ease';
      img.style.opacity = '1';
      wrap.classList.remove('enter');
      void wrap.offsetWidth;
      wrap.classList.add('enter');
    };
    if (img.complete && img.naturalWidth) show();
    else img.onload = show;
    img.onerror = function () { img.style.opacity = '1'; };
  }

  var OPT_KEYS = ['А', 'Б', 'В', 'Г'];
  function renderOptions() {
    var box = $('#options');
    box.innerHTML = '';
    G.options.forEach(function (a, i) {
      var b = document.createElement('button');
      b.className = 'opt';
      b.dataset.id = a.id;
      b.dataset.name = a.name;
      b.innerHTML = '<span class="opt-key">' + OPT_KEYS[i] + '</span><span class="opt-name"></span>';
      b.querySelector('.opt-name').textContent = a.name;
      b.addEventListener('click', function () { chooseOption(a, b); });
      box.appendChild(b);
    });
  }

  /* ---------------- ТАЙМЕР ---------------- */
  var CIRC = 2 * Math.PI * 20;
  function startTimer(reset) {
    stopTimer();
    if (reset !== false) G.timeLeft = CFG.timeLimit;
    updateTimer();
    var last = Date.now();
    var loop = function () {
      if (paused || G.locked || hasOpenModal()) { G.raf = requestAnimationFrame(loop); return; }
      var now = Date.now();
      if (now - last >= 1000) {
        last = now;
        G.timeLeft--;
        updateTimer();
        if (G.timeLeft <= 5 && G.timeLeft > 0) Sound.play('tick');
        if (G.timeLeft <= 0) { onTimeout(); return; }
      }
      G.raf = requestAnimationFrame(loop);
    };
    G.raf = requestAnimationFrame(loop);
  }
  function stopTimer() { if (G.raf) { cancelAnimationFrame(G.raf); G.raf = 0; } }
  function updateTimer() {
    var txt = $('#timer-text');
    var circle = $('#timer-circle');
    var box = $('.timer');
    var left = Math.max(0, G.timeLeft);
    txt.textContent = left;
    circle.style.strokeDasharray = CIRC;
    circle.style.strokeDashoffset = CIRC * (1 - Math.min(1, left / CFG.timeLimit));
    box.classList.toggle('warn', left <= 10 && left > 5);
    box.classList.toggle('danger', left <= 5);
  }

  /* ---------------- ОТВЕТ ---------------- */
  function chooseOption(actor, btn) {
    if (G.locked) return;
    G.locked = true;
    var right = actor.id === G.actor.id;
    G.answered++;
    S.stats.answered++;
    if (right) {
      G.correct++;
      G.combo++;
      S.stats.correct++;
      S.stats.maxStreak = Math.max(S.stats.maxStreak || 0, G.combo);
      var gain = 100 + Math.max(0, G.timeLeft) * 5 + (G.combo - 1) * 25;
      G.score += gain;
      btn.classList.add('correct');
      $('#hud-score').textContent = G.score;
      Sound.play('correct');
      addCoins(CFG.answerCoins);
      if (G.combo >= 3) {
        var badge = $('#combo-badge');
        badge.hidden = false;
        badge.textContent = 'x' + G.combo;
        badge.style.animation = 'none';
        void badge.offsetWidth;
        badge.style.animation = '';
      }
      markRound('ok');
      reveal('ok', G.actor);
    } else {
      G.combo = 0;
      $('#combo-badge').hidden = true;
      btn.classList.add('wrong');
      $$('#options .opt').forEach(function (o) {
        if (o.dataset.id === G.actor.id) o.classList.add('correct');
        else o.classList.add('removed');
      });
      $('#photo-wrap').classList.add('shake');
      Sound.play('wrong');
      markRound('bad');
      reveal('bad', G.actor);
      loseLife();
    }
    advanceAfterAnswer(right ? 1400 : 2000);
  }

  function onTimeout() {
    if (G.locked) return;
    G.locked = true;
    G.answered++;
    S.stats.answered++;
    G.combo = 0;
    $('#combo-badge').hidden = true;
    $$('#options .opt').forEach(function (o) {
      if (o.dataset.id === G.actor.id) o.classList.add('correct');
      else o.classList.add('removed');
    });
    Sound.play('wrong');
    markRound('bad');
    reveal('bad', G.actor);
    loseLife();
    advanceAfterAnswer(2000);
  }

  function reveal(status, actor) {
    var box = $('#reveal');
    var st = $('#reveal-status');
    st.className = 'reveal-status ' + status;
    st.textContent = status === 'ok' ? '✓' : status === 'skip' ? '—' : '✕';
    $('#reveal-title').textContent = actor.name;
    $('#reveal-year').textContent = actor.year + ' · ' + actor.country;
    box.hidden = false;
  }

  function loseLife() {
    G.lives--;
    renderLives();
    if (G.lives <= 0) {
      stopTimer();
      G.awaitingRevive = true;
      setTimeout(function () { if (G.awaitingRevive) openRevive(); }, 900);
    }
  }
  /* Следующий вопрос — только если игрок не остался без жизней. */
  function clearNextTimer() {
    if (G.nextTimer) { clearTimeout(G.nextTimer); G.nextTimer = 0; }
  }
  function advanceAfterAnswer(delay) {
    clearNextTimer();
    G.nextTimer = setTimeout(function () {
      G.nextTimer = 0;
      if (G.awaitingRevive) return;
      G.index++;
      nextQuestion();
    }, delay);
  }

  /* ---------------- ИНСТРУМЕНТЫ ---------------- */
  function updateTools() {
    var hintsLeft = G.actor ? (G.actor.hints || []).length : 0;
    $('#hint-fifty').disabled = G.usedHalf;
    $('#hint-time').disabled = G.usedTime;
    $('#hint-hint').disabled = G.hintsUsed >= hintsLeft;
    $('#hint-skip').disabled = G.usedSkip;
  }

  /* Сначала rewarded-реклама (выгодно платформе и игроку), затем монеты.
     Если не хватает и того, и другого — модалка с предложением посмотреть рекламу. */
  function spendOrAd(cost, reason, apply) {
    Ads.rewarded().then(function (ok) {
      if (ok) { apply(); return; }
      if (spendCoins(cost)) { apply(); return; }
      openNoCoins(cost, reason);
    });
  }

  function useHalf() {
    if (G.usedHalf || G.locked) return;
    spendOrAd(CFG.halfCost, 'half', applyHalf);
  }
  function applyHalf() {
    G.usedHalf = true;
    updateTools();
    var wrongs = $$('#options .opt').filter(function (o) { return o.dataset.id !== G.actor.id; });
    wrongs.slice(0, 2).forEach(function (o) { o.classList.add('removed'); o.disabled = true; });
    Sound.play('tap');
  }

  function useTime() {
    if (G.usedTime || G.locked) return;
    spendOrAd(CFG.timeCost, 'time', applyTime);
  }
  function applyTime() {
    G.usedTime = true;
    G.timeLeft += 10;
    updateTimer();
    updateTools();
    Sound.play('tick');
  }

  function useHint() {
    if (G.locked || !G.actor) return;
    var hints = G.actor.hints || [];
    if (G.hintsUsed >= hints.length) return;
    var hint = hints[G.hintsUsed];
    spendOrAd(hint.cost, 'hint', function () {
      var chip = document.createElement('div');
      chip.className = 'hint-chip';
      chip.innerHTML = '<svg class="i"><use href="#i-light"/></svg><span></span>';
      chip.querySelector('span').textContent = hint.text;
      $('#hints').appendChild(chip);
      G.hintsUsed++;
      updateTools();
      Sound.play('hint');
      save();
    });
  }

  function useSkip() {
    if (G.usedSkip || G.locked) return;
    spendOrAd(CFG.skipCost, 'skip', applySkip);
  }
  function applySkip() {
    G.usedSkip = true;
    updateTools();
    Sound.play('skip');
    G.index++;
    nextQuestion();
  }

  function openNoCoins(cost, reason) {
    $('#nocoins-text').textContent = cost + ' ' + t('coins').toLowerCase();
    $('#btn-nocoins-ad').dataset.reason = reason || '';
    $('#btn-nocoins-ad').dataset.cost = cost;
    openModal('#modal-nocoins');
  }

  /* ---------------- ВОСКРЕШЕНИЕ ---------------- */
  function openRevive() {
    $('#revive-cost').textContent = CFG.reviveCost;
    openModal('#modal-revive');
  }
  function reviveWithAd() {
    Ads.rewarded().then(function (ok) {
      if (!ok) { openNoCoins(CFG.reviveCost, 'revive'); return; }
      doRevive(2);
    });
  }
  function reviveWithCoins() {
    if (!spendCoins(CFG.reviveCost)) { openNoCoins(CFG.reviveCost, 'revive'); return; }
    doRevive(2);
  }
  function doRevive(lives) {
    closeModal('#modal-revive');
    G.awaitingRevive = false;
    G.lives = lives;
    renderLives();
    Sound.play('heart');
    G.locked = false;
    G.index++;
    nextQuestion();
  }
  function giveUp() {
    closeModal('#modal-revive');
    gameOver();
  }
  function gameOver() {
    stopTimer();
    clearNextTimer();
    $('#reveal').hidden = true;
    G.awaitingRevive = false;
    Sound.play('wrong');
    if (G.mode === 'marathon') {
      S.stats.bestMarathon = Math.max(S.stats.bestMarathon || 0, G.correct);
    }
    save();
    showResult(false, G.score);
  }

  /* ---------------- ИТОГ РАУНДА ---------------- */
  function finishRound() {
    stopTimer();
    if (G.mode === 'daily') { finishDaily(); return; }
    if (G.mode === 'marathon') {
      S.stats.bestMarathon = Math.max(S.stats.bestMarathon || 0, G.correct);
      save();
      showResult(false, G.score);
      return;
    }
    S.stats.levelsDone = (S.stats.levelsDone || 0) + 1;
    S.season.xp = (S.season.xp || 0) + G.correct * 10;
    var isRecord = G.score > (S.best || 0);
    if (isRecord) S.best = G.score;
    S.level = (S.level || 1) + 1;
    save();
    showResult(true, G.score);
    if (isRecord) toast(t('newRecord'), 'good');
    confettiBurst();
    Sound.play('levelup');
    if (S.stats.levelsDone % CFG.adFullscreenEvery === 0) setTimeout(function () { Ads.fullscreen(); }, 900);
  }

  function showResult(won, score) {
    $('#result-stars').innerHTML = '';
    var stars = 0;
    if (won) stars = G.correct >= 9 ? 3 : G.correct >= 6 ? 2 : G.correct >= 3 ? 1 : 0;
    ['#i-star', '#i-star', '#i-star'].forEach(function (id, i) {
      var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'i' + (i < stars ? ' on' : ''));
      var use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      use.setAttribute('href', id);
      svg.appendChild(use);
      $('#result-stars').appendChild(svg);
    });
    $('#result-title').textContent = won ? t('levelDone') : t('gameOver');
    $('#result-sub').textContent = won ? t('levelUp') : t('retry');
    $('#result-score').textContent = score;
    $('#result-correct').textContent = G.correct + '/' + G.questionCount;
    $('#result-accuracy').textContent = (G.answered ? Math.round(G.correct / G.answered * 100) : 0) + '%';
    var actor = $('#result-actor');
    actor.innerHTML = '';
    if (G.actor) {
      var html = '<b>' + G.actor.name + '</b>';
      if (G.actor.fact) html += ' — ' + G.actor.fact;
      actor.innerHTML = html;
    }
    $('#btn-result-next').textContent = won ? t('next') : t('retry');
    $('#btn-result-next').dataset.mode = won ? 'next' : 'retry';
    openModal('#modal-result');
  }

  /* ---------------- КВИЗ ДНЯ ---------------- */
  function dailyIds() {
    var key = todayKey();
    var seed = 0;
    for (var i = 0; i < key.length; i++) seed = (seed * 31 + key.charCodeAt(i)) | 0;
    var rnd = mulberry32(seed);
    var pool = ACTORS.filter(function (a) { return a.tier <= 2; });
    if (pool.length < CFG.dailyQuestions) pool = ACTORS.slice();
    var picked = [], copy = pool.slice();
    for (var k = 0; k < CFG.dailyQuestions && copy.length; k++) {
      picked.push(copy.splice(Math.floor(rnd() * copy.length), 1)[0].id);
    }
    return picked;
  }

  function startDaily() {
    var d = S.daily || (S.daily = { date: '', done: false, streak: 0, best: 0, last: null });
    if (d.date !== todayKey()) { d.date = todayKey(); d.done = false; }
    if (d.done) { showDailyResult(); return; }
    startLevel({ mode: 'daily', ids: dailyIds(), count: CFG.dailyQuestions });
  }

  function finishDaily() {
    var d = S.daily || (S.daily = { date: '', done: false, streak: 0, best: 0, last: null });
    var key = todayKey();
    if (d.date !== key) { d.date = key; d.streak = 0; }
    d.done = true;
    d.streak = (d.streak || 0) + 1;
    d.best = Math.max(d.best || 0, d.streak);
    d.last = { score: G.score, correct: G.correct, streak: d.streak, date: key };
    S.season.xp = (S.season.xp || 0) + G.correct * 10;
    save();
    showDailyResult();
    confettiBurst();
  }

  function showDailyResult() {
    var d = S.daily || {};
    var last = d.last || { score: 0, correct: 0, streak: 0 };
    $('#daily-score').textContent = last.score;
    $('#daily-correct').textContent = last.correct + '/' + CFG.dailyQuestions;
    $('#daily-streak-big').textContent = last.streak || 0;
    openModal('#modal-daily-result');
  }

  /* ---------------- МАГАЗИН ---------------- */
  function priceOf(id) {
    var p = productCatalog[id];
    if (p && p.formattedPrice) return p.formattedPrice;
    var def = PRODUCTS[id];
    return def ? def.price + ' ₽' : '—';
  }
  function renderShop() {
    updateCoins();
    var list = $('#shop-list');
    if (!list) return;
    list.innerHTML = '';
    var order = ['coins_small', 'coins_medium', 'coins_large', 'no_ads', 'vip', 'season_pass'];
    order.forEach(function (id) {
      var def = PRODUCTS[id];
      var owned = (id === 'no_ads' && S.noAds) || (id === 'vip' && S.vip) || (id === 'season_pass' && S.seasonPass);
      var icon = id === 'no_ads' ? 'ad' : (id === 'vip' ? 'crown' : id === 'season_pass' ? 'gift' : 'coin');
      var card = document.createElement('button');
      card.className = 'product' + (id === 'vip' ? ' featured' : '') + (owned ? ' owned' : '');
      card.dataset.product = id;
      card.innerHTML =
        '<span class="product-icon"><svg class="i"><use href="#i-' + icon + '"/></svg></span>' +
        '<span class="product-info"><span class="product-title">' + def.title + '</span>' +
        '<span class="product-desc">' + def.desc + '</span></span>' +
        '<span class="product-price">' + (owned ? '✓' : priceOf(id)) + '</span>';
      list.appendChild(card);
    });
  }
  async function loadProducts() {
    if (!SDK) return;
    var list = await SDK.getProducts();
    (list || []).forEach(function (p) { if (p && p.id) productCatalog[p.id] = p; });
    if (!$('#modal-shop').hidden) renderShop();
  }
  async function buyProduct(id) {
    if (id === 'no_ads' && S.noAds) return;
    if (id === 'vip' && S.vip) return;
    if (id === 'season_pass' && S.seasonPass) return;
    if (!SDK || !SDK.available) {
      // Вне платформы Пикабу покупки не списываются — тестовый режим.
      grantProduct(id);
      return;
    }
    var res = await SDK.purchase(id, JSON.stringify({ src: 'shop', id }));
    if (!res || !res.success) {
      if (res && res.reason === 'USER_CANCELLED') return;
      toast(t('purchaseFailed'), 'bad');
      return;
    }
    grantProduct(id);
  }
  function grantProduct(id) {
    var def = PRODUCTS[id];
    if (id === 'no_ads') {
      S.noAds = true;
      toast(t('noAdsOn'), 'good');
    } else if (id === 'vip') {
      S.vip = true; S.noAds = true;
      toast(t('vipOn'), 'good');
    } else if (id === 'season_pass') {
      S.seasonPass = true;
      toast(t('seasonPassBought'), 'good');
    } else if (def && def.coins) {
      addCoins(def.coins);
      toast('+' + def.coins + ' ' + t('coins').toLowerCase(), 'good');
    }
    Sound.play('buy');
    save();
    updateCoins();
    if (!$('#modal-shop').hidden) renderShop();
  }
  function watchAdForCoins() {
    Ads.rewarded().then(function (ok) {
      if (!ok) return;
      var amount = CFG.freeCoins * (S.vip ? 2 : 1);
      addCoins(amount);
      toast('+' + amount + ' ' + t('coins').toLowerCase(), 'good');
      Sound.play('coin');
      if (!$('#modal-shop').hidden) renderShop();
    });
  }

  /* ---------------- СЕЗОН ---------------- */
  var QUESTS = [
    { id: 'q1', text: 'Пройди 3 уровня', xp: 60, check: function (s) { return (s.stats.levelsDone || 0) >= 3; } },
    { id: 'q2', text: 'Ответь верно 20 раз', xp: 80, check: function (s) { return (s.stats.correct || 0) >= 20; } },
    { id: 'q3', text: 'Выполни квиз дня', xp: 50, check: function (s) { return !!(s.daily && s.daily.done); } },
    { id: 'q4', text: 'Купи статус «Знаток»', xp: 120, check: function (s) { return !!s.vip; } },
    { id: 'q5', text: 'Набери 8 верных ответов в марафоне', xp: 100, check: function (s) { return (s.stats.bestMarathon || 0) >= 8; } },
  ];
  function renderSeason() {
    updateCoins();
    var lv = Math.min(CFG.seasonLevels, Math.floor((S.season.xp || 0) / 100) + 1);
    $('#season-level').textContent = lv;
    $('#season-xp').textContent = S.season.xp || 0;
    $('#season-xp-fill').style.width = Math.min(100, (S.season.xp || 0) % 100) + '%';
    var grid = $('#season-grid');
    grid.innerHTML = '';
    for (var i = 1; i <= CFG.seasonLevels; i++) {
      var cell = document.createElement('div');
      cell.className = 'season-cell';
      if (i < lv) cell.classList.add('done');
      else if (i === lv) cell.classList.add('current');
      if (i > 10 && !S.seasonPass) cell.classList.add('premium');
      cell.textContent = String(i);
      grid.appendChild(cell);
    }
    var qlist = $('#quest-list');
    qlist.innerHTML = '';
    QUESTS.forEach(function (q) {
      var claimed = (S.season.claimed || []).indexOf(q.id) >= 0;
      var done = q.check(S);
      var row = document.createElement('div');
      row.className = 'quest-item' + (claimed ? ' claimed' : '');
      row.innerHTML = '<svg class="i"><use href="#i-medal"/></svg>' +
        '<div class="quest-text">' + q.text + '<small>+' + q.xp + ' XP</small></div>' +
        '<div class="quest-xp">' + (claimed ? t('claimed') : (done ? t('claim') : '—')) + '</div>';
      if (done && !claimed) {
        var btn = document.createElement('button');
        btn.className = 'btn btn-primary btn-setting';
        btn.textContent = t('claim');
        btn.addEventListener('click', function () {
          S.season.claimed.push(q.id);
          S.season.xp = (S.season.xp || 0) + q.xp;
          save();
          Sound.play('coin');
          renderSeason();
        });
        row.appendChild(btn);
      }
      qlist.appendChild(row);
    });
  }

  /* ---------------- РЕКОРДЫ ---------------- */
  function renderRecords() {
    var list = $('#record-list');
    list.innerHTML = '';
    var items = [
      { icon: 'trophy', value: S.best || 0, label: t('best') },
      { icon: 'flame', value: (S.daily && S.daily.streak) || 0, label: t('dailyStreak') },
      { icon: 'medal', value: S.stats.bestMarathon || 0, label: t('marathonBest') },
      { icon: 'film', value: S.stats.correct || 0, label: t('totalCorrect') },
      { icon: 'list', value: S.stats.levelsDone || 0, label: t('levelsDone') },
      { icon: 'star', value: S.stats.maxStreak || 0, label: t('maxStreak') },
    ];
    items.forEach(function (it) {
      var row = document.createElement('div');
      row.className = 'record-item';
      row.innerHTML = '<svg class="i"><use href="#i-' + it.icon + '"/></svg>' +
        '<div><b>' + it.value + '</b><span>' + it.label + '</span></div>';
      list.appendChild(row);
    });
  }

  /* ---------------- ИСТОЧНИКИ ФОТО ---------------- */
  function renderSources() {
    var box = $('#sources-list');
    if (!box) return;
    box.innerHTML = ACTORS.map(function (a) {
      var c = a.credit || {};
      var author = (c.author && c.author !== '—') ? c.author : 'Wikimedia Commons';
      var lic = (c.license && c.license !== '—') ? c.license : '';
      var file = c.file || '';
      return '<div class="src-item"><b>' + a.name + '</b><span>' +
        [author, lic, file].filter(Boolean).join(' · ') + '</span></div>';
    }).join('');
  }

  /* ---------------- НАСТРОЙКИ ---------------- */
  function renderSettings() {
    var sound = $('#set-sound');
    if (sound) sound.checked = !!S.settings.sound;
    var music = $('#set-music');
    if (music) music.checked = !!S.settings.music;
    $$('.seg-btn').forEach(function (b) { b.classList.toggle('active', b.dataset.lang === lang); });
    var auth = $('#btn-auth');
    if (auth) {
      var authed = !!(SDK && SDK.isAuthorized());
      auth.textContent = authed ? t('loggedIn') : t('login');
    }
    var ver = $('#settings-version');
    if (ver) ver.textContent = 'v1.0 · Pikabu Games';
  }
  function applyLang() {
    document.documentElement.lang = lang;
    $$('[data-i18n]').forEach(function (n) {
      var k = n.getAttribute('data-i18n');
      if (I18N[lang] && I18N[lang][k] != null) n.textContent = I18N[lang][k];
    });
    renderAll();
  }
  function renderAll() {
    if (current === 'menu') renderMenu();
    if (current === 'season') renderSeason();
    if (current === 'records') renderRecords();
    renderSettings();
    updateCoins();
    if (!$('#modal-shop').hidden) renderShop();
    if (!$('#modal-sources').hidden) renderSources();
  }

  /* ---------------- КАРТИНКА ДЛЯ ШЕРИНГА ---------------- */
  function buildShareCard() {
    var d = (S.daily && S.daily.last) || { score: 0, correct: 0, streak: 0 };
    var canvas = document.createElement('canvas');
    canvas.width = 1080; canvas.height = 1080;
    var c = canvas.getContext('2d');
    c.fillStyle = '#09090f';
    c.fillRect(0, 0, 1080, 1080);
    var g1 = c.createRadialGradient(180, 140, 20, 180, 140, 780);
    g1.addColorStop(0, 'rgba(255,45,85,0.55)'); g1.addColorStop(1, 'rgba(255,45,85,0)');
    c.fillStyle = g1; c.fillRect(0, 0, 1080, 1080);
    var g2 = c.createRadialGradient(940, 900, 20, 940, 900, 760);
    g2.addColorStop(0, 'rgba(106,60,255,0.5)'); g2.addColorStop(1, 'rgba(106,60,255,0)');
    c.fillStyle = g2; c.fillRect(0, 0, 1080, 1080);
    c.textAlign = 'center';
    var tg = c.createLinearGradient(0, 0, 1080, 0);
    tg.addColorStop(0, '#ff2d55'); tg.addColorStop(1, '#ff9a3c');
    c.fillStyle = tg;
    c.font = '900 150px Inter, Arial, sans-serif';
    c.fillText(t('shareTitle'), 540, 300);
    c.fillStyle = '#fff';
    c.font = '700 44px Inter, Arial, sans-serif';
    c.fillText(t('shareSub'), 540, 372);
    c.font = '900 200px Inter, Arial, sans-serif';
    c.fillText(String(d.score), 540, 640);
    c.font = '700 46px Inter, Arial, sans-serif';
    c.fillStyle = 'rgba(255,255,255,0.9)';
    c.fillText(d.correct + ' / ' + CFG.dailyQuestions + '  ·  ' + t('streak') + ' ' + (d.streak || 0), 540, 722);
    c.font = '600 32px Inter, Arial, sans-serif';
    c.fillStyle = 'rgba(255,255,255,0.6)';
    c.fillText('Pikabu Games', 540, 930);
    return canvas;
  }
  function shareDaily() {
    try {
      var canvas = buildShareCard();
      var name = 'aktor-daily-' + todayKey() + '.png';
      canvas.toBlob(function (blob) {
        if (!blob) { toast(t('purchaseFailed'), 'bad'); return; }
        var file = new File([blob], name, { type: 'image/png' });
        var text = t('shareSub') + ': ' + (S.daily && S.daily.last ? S.daily.last.score : 0);
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: t('shareTitle'), text: text }).catch(function () {});
        } else {
          var a = document.createElement('a');
          a.href = canvas.toDataURL('image/png');
          a.download = name;
          a.click();
        }
      }, 'image/png');
    } catch (e) { toast(t('purchaseFailed'), 'bad'); }
  }

  /* ---------------- СОБЫТИЯ ---------------- */
  function bindEvents() {
    document.addEventListener('click', function (ev) {
      var node = ev.target.closest ? ev.target.closest('[data-action],[data-close],[data-product],[data-lang]') : null;
      if (!node) return;

      if (node.hasAttribute('data-close')) {
        Sound.play('tap');
        var host = node.closest('.modal');
        if (host) closeModal(host.id);
        return;
      }
      if (node.hasAttribute('data-product')) {
        Sound.play('click');
        buyProduct(node.dataset.product);
        return;
      }
      if (node.hasAttribute('data-lang')) {
        Sound.play('tap');
        lang = node.dataset.lang;
        S.settings.lang = lang;
        save();
        applyLang();
        return;
      }

      var action = node.dataset.action;
      if (action === 'shop') { Sound.play('tap'); renderShop(); openModal('#modal-shop'); }
      else if (action === 'season') { Sound.play('tap'); showScreen('season'); }
      else if (action === 'records') { Sound.play('tap'); showScreen('records'); }
      else if (action === 'settings') { Sound.play('tap'); renderSettings(); openModal('#modal-settings'); }
      else if (action === 'menu') { Sound.play('tap'); showScreen('menu'); }
    });

    $('#btn-play').addEventListener('click', function () { Sound.play('click'); startLevel(); });
    $('#btn-daily').addEventListener('click', function () { Sound.play('click'); startDaily(); });
    $('#btn-endless').addEventListener('click', function () { Sound.play('click'); startLevel({ mode: 'marathon', count: 999 }); });
    $('#btn-free-coins').addEventListener('click', function () { Sound.play('click'); watchAdForCoins(); });
    $('#btn-shop-free').addEventListener('click', function () { Sound.play('click'); watchAdForCoins(); });
    $('#btn-game-back').addEventListener('click', function () { Sound.play('tap'); openModal('#modal-exit'); });
    $('#btn-exit-yes').addEventListener('click', function () {
      Sound.play('tap');
      closeModal('#modal-exit');
      stopTimer();
      clearNextTimer();
      $('#reveal').hidden = true;
      $('#combo-badge').hidden = true;
      G.awaitingRevive = false;
      showScreen('menu');
    });

    $('#hint-fifty').addEventListener('click', useHalf);
    $('#hint-time').addEventListener('click', useTime);
    $('#hint-hint').addEventListener('click', useHint);
    $('#hint-skip').addEventListener('click', useSkip);

    $('#btn-result-menu').addEventListener('click', function () {
      Sound.play('tap');
      closeModal('#modal-result');
      showScreen('menu');
    });
    $('#btn-result-retry').addEventListener('click', function () {
      Sound.play('tap');
      closeModal('#modal-result');
      startLevel({ mode: G.mode, ids: G.dailyIds, count: G.questionCount });
    });
    $('#btn-result-next').addEventListener('click', function () {
      Sound.play('tap');
      closeModal('#modal-result');
      if ($('#btn-result-next').dataset.mode === 'next') startLevel();
      else startLevel({ mode: G.mode, ids: G.dailyIds, count: G.questionCount });
    });

    $('#btn-share').addEventListener('click', function () { Sound.play('click'); shareDaily(); });
    $('#btn-daily-menu').addEventListener('click', function () {
      Sound.play('tap');
      closeModal('#modal-daily-result');
      showScreen('menu');
    });

    $('#btn-revive-ad').addEventListener('click', reviveWithAd);
    $('#btn-revive-coins').addEventListener('click', reviveWithCoins);
    $('#btn-revive-no').addEventListener('click', function () { Sound.play('tap'); giveUp(); });

    $('#btn-nocoins-ad').addEventListener('click', function () {
      var cost = parseInt($('#btn-nocoins-ad').dataset.cost || '0', 10);
      Ads.rewarded().then(function (ok) {
        if (!ok) return;
        closeModal('#modal-nocoins');
        if (cost > 0) { addCoins(cost); toast('+' + cost + ' ' + t('coins').toLowerCase(), 'good'); }
      });
    });
    $('#btn-nocoins-shop').addEventListener('click', function () {
      Sound.play('tap');
      closeModal('#modal-nocoins');
      renderShop();
      openModal('#modal-shop');
    });

    $('#set-sound').addEventListener('change', function () {
      S.settings.sound = this.checked;
      Sound.setSettings({ sound: this.checked });
      save();
    });
    $('#set-music').addEventListener('change', function () {
      S.settings.music = this.checked;
      Sound.setSettings({ music: this.checked });
      save();
    });
    $('#btn-auth').addEventListener('click', function () {
      Sound.play('tap');
      if (!SDK || !SDK.available) { toast(t('login') + ': ' + t('adUnavailable'), 'bad'); return; }
      SDK.openAuthDialog().then(function () {
        renderSettings();
        toast(SDK.isAuthorized() ? t('loggedIn') : t('login'), 'good');
      });
    });
    $('#btn-sources').addEventListener('click', function () {
      Sound.play('tap');
      renderSources();
      openModal('#modal-sources');
    });

    $('#modal-backdrop').addEventListener('click', function () {
      var top = openModals[openModals.length - 1];
      if (!top) return;
      if (['modal-nocoins', 'modal-shop', 'modal-settings', 'modal-sources', 'modal-exit'].indexOf(top) >= 0) {
        Sound.play('tap');
        closeModal(top);
      }
    });

    document.addEventListener('visibilitychange', function () {
      Sound.setBackground(document.hidden);
      if (document.hidden) { paused = true; stopTimer(); }
      else {
        paused = false;
        if (current === 'game' && !G.locked && !hasOpenModal()) startTimer(false);
      }
    });
    window.addEventListener('blur', function () { Sound.setBackground(true); });
    window.addEventListener('focus', function () { Sound.setBackground(false); });
  }

  /* ---------------- СТАРТ ---------------- */
  async function boot() {
    loadLocal();
    confettiInit();
    bindEvents();
    applyLang();
    Sound.setSettings({ sound: S.settings.sound, music: S.settings.music });

    var fill = $('#loader-bar');
    if (fill) fill.style.width = '35%';

    await SDK.init();
    loadCloud();
    if (fill) fill.style.width = '70%';

    if (!ACTORS.length) toast(t('noData'), 'bad');
    loadProducts();

    // Прелоадер — до gameStarted().
    Ads.preloader().finally(function () {
      if (fill) fill.style.width = '100%';
      setTimeout(function () {
        showScreen('menu');
        SDK.gameStarted();
        Sound.init();
      }, 260);
    });

    // Незавершённые покупки: начислить то, что уже оплачено.
    if (SDK && SDK.available) {
      SDK.getPurchases().then(function (list) {
        (list || []).forEach(function (p) {
          var pid = p.productId || (p.purchase && p.purchase.productId);
          if (pid && PRODUCTS[pid]) {
            grantProduct(pid);
            if (p.isConsumable) SDK.consumePurchase(p.purchaseId);
          }
        });
      });
      SDK.on('userAuthorized', renderSettings);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
