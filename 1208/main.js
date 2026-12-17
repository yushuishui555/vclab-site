(function () {
  "use strict";

  var reduceMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // ---------- scroll reveal ----------
  var revealEls = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) {
      el.classList.add("in");
    });
  } else {
    var revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("in");
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -36px 0px" }
    );
    revealEls.forEach(function (el) {
      revealObserver.observe(el);
    });
  }

  // ---------- drifting petals & tiny hearts ----------
  var petalWrap = document.getElementById("petals");
  if (petalWrap && !reduceMotion) {
    var petalBgs = [
      "linear-gradient(135deg, rgba(255, 213, 224, .95), rgba(255, 145, 180, .5))",
      "linear-gradient(135deg, rgba(255, 228, 206, .95), rgba(255, 174, 156, .5))",
      "linear-gradient(135deg, rgba(221, 205, 255, .95), rgba(173, 148, 255, .45))",
      "linear-gradient(135deg, rgba(255, 238, 214, .95), rgba(255, 182, 170, .48))"
    ];
    var petalCount = window.innerWidth < 640 ? 7 : 12;
    for (var i = 0; i < petalCount; i += 1) {
      var petal = document.createElement("span");
      var isHeart = i % 3 === 0;
      petal.className = "petal" + (isHeart ? " petal-heart" : "");
      if (isHeart) {
        petal.textContent = "♥";
        petal.style.setProperty("--color", i % 2 === 0 ? "#ffb0c4" : "#ffd7bd");
        petal.style.setProperty("--size", (10 + Math.random() * 8).toFixed(1) + "px");
      } else {
        petal.style.background = petalBgs[i % petalBgs.length];
      }
      petal.style.setProperty("--left", (Math.random() * 100).toFixed(2) + "vw");
      petal.style.setProperty("--duration", (16 + Math.random() * 18).toFixed(1) + "s");
      petal.style.setProperty("--delay", (-Math.random() * 30).toFixed(1) + "s");
      petal.style.setProperty("--drift", (Math.random() * 180 - 90).toFixed(0) + "px");
      petal.style.setProperty("--spin", (Math.random() * 720 - 360).toFixed(0) + "deg");
      petal.style.setProperty("--scale", (0.55 + Math.random() * 0.75).toFixed(2));
      petal.style.setProperty("--opacity", (0.3 + Math.random() * 0.3).toFixed(2));
      petalWrap.appendChild(petal);
    }
  }

  // ---------- soft cursor light ----------
  if (!reduceMotion && finePointer) {
    window.addEventListener(
      "pointermove",
      function (event) {
        document.documentElement.style.setProperty("--cx", event.clientX + "px");
        document.documentElement.style.setProperty("--cy", event.clientY + "px");
      },
      { passive: true }
    );
  } else {
    var glow = document.querySelector(".cursor-glow");
    if (glow) glow.style.display = "none";
  }

  // ---------- twinkling starfield + occasional shooting stars ----------
  var starCanvas = document.getElementById("stars");
  var starCtx = starCanvas ? starCanvas.getContext("2d") : null;
  var stars = [];
  var starW = 0;
  var starH = 0;
  var starDpr = 1;
  var starRaf = null;
  var starLast = 0;
  var nextShootAt = 0;
  var shootingStars = [];
  var starTints = [
    "255, 250, 248",
    "255, 231, 236",
    "237, 224, 255",
    "255, 242, 218"
  ];

  function initStars() {
    var count = Math.max(60, Math.min(220, Math.round((starW * starH) / 9000)));
    stars = [];
    for (var i = 0; i < count; i += 1) {
      stars.push({
        x: Math.random() * starW,
        y: Math.random() * starH,
        r: Math.random() * 1.35 + 0.35,
        a: Math.random() * 0.58 + 0.2,
        speed: Math.random() * 1.4 + 0.55,
        phase: Math.random() * Math.PI * 2,
        tint: starTints[Math.floor(Math.random() * starTints.length)],
        bright: Math.random() > 0.86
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

  function drawStarField(time) {
    if (!starCtx) return;
    starCtx.clearRect(0, 0, starW, starH);
    for (var i = 0; i < stars.length; i += 1) {
      var star = stars[i];
      var alpha = star.a * (0.58 + 0.42 * Math.sin((time / 1000) * star.speed + star.phase));
      starCtx.fillStyle = "rgba(" + star.tint + ", " + alpha.toFixed(3) + ")";
      starCtx.beginPath();
      starCtx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      starCtx.fill();
      if (star.bright) {
        starCtx.strokeStyle = "rgba(" + star.tint + ", " + (alpha * 0.55).toFixed(3) + ")";
        starCtx.lineWidth = 0.6;
        starCtx.beginPath();
        starCtx.moveTo(star.x - star.r * 4, star.y);
        starCtx.lineTo(star.x + star.r * 4, star.y);
        starCtx.moveTo(star.x, star.y - star.r * 4);
        starCtx.lineTo(star.x, star.y + star.r * 4);
        starCtx.stroke();
      }
    }
    // shooting stars
    var now = time;
    if (now > nextShootAt) {
      shootingStars.push({
        x: starW * (0.18 + Math.random() * 0.68),
        y: starH * (0.04 + Math.random() * 0.36),
        vx: -(430 + Math.random() * 320),
        vy: 190 + Math.random() * 140,
        age: 0,
        life: 0.9 + Math.random() * 0.4,
        len: 110 + Math.random() * 80
      });
      nextShootAt = now + 5200 + Math.random() * 7600;
    }
    for (var j = shootingStars.length - 1; j >= 0; j -= 1) {
      var s = shootingStars[j];
      s.x += s.vx * 0.016;
      s.y += s.vy * 0.016;
      s.age += 0.016;
      var k = Math.max(0, 1 - s.age / s.life);
      if (k <= 0) {
        shootingStars.splice(j, 1);
        continue;
      }
      var tailX = s.x - s.vx * 0.12;
      var tailY = s.y - s.vy * 0.12;
      var grad = starCtx.createLinearGradient(s.x, s.y, tailX, tailY);
      grad.addColorStop(0, "rgba(255, 248, 240, " + (0.9 * k).toFixed(3) + ")");
      grad.addColorStop(1, "rgba(255, 200, 215, 0)");
      starCtx.strokeStyle = grad;
      starCtx.lineWidth = 1.4;
      starCtx.lineCap = "round";
      starCtx.beginPath();
      starCtx.moveTo(s.x, s.y);
      starCtx.lineTo(tailX, tailY);
      starCtx.stroke();
    }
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
    if (!starLast) starLast = time;
    drawStarField(time);
    starRaf = window.requestAnimationFrame(starFrame);
  }

  if (starCtx) {
    resizeStars();
    if (!reduceMotion) {
      nextShootAt = performance.now() + 1800;
      starRaf = window.requestAnimationFrame(starFrame);
    }
    window.addEventListener("resize", function () {
      resizeStars();
    });
  }

  // ---------- letter + typewriter ----------
  var LETTER_PARAGRAPHS = [
    "对不起。",
    "这封信不是想用一句“我错了”把事情轻轻翻过去。是我认真回想了很久，才明白：比起争一个对错，我更不该让你难过。",
    "我不该在你有情绪的时候急着讲道理，不该把自己的坏脾气留给最在乎的人，也不该让你在需要被理解的时候，觉得只有自己一个人。",
    "以后，我会先听你把话说完，再表达我的想法；会认真接住你的情绪，而不是嫌你“想太多”；会把耐心和温柔，多留给你一点。",
    "我知道，道歉不能立刻抹掉你受的委屈。所以我不急着要你的原谅，只想让你看到，我在认真改。",
    "如果你愿意，再给我一次机会，让我用行动把“以后”写给你看。",
    "对不起，小王女士。以后，换我多照顾你一点。",
    "还有，小王女士——我喜欢你。"
  ];

  var letterCover = document.getElementById("letterCover");
  var letterPaper = document.getElementById("letterPaper");
  var openLetterBtn = document.getElementById("openLetter");
  var letterBody = document.getElementById("letterBody");
  var letterSign = document.getElementById("letterSign");
  var skipLetter = document.getElementById("skipLetter");
  var letterOpened = false;
  var letterTyping = false;
  var letterTimer = null;

  function fillLetter() {
    if (!letterBody) return;
    letterBody.innerHTML = "";
    LETTER_PARAGRAPHS.forEach(function (text, index) {
      var p = document.createElement("p");
      p.className =
        "letter-p" +
        (index === 0 ? " letter-p--first" : "") +
        (index === LETTER_PARAGRAPHS.length - 1 ? " letter-p--love" : "");
      p.textContent = text;
      letterBody.appendChild(p);
    });
  }

  function finishLetterTyping() {
    if (letterTimer) {
      window.clearTimeout(letterTimer);
      letterTimer = null;
    }
    letterTyping = false;
    fillLetter();
    if (letterSign) letterSign.hidden = false;
    if (skipLetter) skipLetter.hidden = true;
  }

  function startLetterTyping() {
    if (letterTyping || !letterBody) return;
    letterTyping = true;
    letterBody.innerHTML = "";
    if (letterSign) letterSign.hidden = true;
    if (skipLetter) skipLetter.hidden = false;

    var pIndex = 0;
    var cIndex = 0;
    var current = null;

    function typeNext() {
      if (!letterTyping) return;
      if (pIndex >= LETTER_PARAGRAPHS.length) {
        finishLetterTyping();
        return;
      }
      var text = LETTER_PARAGRAPHS[pIndex];
      if (!current) {
        current = document.createElement("p");
        current.className =
          "letter-p" +
          (pIndex === 0 ? " letter-p--first" : "") +
          (pIndex === LETTER_PARAGRAPHS.length - 1 ? " letter-p--love" : "");
        letterBody.appendChild(current);
        cIndex = 0;
      }
      current.textContent = text.slice(0, cIndex + 1);
      var ch = text.charAt(cIndex);
      cIndex += 1;
      if (cIndex >= text.length) {
        pIndex += 1;
        current = null;
        letterTimer = window.setTimeout(typeNext, 260);
        return;
      }
      var delay = 26 + Math.random() * 15;
      if ("。！？".indexOf(ch) !== -1) delay = 165;
      else if ("，、；：".indexOf(ch) !== -1) delay = 88;
      letterTimer = window.setTimeout(typeNext, delay);
    }

    typeNext();
  }

  function openLetter() {
    if (letterOpened) return;
    letterOpened = true;
    if (letterCover) letterCover.classList.add("is-leaving");
    if (letterPaper) {
      letterPaper.hidden = false;
      window.setTimeout(function () {
        try {
          letterPaper.focus({ preventScroll: true });
        } catch (error) {
          // older browsers may not support preventScroll
        }
      }, 120);
    }
    window.setTimeout(function () {
      if (letterCover) letterCover.hidden = true;
    }, 700);

    if (reduceMotion) {
      fillLetter();
      if (letterSign) letterSign.hidden = false;
      if (skipLetter) skipLetter.hidden = true;
      return;
    }
    startLetterTyping();
  }

  if (openLetterBtn) openLetterBtn.addEventListener("click", openLetter);
  if (skipLetter) {
    skipLetter.addEventListener("click", function () {
      if (letterTyping) finishLetterTyping();
    });
  }

  // ---------- subtle 3D tilt on promise cards ----------
  if (!reduceMotion && finePointer) {
    Array.prototype.forEach.call(document.querySelectorAll("[data-tilt]"), function (card) {
      card.addEventListener("pointermove", function (event) {
        var rect = card.getBoundingClientRect();
        var px = (event.clientX - rect.left) / rect.width - 0.5;
        var py = (event.clientY - rect.top) / rect.height - 0.5;
        var rx = (-py * 7).toFixed(2);
        var ry = (px * 9).toFixed(2);
        card.style.transform =
          "perspective(900px) rotateX(" + rx + "deg) rotateY(" + ry + "deg) translateY(-3px)";
      });
      card.addEventListener("pointerleave", function () {
        card.style.transform = "";
      });
    });
  }

  // ---------- fireworks ----------
  var fwCanvas = document.getElementById("fireworks");
  var fwCtx = fwCanvas ? fwCanvas.getContext("2d") : null;
  var fwW = 0;
  var fwH = 0;
  var fwDpr = 1;
  var fwParticles = [];
  var fwRaf = null;
  var fwLast = 0;
  var fwStopTimer = null;
  var fwColors = ["#ffd6a5", "#ffb3c7", "#ff8fb1", "#d5c2ff", "#fff1e6", "#ffe08a", "#ff9ab6"];

  function resizeFireworks() {
    if (!fwCtx) return;
    fwDpr = Math.min(window.devicePixelRatio || 1, 2);
    fwW = window.innerWidth;
    fwH = window.innerHeight;
    fwCanvas.width = Math.floor(fwW * fwDpr);
    fwCanvas.height = Math.floor(fwH * fwDpr);
    fwCtx.setTransform(fwDpr, 0, 0, fwDpr, 0, 0);
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function spawnBurst(x, y, count, power) {
    for (var i = 0; i < count; i += 1) {
      var angle = Math.random() * Math.PI * 2;
      var speed = (90 + Math.random() * 310) * power;
      fwParticles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: 110 + Math.random() * 70,
        drag: 0.985,
        life: 0,
        maxLife: 1.1 + Math.random() * 1.2,
        size: 1.1 + Math.random() * 2.3,
        color: fwColors[Math.floor(Math.random() * fwColors.length)],
        shape: Math.random() < 0.12 ? "heart" : "spark",
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 4
      });
    }
  }

  function spawnHearts(x, y, count) {
    for (var i = 0; i < count; i += 1) {
      var angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.2;
      var speed = 70 + Math.random() * 170;
      fwParticles.push({
        x: x + (Math.random() - 0.5) * 70,
        y: y + (Math.random() - 0.5) * 30,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 50,
        gravity: 85,
        drag: 0.99,
        life: 0,
        maxLife: 1.5 + Math.random() * 1.2,
        size: 10 + Math.random() * 13,
        color: ["#ffb3c7", "#ff8fb1", "#ffe0c8", "#d5c2ff"][Math.floor(Math.random() * 4)],
        shape: "heart",
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 2
      });
    }
  }

  function drawHeart(ctx, x, y, size, rotation, color, alpha) {
    var s = size / 16;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 5 * s);
    ctx.bezierCurveTo(-10 * s, -2 * s, -8 * s, -11 * s, 0, -5 * s);
    ctx.bezierCurveTo(8 * s, -11 * s, 10 * s, -2 * s, 0, 5 * s);
    ctx.fill();
    ctx.restore();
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
      if (p.shape === "heart") {
        drawHeart(fwCtx, p.x, p.y, p.size, p.rot, p.color, k);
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
    fwParticles = fwParticles.filter(function (p) {
      return p.life < p.maxLife && p.y < fwH + 90;
    });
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

  function launchFireworks(origin) {
    if (!fwCtx || reduceMotion) return;
    if (fwStopTimer) {
      window.clearTimeout(fwStopTimer);
      fwStopTimer = null;
    }
    resizeFireworks();
    fwCanvas.classList.add("is-active");
    var rect = origin && origin.getBoundingClientRect ? origin.getBoundingClientRect() : null;
    var baseX = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    var baseY = rect ? rect.top + rect.height / 2 : window.innerHeight * 0.42;
    baseX = clamp(baseX, 90, window.innerWidth - 90);
    baseY = clamp(baseY, 90, window.innerHeight - 140);
    var bursts = [
      { x: baseX, y: baseY, delay: 0, count: 74, power: 1 },
      { x: clamp(baseX - 150 + Math.random() * 70, 70, window.innerWidth - 70), y: clamp(baseY - 90, 70, window.innerHeight - 120), delay: 170, count: 46, power: 0.86 },
      { x: clamp(baseX + 150 - Math.random() * 70, 70, window.innerWidth - 70), y: clamp(baseY - 110, 70, window.innerHeight - 120), delay: 340, count: 46, power: 0.86 },
      { x: clamp(baseX + (Math.random() - 0.5) * 260, 70, window.innerWidth - 70), y: clamp(baseY + 110, 90, window.innerHeight - 130), delay: 500, count: 36, power: 0.7 }
    ];
    bursts.forEach(function (b) {
      window.setTimeout(function () {
        spawnBurst(b.x, b.y, b.count, b.power);
      }, b.delay);
    });
    spawnHearts(baseX, baseY - 20, 14);
    if (!fwRaf) {
      fwLast = performance.now();
      fwRaf = window.requestAnimationFrame(fireworksFrame);
    }
  }

  var fireworksBtn = document.getElementById("fireworksBtn");
  if (fireworksBtn) {
    fireworksBtn.addEventListener("click", function () {
      var stage = document.getElementById("heartStage");
      launchFireworks(stage || fireworksBtn);
    });
  }
  var heartBtn = document.getElementById("heartBtn");
  if (heartBtn) {
    heartBtn.addEventListener("click", function () {
      launchFireworks(null);
      heartBtn.textContent = "这颗心，先放在你这里。";
      heartBtn.classList.add("is-done");
      var note = document.getElementById("heartNote");
      if (note) note.hidden = false;
    });
  }
  window.addEventListener("resize", function () {
    if (fwCtx && fwRaf) resizeFireworks();
  });

  // ---------- optional gentle ambient music (off by default) ----------
  var musicToggle = document.getElementById("musicToggle");
  var musicLabel = document.getElementById("musicLabel");
  var audioCtx = null;
  var masterGain = null;
  var musicTimer = null;
  var musicStep = 0;
  var musicOn = false;
  var MELODY = [
    261.63, 329.63, 392.0, 493.88, 440.0, 392.0, 329.63, 293.66,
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
      audioCtx = null;
      masterGain = null;
      return false;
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
    if (audioCtx.state === "suspended") {
      Promise.resolve(audioCtx.resume()).catch(function () {});
    }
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
    if (musicTimer) {
      window.clearInterval(musicTimer);
      musicTimer = null;
    }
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
      if (!startMusic()) {
        musicToggle.title = "当前浏览器不支持背景音乐";
        return;
      }
      musicToggle.setAttribute("aria-pressed", "true");
      if (musicLabel) musicLabel.textContent = "音乐中";
    });
  }

  // ---------- scroll progress + top bar state ----------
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
