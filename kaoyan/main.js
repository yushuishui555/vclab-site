(function () {
  "use strict";

  var reduceMotion = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = typeof window.matchMedia === "function" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // ---------- reveal ----------
  var revealEls = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  // ---------- petals & tiny stars ----------
  var petalsEl = document.getElementById("petals");
  if (petalsEl && !reduceMotion) {
    var petalBgs = [
      "linear-gradient(135deg, rgba(255, 244, 210, .96), rgba(255, 188, 130, .55))",
      "linear-gradient(135deg, rgba(255, 220, 178, .95), rgba(255, 150, 130, .5))",
      "linear-gradient(135deg, rgba(255, 250, 235, .96), rgba(255, 204, 150, .5))",
      "linear-gradient(135deg, rgba(255, 208, 208, .9), rgba(255, 170, 160, .48))"
    ];
    var petalCount = window.innerWidth < 640 ? 8 : 13;
    for (var i = 0; i < petalCount; i += 1) {
      var petal = document.createElement("span");
      var isStar = i % 3 === 0;
      petal.className = "petal" + (isStar ? " petal-heart" : "");
      if (isStar) {
        petal.textContent = "✦";
        petal.style.setProperty("--color", i % 2 === 0 ? "#ffd27a" : "#ffe6bb");
        petal.style.setProperty("--size", (9 + Math.random() * 8).toFixed(1) + "px");
      } else {
        petal.style.background = petalBgs[i % petalBgs.length];
      }
      petal.style.setProperty("--left", (Math.random() * 100).toFixed(2) + "vw");
      petal.style.setProperty("--duration", (18 + Math.random() * 18).toFixed(1) + "s");
      petal.style.setProperty("--delay", (-Math.random() * 34).toFixed(1) + "s");
      petal.style.setProperty("--drift", (Math.random() * 180 - 90).toFixed(0) + "px");
      petal.style.setProperty("--spin", (Math.random() * 720 - 360).toFixed(0) + "deg");
      petal.style.setProperty("--scale", (0.55 + Math.random() * 0.8).toFixed(2));
      petal.style.setProperty("--opacity", (0.28 + Math.random() * 0.32).toFixed(2));
      petalsEl.appendChild(petal);
    }
  }

  // ---------- warm cursor glow ----------
  if (!reduceMotion && finePointer) {
    window.addEventListener("pointermove", function (event) {
      document.documentElement.style.setProperty("--cx", event.clientX + "px");
      document.documentElement.style.setProperty("--cy", event.clientY + "px");
    }, { passive: true });
  } else {
    var glow = document.querySelector(".cursor-glow");
    if (glow) glow.style.display = "none";
  }

  // ---------- stars, gold dust & shooting stars ----------
  var starCanvas = document.getElementById("stars");
  var starCtx = starCanvas ? starCanvas.getContext("2d") : null;
  var stars = [];
  var dust = [];
  var shootingStars = [];
  var starW = 0, starH = 0, starDpr = 1, nextShootAt = 0;
  var starTints = ["255, 248, 230", "255, 228, 185", "255, 212, 170", "255, 226, 226", "247, 226, 255"];
  var dustTints = ["255, 216, 150", "255, 191, 130", "255, 235, 190"];

  function initStars() {
    var count = Math.max(45, Math.min(170, Math.round((starW * starH) / 10500)));
    stars = [];
    for (var i = 0; i < count; i += 1) {
      stars.push({
        x: Math.random() * starW,
        y: Math.random() * starH * 0.64,
        r: Math.random() * 1.35 + 0.35,
        a: Math.random() * 0.55 + 0.2,
        speed: Math.random() * 1.3 + 0.5,
        phase: Math.random() * Math.PI * 2,
        tint: starTints[Math.floor(Math.random() * starTints.length)],
        bright: Math.random() > 0.84
      });
    }
    dust = [];
    var dustCount = Math.max(16, Math.min(58, Math.round((starW * starH) / 26000)));
    for (var j = 0; j < dustCount; j += 1) {
      dust.push({
        x: Math.random() * starW,
        y: Math.random() * starH,
        r: 0.7 + Math.random() * 1.7,
        vy: -(8 + Math.random() * 22),
        vx: (Math.random() - 0.5) * 8,
        a: 0.18 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
        speed: 0.7 + Math.random() * 1.5,
        tint: dustTints[Math.floor(Math.random() * dustTints.length)]
      });
    }
  }

  function resizeStars() {
    if (!starCtx) return;
    starDpr = Math.min(window.devicePixelRatio || 1, 2);
    starW = window.innerWidth;
    starH = window.innerHeight;
    starCanvas.width = Math.floor(starW * starDpr);
    starCanvas.height = Math.floor(starH * starDpr);
    starCanvas.style.width = starW + "px";
    starCanvas.style.height = starH + "px";
    starCtx.setTransform(starDpr, 0, 0, starDpr, 0, 0);
    initStars();
    if (reduceMotion) drawStaticStars();
  }

  function drawStaticStars() {
    if (!starCtx) return;
    starCtx.clearRect(0, 0, starW, starH);
    stars.forEach(function (star) {
      starCtx.fillStyle = "rgba(" + star.tint + ", " + (star.a * 0.8).toFixed(3) + ")";
      starCtx.beginPath();
      starCtx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      starCtx.fill();
    });
  }

  function starFrame(time) {
    if (!starCtx) return;
    var t = time / 1000;
    starCtx.clearRect(0, 0, starW, starH);
    for (var i = 0; i < stars.length; i += 1) {
      var s = stars[i];
      var alpha = s.a * (0.55 + 0.45 * Math.sin(t * s.speed + s.phase));
      starCtx.fillStyle = "rgba(" + s.tint + ", " + alpha.toFixed(3) + ")";
      starCtx.beginPath();
      starCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      starCtx.fill();
      if (s.bright) {
        starCtx.strokeStyle = "rgba(" + s.tint + ", " + (alpha * 0.5).toFixed(3) + ")";
        starCtx.lineWidth = 0.6;
        starCtx.beginPath();
        starCtx.moveTo(s.x - s.r * 4.5, s.y);
        starCtx.lineTo(s.x + s.r * 4.5, s.y);
        starCtx.moveTo(s.x, s.y - s.r * 4.5);
        starCtx.lineTo(s.x, s.y + s.r * 4.5);
        starCtx.stroke();
      }
    }
    for (var j = 0; j < dust.length; j += 1) {
      var d = dust[j];
      var da = d.a * (0.55 + 0.45 * Math.sin(t * d.speed + d.phase));
      starCtx.fillStyle = "rgba(" + d.tint + ", " + da.toFixed(3) + ")";
      starCtx.shadowColor = "rgba(" + d.tint + ", .8)";
      starCtx.shadowBlur = 8;
      starCtx.beginPath();
      starCtx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      starCtx.fill();
      starCtx.shadowBlur = 0;
    }
    // shooting stars
    if (time > nextShootAt) {
      shootingStars.push({
        x: starW * (0.18 + Math.random() * 0.62),
        y: starH * (0.04 + Math.random() * 0.3),
        vx: -(420 + Math.random() * 260),
        vy: 170 + Math.random() * 130,
        age: 0,
        life: 0.9 + Math.random() * 0.45
      });
      nextShootAt = time + 6500 + Math.random() * 8000;
    }
    for (var k = shootingStars.length - 1; k >= 0; k -= 1) {
      var sh = shootingStars[k];
      sh.x += sh.vx * 0.016;
      sh.y += sh.vy * 0.016;
      sh.age += 0.016;
      var sk = Math.max(0, 1 - sh.age / sh.life);
      if (sk <= 0) {
        shootingStars.splice(k, 1);
        continue;
      }
      var tailX = sh.x - sh.vx * 0.13;
      var tailY = sh.y - sh.vy * 0.13;
      var grad = starCtx.createLinearGradient(sh.x, sh.y, tailX, tailY);
      grad.addColorStop(0, "rgba(255, 246, 224, " + (0.9 * sk).toFixed(3) + ")");
      grad.addColorStop(1, "rgba(255, 200, 150, 0)");
      starCtx.strokeStyle = grad;
      starCtx.lineWidth = 1.4;
      starCtx.lineCap = "round";
      starCtx.beginPath();
      starCtx.moveTo(sh.x, sh.y);
      starCtx.lineTo(tailX, tailY);
      starCtx.stroke();
    }
    window.requestAnimationFrame(starFrame);
  }

  if (starCtx) {
    resizeStars();
    if (!reduceMotion) {
      nextShootAt = performance.now() + 2200;
      window.requestAnimationFrame(starFrame);
    }
    window.addEventListener("resize", function () { resizeStars(); });
  }

  // ---------- scroll letter ----------
  var scrollStage = document.getElementById("scrollStage");
  var scrollCover = document.getElementById("scrollCover");
  var scrollPaper = document.getElementById("scrollPaper");
  var scrollOpen = document.getElementById("openScroll");
  var scrollOpened = false;

  function openScroll() {
    if (scrollOpened) return;
    scrollOpened = true;
    if (scrollCover) scrollCover.classList.add("is-leaving");
    if (scrollPaper) {
      scrollPaper.hidden = false;
      window.setTimeout(function () {
        try { scrollPaper.focus({ preventScroll: true }); } catch (error) {}
      }, 120);
    }
    window.setTimeout(function () {
      if (scrollStage) scrollStage.classList.add("is-open");
    }, 40);
    window.setTimeout(function () {
      if (scrollCover) scrollCover.hidden = true;
    }, 720);
  }
  if (scrollOpen) scrollOpen.addEventListener("click", openScroll);

  // ---------- fortune draw ----------
  var FORTUNES = [
    "稳住心态，正常发挥，就是超常发挥。",
    "你背过的书、刷过的题，都会在考场上认你。",
    "先易后难，落笔生花；会的都写对，蒙的都对。",
    "考完一科忘一科，别对答案，往前看。",
    "你已经走了很远，剩下的每一步都算数。",
    "愿此行纸绵墨利，笔也顺手；一战成硕，稳稳上岸。",
    "无论题目多难，你都比它想象中更稳。",
    "祝小王女士：金榜题名，如愿以偿，未来可期。"
  ];
  var fortune = document.getElementById("fortune");
  var fortuneText = document.getElementById("fortuneText");
  var drawSign = document.getElementById("drawSign");
  var lastFortune = -1;
  var drawing = false;

  function drawFortune() {
    if (drawing || !fortune || !fortuneText) return;
    drawing = true;
    if (drawSign) drawSign.disabled = true;
    fortune.classList.remove("is-drawn");
    fortune.classList.add("is-shuffling");
    window.setTimeout(function () {
      var index = Math.floor(Math.random() * FORTUNES.length);
      if (index === lastFortune && FORTUNES.length > 1) index = (index + 1 + Math.floor(Math.random() * (FORTUNES.length - 1))) % FORTUNES.length;
      lastFortune = index;
      fortuneText.textContent = FORTUNES[index];
      fortune.classList.remove("is-shuffling");
      fortune.classList.add("is-drawn");
      drawing = false;
      if (drawSign) drawSign.disabled = false;
    }, 330);
  }
  if (drawSign) drawSign.addEventListener("click", drawFortune);

  // ---------- lanterns + fireworks ----------
  var lanternArt = document.getElementById("lanternArt");
  var lanternLayer = document.getElementById("lanternLayer");
  var lanternCountEl = document.getElementById("lanternCount");
  var lanternCount = 0;
  var fwCanvas = document.getElementById("fireworks");
  var fwCtx = fwCanvas ? fwCanvas.getContext("2d") : null;
  var fwParticles = [];
  var fwRaf = null;
  var fwLast = 0;
  var fwStopTimer = null;
  var fwW = 0, fwH = 0, fwDpr = 1;
  var fwColors = ["#ffe3a4", "#ffd27a", "#ffc978", "#ff9f6d", "#ffb9a4", "#fff6e8", "#ffd6c2"];
  var toastEl = document.getElementById("toast");
  var toastTimer = null;

  function showToast(text) {
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.classList.remove("error");
    toastEl.hidden = false;
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toastEl.hidden = true; }, 2600);
  }

  function resizeFireworks() {
    if (!fwCtx) return;
    fwDpr = Math.min(window.devicePixelRatio || 1, 2);
    fwW = window.innerWidth;
    fwH = window.innerHeight;
    fwCanvas.width = Math.floor(fwW * fwDpr);
    fwCanvas.height = Math.floor(fwH * fwDpr);
    fwCtx.setTransform(fwDpr, 0, 0, fwDpr, 0, 0);
  }

  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

  function drawSparkStar(ctx, x, y, size, rotation, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -size * 1.45);
    ctx.quadraticCurveTo(size * 0.24, -size * 0.24, size * 1.45, 0);
    ctx.quadraticCurveTo(size * 0.24, size * 0.24, 0, size * 1.45);
    ctx.quadraticCurveTo(-size * 0.24, size * 0.24, -size * 1.45, 0);
    ctx.quadraticCurveTo(-size * 0.24, -size * 0.24, 0, -size * 1.45);
    ctx.fill();
    ctx.restore();
  }

  function spawnBurst(x, y, count, power) {
    for (var i = 0; i < count; i += 1) {
      var angle = Math.random() * Math.PI * 2;
      var speed = (90 + Math.random() * 310) * power;
      fwParticles.push({
        x: x, y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: 100 + Math.random() * 70,
        drag: 0.985,
        life: 0,
        maxLife: 1.1 + Math.random() * 1.3,
        size: 1.1 + Math.random() * 2.4,
        color: fwColors[Math.floor(Math.random() * fwColors.length)],
        shape: Math.random() < 0.24 ? "star" : "spark",
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 4
      });
    }
  }

  function fireworksFrame(now) {
    if (!fwCtx) return;
    if (!fwLast) fwLast = now;
    var dt = Math.min(0.035, (now - fwLast) / 1000);
    fwLast = now;
    fwCtx.clearRect(0, 0, fwW, fwH);
    fwCtx.globalCompositeOperation = "lighter";
    for (var i = 0; i < fwParticles.length; i += 1) {
      var p = fwParticles[i];
      p.life += dt;
      var drag = Math.pow(p.drag, dt * 60);
      p.vx *= drag;
      p.vy = p.vy * drag + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      var k = Math.max(0, 1 - p.life / p.maxLife);
      if (k <= 0) continue;
      if (p.shape === "star") {
        drawSparkStar(fwCtx, p.x, p.y, p.size * 2.1, p.rot, p.color, k);
      } else {
        fwCtx.globalAlpha = k;
        fwCtx.fillStyle = p.color;
        fwCtx.shadowColor = p.color;
        fwCtx.shadowBlur = 10;
        fwCtx.beginPath();
        fwCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        fwCtx.fill();
        fwCtx.shadowBlur = 0;
        fwCtx.globalAlpha = 1;
      }
    }
    fwCtx.globalCompositeOperation = "source-over";
    fwCtx.globalAlpha = 1;
    fwParticles = fwParticles.filter(function (p) { return p.life < p.maxLife && p.y < fwH + 90; });
    if (fwParticles.length > 0) {
      fwRaf = window.requestAnimationFrame(fireworksFrame);
    } else {
      fwRaf = null;
      if (fwStopTimer) window.clearTimeout(fwStopTimer);
      fwStopTimer = window.setTimeout(function () {
        if (fwCanvas) fwCanvas.classList.remove("is-active");
      }, 400);
    }
  }

  function launchFireworks(origin, strength) {
    if (!fwCtx || reduceMotion) return;
    if (fwStopTimer) { window.clearTimeout(fwStopTimer); fwStopTimer = null; }
    resizeFireworks();
    fwCanvas.classList.add("is-active");
    var rect = origin && origin.getBoundingClientRect ? origin.getBoundingClientRect() : null;
    var baseX = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    var baseY = rect ? rect.top + rect.height / 2 : window.innerHeight * 0.42;
    baseX = clamp(baseX, 90, window.innerWidth - 90);
    baseY = clamp(baseY, 90, window.innerHeight - 140);
    var factor = strength || 1;
    var bursts = [
      { x: baseX, y: baseY, delay: 0, count: Math.round(68 * factor), power: 1 },
      { x: clamp(baseX - 150 + Math.random() * 70, 70, window.innerWidth - 70), y: clamp(baseY - 95, 70, window.innerHeight - 120), delay: 170, count: Math.round(42 * factor), power: 0.86 },
      { x: clamp(baseX + 150 - Math.random() * 70, 70, window.innerWidth - 70), y: clamp(baseY - 115, 70, window.innerHeight - 120), delay: 330, count: Math.round(42 * factor), power: 0.86 },
      { x: clamp(baseX + (Math.random() - 0.5) * 260, 70, window.innerWidth - 70), y: clamp(baseY + 95, 90, window.innerHeight - 130), delay: 500, count: Math.round(32 * factor), power: 0.68 }
    ];
    bursts.forEach(function (b) {
      var run = function () {
        spawnBurst(b.x, b.y, b.count, b.power);
        if (!fwRaf) {
          fwLast = performance.now();
          fwRaf = window.requestAnimationFrame(fireworksFrame);
        }
      };
      if (b.delay === 0) run();
      else window.setTimeout(run, b.delay);
    });
  }

  function createSkyLantern() {
    if (!lanternLayer || reduceMotion) return;
    var span = document.createElement("span");
    span.className = "sky-lantern";
    span.style.setProperty("--left", (16 + Math.random() * 68).toFixed(1) + "vw");
    span.style.setProperty("--size", (34 + Math.random() * 24).toFixed(0) + "px");
    span.style.setProperty("--drift", (Math.random() * 120 - 60).toFixed(0) + "px");
    span.style.setProperty("--duration", (6.5 + Math.random() * 2.7).toFixed(1) + "s");
    lanternLayer.appendChild(span);
    span.addEventListener("animationend", function () { span.remove(); });
  }

  function lightLantern(origin) {
    lanternCount += 1;
    if (lanternCountEl) lanternCountEl.textContent = "已点亮 " + lanternCount + " 盏";
    if (lanternArt) lanternArt.classList.add("is-lit");
    createSkyLantern();
    launchFireworks(origin, 1);
    showToast("已点亮一盏上岸灯 ✦");
  }

  var heroLight = document.getElementById("heroLight");
  var lanternBtn = document.getElementById("lanternBtn");
  var finaleLight = document.getElementById("finaleLight");
  if (heroLight) heroLight.addEventListener("click", function () { lightLantern(null); });
  if (lanternBtn) lanternBtn.addEventListener("click", function () { lightLantern(lanternArt || null); });
  if (finaleLight) finaleLight.addEventListener("click", function () { lightLantern(null); });
  window.addEventListener("resize", function () { if (fwCtx && fwRaf) resizeFireworks(); });

  // ---------- optional gentle music (off by default) ----------
  var musicToggle = document.getElementById("musicToggle");
  var musicLabel = document.getElementById("musicLabel");
  var audioCtx = null, masterGain = null, musicTimer = null, musicStep = 0, musicOn = false;
  var MELODY = [
    261.63, 329.63, 392.0, 523.25, 440.0, 392.0, 329.63, 293.66,
    349.23, 440.0, 523.25, 659.25, 587.33, 493.88, 392.0, 440.0,
    349.23, 440.0, 523.25, 587.33, 493.88, 392.0, 329.63, 293.66
  ];
  var ROOTS = [130.81, 110.0, 87.31, 98.0];

  function initAudio() {
    if (audioCtx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.0001;
      masterGain.connect(audioCtx.destination);
      return true;
    } catch (error) {
      audioCtx = null; masterGain = null; return false;
    }
  }
  function playTone(freq, when, duration, type, volume) {
    if (!audioCtx || !masterGain) return;
    var osc = audioCtx.createOscillator();
    var gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(volume, when + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(when);
    osc.stop(when + duration + 0.06);
  }
  function scheduleMusicStep() {
    if (!audioCtx || !musicOn) return;
    var now = audioCtx.currentTime + 0.04;
    var freq = MELODY[musicStep % MELODY.length];
    playTone(freq, now, 2.5, "sine", 0.05);
    playTone(freq * 2, now, 1.7, "sine", 0.01);
    if (musicStep % 4 === 0) {
      var root = ROOTS[(musicStep / 4) % ROOTS.length];
      playTone(root, now, 5.0, "sine", 0.028);
      playTone(root * 1.5, now, 5.0, "sine", 0.011);
    }
    musicStep += 1;
  }
  function startMusic() {
    if (!initAudio()) return false;
    if (audioCtx.state === "suspended") Promise.resolve(audioCtx.resume()).catch(function () {});
    musicOn = true;
    var now = audioCtx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.exponentialRampToValueAtTime(1, now + 1.2);
    musicStep = 0;
    scheduleMusicStep();
    musicTimer = window.setInterval(scheduleMusicStep, 540);
    return true;
  }
  function stopMusic() {
    musicOn = false;
    if (musicTimer) { window.clearInterval(musicTimer); musicTimer = null; }
    if (audioCtx && masterGain) {
      var now = audioCtx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setTargetAtTime(0.0001, now, 0.18);
    }
  }
  if (musicToggle) {
    musicToggle.addEventListener("click", function () {
      if (musicOn) {
        stopMusic();
        musicToggle.setAttribute("aria-pressed", "false");
        if (musicLabel) musicLabel.textContent = "音乐";
        return;
      }
      if (!startMusic()) { musicToggle.title = "当前浏览器不支持背景音乐"; return; }
      musicToggle.setAttribute("aria-pressed", "true");
      if (musicLabel) musicLabel.textContent = "音乐中";
    });
  }

  // ---------- scroll progress + top bar ----------
  var topbar = document.getElementById("topbar");
  var progressBar = document.getElementById("progressBar");
  function updateScrollUI() {
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    if (progressBar) progressBar.style.transform = "scaleX(" + progress.toFixed(4) + ")";
    if (topbar) topbar.classList.toggle("is-scrolled", window.scrollY > 24);
  }
  window.addEventListener("scroll", updateScrollUI, { passive: true });
  window.addEventListener("resize", updateScrollUI);
  updateScrollUI();
})();
