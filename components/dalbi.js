/**
 * Dalbi — Animated Portfolio Companion
 * Uses the existing generated sprite sheet & animation metadata from
 * assets/dalbi/dokkaebi-companion/ without modifying or regenerating assets.
 * Loaded as a classic script so index.html works over both http:// and file://.
 */
(function () {
  'use strict';

  const Portfolio = (window.Portfolio = window.Portfolio || {});

  const ASSET_BASE = 'assets/dalbi/dokkaebi-companion';
  const MASTER_SHEET_URL = `${ASSET_BASE}/sheets/dalbi_master_sheet.png`;
  const METADATA_URL = `${ASSET_BASE}/dalbi_spritesheet.json`;
  const STORAGE_KEY = 'dalbi-companion-prefs-v1';

  // Exact metadata copied from dalbi_spritesheet.json so file:// (where fetch is
  // blocked by CORS) uses identical coordinates, durations, and repeat flags.
  const FALLBACK_METADATA = (() => {
    const specs = [
      ['idle', 'Idle Float', 0, -1, [260, 260, 260, 260]],
      ['blink', 'Blink', 48, 0, [220, 80, 90, 120]],
      ['happy', 'Happy', 96, -1, [180, 180, 180, 180]],
      ['curious', 'Curious', 144, -1, [240, 240, 240, 240]],
      ['mischievous', 'Mischievous', 192, -1, [220, 220, 220, 220]],
      ['surprised', 'Surprised', 240, 0, [90, 110, 180, 160]],
      ['talking', 'Talking', 288, -1, [130, 130, 130, 130]],
      ['annoyed', 'Annoyed', 336, -1, [240, 240, 240, 240]],
      ['excited', 'Excited', 384, -1, [110, 110, 110, 110]],
      ['sleeping', 'Sleeping', 432, -1, [420, 420, 420, 420]],
    ];
    const frames = [];
    const frameTags = [];
    specs.forEach(([name, label, y, repeat, durations]) => {
      const from = frames.length;
      durations.forEach((duration, i) => {
        frames.push({
          filename: `${name}_${i}`,
          animation: name,
          frame: { x: i * 48, y, w: 48, h: 48 },
          duration,
        });
      });
      frameTags.push({ name, label, from, to: frames.length - 1, direction: 'forward', repeat });
    });
    return {
      character: {
        name: 'Dalbi',
        hangul: '달비',
        frameWidth: 48,
        frameHeight: 48,
      },
      frames,
      meta: {
        image: 'sheets/dalbi_master_sheet.png',
        size: { w: 192, h: 480 },
        frameWidth: 48,
        frameHeight: 48,
        frameTags,
      },
    };
  })();

  // Alias emotions not present in the 10 generated animations to the closest asset.
  const EMOTION_ALIASES = {
    thinking: 'curious',
  };

  function parseAnimations(metadata) {
    const map = {};
    const tags = metadata?.meta?.frameTags || [];
    const allFrames = metadata?.frames || [];
    for (const tag of tags) {
      const frames = allFrames
        .slice(tag.from, tag.to + 1)
        .map((fr) => ({
          x: fr.frame.x,
          y: fr.frame.y,
          w: fr.frame.w,
          h: fr.frame.h,
          duration: fr.duration,
        }));
      if (frames.length) {
        map[tag.name] = {
          name: tag.name,
          label: tag.label || tag.name,
          repeat: tag.repeat,
          frames,
        };
      }
    }
    return map;
  }

  /**
   * Reusable frame-accurate sprite animation player driven by dalbi_spritesheet.json.
   * Uses a single setTimeout per frame (never idle 60fps rAF polling).
   */
  class DalbiSpritePlayer {
    constructor(viewportEl, sheetEl, metadata, options = {}) {
      this.viewportEl = viewportEl;
      this.sheetEl = sheetEl;
      this.metadata = metadata;
      this.animations = parseAnimations(metadata);
      this.onComplete = options.onComplete || null;
      this.onStateChange = options.onStateChange || null;

      this.currentName = 'idle';
      this.frameIndex = 0;
      this.timer = null;
      this.paused = false;
      this.destroyed = false;

      this._applySheetMetrics();
      this.renderFrame();
    }

    _applySheetMetrics() {
      const w = this.metadata?.meta?.size?.w || 192;
      const h = this.metadata?.meta?.size?.h || 480;
      const fw = this.metadata?.meta?.frameWidth || 48;
      const fh = this.metadata?.meta?.frameHeight || 48;
      this.viewportEl.style.width = `${fw}px`;
      this.viewportEl.style.height = `${fh}px`;
      this.sheetEl.style.width = `${w}px`;
      this.sheetEl.style.height = `${h}px`;
      this.sheetEl.width = w;
      this.sheetEl.height = h;
    }

    updateMetadata(metadata) {
      if (this.destroyed || !metadata?.meta?.frameTags?.length) return;
      this.metadata = metadata;
      this.animations = parseAnimations(metadata);
      this._applySheetMetrics();
      this.frameIndex = 0;
      this.renderFrame();
      if (!this.paused) this._scheduleNext();
    }

    resolveName(name) {
      const mapped = EMOTION_ALIASES[name] || name;
      return this.animations[mapped] ? mapped : 'idle';
    }

    getAnimationNames() {
      return Object.keys(this.animations);
    }

    play(name, { restart = false, onComplete = null } = {}) {
      if (this.destroyed) return;
      const resolved = this.resolveName(name);
      if (!restart && this.currentName === resolved && this.timer !== null) {
        if (onComplete) this._onceCallback = onComplete;
        return;
      }

      this._clearTimer();
      const changed = this.currentName !== resolved;
      this.currentName = resolved;
      this.frameIndex = 0;
      this._onceCallback = onComplete;
      this.renderFrame();

      if (changed && this.onStateChange) {
        this.onStateChange(resolved);
      }

      if (!this.paused) {
        this._scheduleNext();
      } else if (this.animations[resolved]?.repeat === 0) {
        // Still complete one-shot transitions cleanly when motion is paused.
        const cb = this._onceCallback;
        this._onceCallback = null;
        if (cb) cb(resolved);
      }
    }

    setPaused(paused) {
      if (this.destroyed || this.paused === paused) return;
      this.paused = paused;
      if (paused) {
        this._clearTimer();
        // Rest on frame 0 (or frame 2 for blink/sleeping readability) when paused.
        this.frameIndex = 0;
        this.renderFrame();
      } else {
        this._scheduleNext();
      }
    }

    renderFrame() {
      const anim = this.animations[this.currentName] || this.animations.idle;
      if (!anim) return;
      const frame = anim.frames[this.frameIndex] || anim.frames[0];
      if (!frame) return;
      this.sheetEl.style.transform = `translate3d(${-frame.x}px, ${-frame.y}px, 0)`;
    }

    _scheduleNext() {
      this._clearTimer();
      if (this.destroyed || this.paused) return;
      const anim = this.animations[this.currentName];
      if (!anim || !anim.frames.length) return;
      const frame = anim.frames[this.frameIndex];
      const duration = Math.max(40, Number(frame?.duration) || 180);

      this.timer = setTimeout(() => {
        this.timer = null;
        if (this.destroyed || this.paused) return;
        const nextIndex = this.frameIndex + 1;
        if (nextIndex < anim.frames.length) {
          this.frameIndex = nextIndex;
          this.renderFrame();
          this._scheduleNext();
          return;
        }
        // End of strip
        if (anim.repeat === -1) {
          this.frameIndex = 0;
          this.renderFrame();
          this._scheduleNext();
        } else {
          const finishedName = anim.name;
          const cb = this._onceCallback;
          this._onceCallback = null;
          if (cb) {
            cb(finishedName);
          } else if (this.onComplete) {
            this.onComplete(finishedName);
          }
        }
      }, duration);
    }

    _clearTimer() {
      if (this.timer !== null) {
        clearTimeout(this.timer);
        this.timer = null;
      }
    }

    destroy() {
      this.destroyed = true;
      this._clearTimer();
      this._onceCallback = null;
    }
  }

  // Contextual lines synchronized with existing portfolio sections & future optional ones.
  const DIALOGUE = {
    arrival: [
      { text: 'Whoa! Someone entered the system!', accent: 'system', emotion: 'surprised', afterEmotion: 'idle' },
    ],
    about: [
      { text: "Let's discover who this human is!", accent: 'pink', emotion: 'curious', afterEmotion: 'curious' },
      { text: 'Full Stack Developer detected. Looks legit.', accent: 'white', emotion: 'curious', afterEmotion: 'idle' },
    ],
    skills: [
      { text: 'Hmm... Interesting abilities detected!', accent: 'pink', emotion: 'thinking', afterEmotion: 'curious' },
      { text: 'Tap any skill row to inspect the loadout.', accent: 'white', emotion: 'curious', afterEmotion: 'idle' },
    ],
    progress: [
      { text: 'Oooh, new skills actively leveling up!', accent: 'pink', emotion: 'excited', afterEmotion: 'excited' },
    ],
    projects: [
      { text: 'Wait! He actually built these?!', accent: 'pink', emotion: 'excited', afterEmotion: 'excited' },
    ],
    contact: [
      { text: "Interested in collaborating? Don't be shy!", accent: 'pink', emotion: 'happy', afterEmotion: 'happy' },
    ],
    statusOpen: [
      { text: 'Attribute archive unlocked! Look at those specs.', accent: 'pink', emotion: 'excited', afterEmotion: 'excited' },
    ],
    pokeHappy: [
      { text: 'Hehe! Ready to explore the status window?', accent: 'pink', emotion: 'happy', afterEmotion: 'idle' },
    ],
    pokeMischievous: [
      { text: "Careful—I'm the one running this broadcast.", accent: 'pink', emotion: 'mischievous', afterEmotion: 'idle' },
    ],
    pokeAnnoyed: [
      { text: "Stop poking me, human! I'm supervising!", accent: 'pink', emotion: 'annoyed', afterEmotion: 'annoyed' },
    ],
    motionOff: [
      { text: 'Hey! You paused my floating vibe.', accent: 'pink', emotion: 'annoyed', afterEmotion: 'annoyed' },
    ],
    motionOn: [
      { text: 'Holographic float restored! Much better.', accent: 'pink', emotion: 'happy', afterEmotion: 'idle' },
    ],
    wake: [
      { text: "Wah—! I wasn't sleeping. Just buffering!", accent: 'pink', emotion: 'surprised', afterEmotion: 'idle' },
    ],
    panels: {
      frontend: { text: 'Frontend gear! Pixels, layout, and motion.', accent: 'white', emotion: 'curious', afterEmotion: 'curious' },
      backend: { text: 'Backend core: PHP, Laravel, WordPress.', accent: 'white', emotion: 'thinking', afterEmotion: 'curious' },
      database: { text: 'MySQL vault secured. Queries stay tidy.', accent: 'white', emotion: 'curious', afterEmotion: 'idle' },
      tools: { text: 'AI agents & prompt craft? That is my lane.', accent: 'pink', emotion: 'mischievous', afterEmotion: 'idle' },
      progress: { text: 'Wait—TypeScript AND mobile dev next?!', accent: 'pink', emotion: 'excited', afterEmotion: 'excited' },
    },
  };

  const INACTIVITY_MS = 25000;
  const BLINK_INTERVAL_MS = 7500;
  const AUTO_HIDE_MS = 6500;
  const TYPE_CHAR_MS = 26;

  function loadPrefs() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { muted: false, minimized: false };
      const parsed = JSON.parse(raw);
      return {
        muted: Boolean(parsed.muted),
        minimized: Boolean(parsed.minimized),
      };
    } catch {
      return { muted: false, minimized: false };
    }
  }

  function savePrefs(prefs) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage errors (private mode / restricted file:// origins).
    }
  }

  function createIconSvg(pathD) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('width', '14');
    svg.setAttribute('height', '14');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.6');
    svg.setAttribute('stroke-linecap', 'square');
    svg.setAttribute('stroke-linejoin', 'miter');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', pathD);
    svg.append(path);
    return svg;
  }

  function mountDalbi(options = {}) {
    // Prevent duplicate widgets if remounted.
    const existing = document.getElementById('dalbi-companion');
    if (existing) {
      if (typeof existing.__dalbiDestroy === 'function') existing.__dalbiDestroy();
      else existing.remove();
    }

    const isMotionEnabled = options.isMotionEnabled || (() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const announce = options.announce || ((msg) => {
      const el = document.getElementById('system-announcer');
      if (el) el.textContent = msg;
    });

    const prefs = loadPrefs();
    let muted = prefs.muted;
    let minimized = prefs.minimized;
    let currentSection = 'about';
    let currentPanelId = null;
    let seenSections = new Set();
    let isSleeping = false;
    let pokeCount = 0;
    let pokeResetTimer = null;
    let inactivityTimer = null;
    let blinkTimer = null;
    let bubbleHideTimer = null;
    let typeTimer = null;
    let fullText = '';
    let typing = false;
    let targetAfterEmotion = 'idle';
    let activeBubbleOpen = false;
    let destroyed = false;
    let scrollRafId = null;
    let currentOffsetY = 0;
    let targetOffsetY = 0;

    // ── DOM structure ───────────────────────────────────────────────
    const root = document.createElement('aside');
    root.id = 'dalbi-companion';
    root.className = 'dalbi-companion';
    root.setAttribute('aria-label', 'Dalbi interactive companion');

    // Speech bubble (manga panel: black fill, thin white angular border, tail -> Dalbi)
    const bubble = document.createElement('div');
    bubble.className = 'dalbi-bubble';
    bubble.id = 'dalbi-bubble';
    bubble.setAttribute('role', 'region');
    bubble.setAttribute('aria-label', 'Dalbi dialogue');
    bubble.hidden = true;

    const bubbleFrame = document.createElement('div');
    bubbleFrame.className = 'dalbi-bubble__frame';
    bubbleFrame.setAttribute('aria-hidden', 'true');

    const bubbleInner = document.createElement('div');
    bubbleInner.className = 'dalbi-bubble__inner';

    const bubbleHeader = document.createElement('div');
    bubbleHeader.className = 'dalbi-bubble__header';

    const speaker = document.createElement('span');
    speaker.className = 'dalbi-bubble__speaker';
    speaker.textContent = 'DALBI // 달비';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'dalbi-bubble__close';
    closeBtn.setAttribute('aria-label', 'Close dialogue');
    closeBtn.textContent = '×';

    bubbleHeader.append(speaker, closeBtn);

    const bubbleText = document.createElement('p');
    bubbleText.className = 'dalbi-bubble__text';

    const bubbleTail = document.createElement('span');
    bubbleTail.className = 'dalbi-bubble__tail';
    bubbleTail.setAttribute('aria-hidden', 'true');

    bubbleInner.append(bubbleHeader, bubbleText);
    bubble.append(bubbleFrame, bubbleInner, bubbleTail);

    // Compact controls row (Mute + Minimize)
    const controls = document.createElement('div');
    controls.className = 'dalbi-controls';

    const muteBtn = document.createElement('button');
    muteBtn.type = 'button';
    muteBtn.className = 'dalbi-ctrl';
    muteBtn.setAttribute('aria-pressed', String(muted));
    muteBtn.setAttribute('aria-label', muted ? 'Unmute Dalbi dialogue' : 'Mute Dalbi dialogue');
    muteBtn.title = muted ? 'Unmute dialogue' : 'Mute dialogue';

    const minBtn = document.createElement('button');
    minBtn.type = 'button';
    minBtn.className = 'dalbi-ctrl';
    minBtn.setAttribute('aria-label', 'Minimize Dalbi companion');
    minBtn.title = 'Minimize Dalbi';
    minBtn.append(createIconSvg('M3 9h10'));

    controls.append(muteBtn, minBtn);

    // Sprite interactive button
    const spriteBtn = document.createElement('button');
    spriteBtn.type = 'button';
    spriteBtn.className = 'dalbi-sprite-btn';
    spriteBtn.setAttribute('aria-label', 'Talk to Dalbi');
    spriteBtn.setAttribute('aria-expanded', 'false');
    spriteBtn.setAttribute('aria-controls', 'dalbi-bubble');

    const floatWrap = document.createElement('span');
    floatWrap.className = 'dalbi-float';
    floatWrap.setAttribute('aria-hidden', 'true');

    const scaleWrap = document.createElement('span');
    scaleWrap.className = 'dalbi-scale';

    const viewport = document.createElement('span');
    viewport.className = 'dalbi-viewport';

    const sheetImg = document.createElement('img');
    sheetImg.className = 'dalbi-sheet';
    sheetImg.src = MASTER_SHEET_URL;
    sheetImg.alt = '';
    sheetImg.decoding = 'async';
    sheetImg.draggable = false;

    viewport.append(sheetImg);
    scaleWrap.append(viewport);
    floatWrap.append(scaleWrap);
    spriteBtn.append(floatWrap);

    // Restored-state dock: sprite on top so bubble tail points directly at Dalbi;
    // compact controls sit neatly beneath his feet.
    const bodyDock = document.createElement('div');
    bodyDock.className = 'dalbi-dock';
    bodyDock.append(spriteBtn, controls);

    // Minimized restore pill
    const restoreBtn = document.createElement('button');
    restoreBtn.type = 'button';
    restoreBtn.className = 'dalbi-restore';
    restoreBtn.setAttribute('aria-label', 'Restore Dalbi companion');
    restoreBtn.hidden = true;
    const restoreDot = document.createElement('span');
    restoreDot.className = 'dalbi-restore__dot';
    restoreDot.setAttribute('aria-hidden', 'true');
    const restoreLabel = document.createElement('span');
    restoreLabel.textContent = '[ DALBI ]';
    restoreBtn.append(restoreDot, restoreLabel);

    root.append(bubble, bodyDock, restoreBtn);
    document.body.append(root);

    // ── Sprite player ───────────────────────────────────────────────
    const player = new DalbiSpritePlayer(viewport, sheetImg, FALLBACK_METADATA, {
      onComplete: (finishedName) => {
        if (destroyed) return;
        if (finishedName === 'blink' || finishedName === 'surprised') {
          if (!isSleeping && !typing) {
            player.play(targetAfterEmotion === 'idle' ? 'idle' : targetAfterEmotion);
          }
        }
      },
      onStateChange: (animName) => {
        root.dataset.emotion = animName;
        // Brief micro-settle pop on emotion change (no random wobble).
        if (isMotionEnabled() && !minimized) {
          scaleWrap.classList.remove('is-reacting');
          void scaleWrap.offsetWidth;
          scaleWrap.classList.add('is-reacting');
        }
      },
    });
    root.dataset.emotion = 'idle';

    // Load live metadata over http/https so edits to dalbi_spritesheet.json reflect automatically.
    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      fetch(METADATA_URL)
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          if (json && !destroyed) player.updateMetadata(json);
        })
        .catch(() => { /* fallback metadata already matches */ });
    }

    // ── Helpers ─────────────────────────────────────────────────────
    function syncMuteButton() {
      muteBtn.setAttribute('aria-pressed', String(muted));
      muteBtn.setAttribute('aria-label', muted ? 'Unmute Dalbi dialogue' : 'Mute Dalbi dialogue');
      muteBtn.title = muted ? 'Unmute dialogue' : 'Mute dialogue';
      muteBtn.replaceChildren(
        createIconSvg(
          muted
            ? 'M2 6h3l4-3v10l-4-3H2zM11 6l4 4M15 6l-4 4'
            : 'M2 6h3l4-3v10l-4-3H2zM11.5 5.2a4 4 0 0 1 0 5.6M13.5 3.2a6.8 6.8 0 0 1 0 9.6',
        ),
      );
      root.classList.toggle('is-muted', muted);
    }

    function syncMinimized() {
      root.classList.toggle('is-minimized', minimized);
      bodyDock.hidden = minimized;
      restoreBtn.hidden = !minimized;
      if (minimized) {
        closeBubble({ resetEmotion: false });
        player.setPaused(true);
        stopBlinkLoop();
        cancelScrollRaf();
      } else {
        syncMotionState();
        resetInactivity();
        scheduleScrollFollow();
      }
    }

    function syncMotionState() {
      const enabled = isMotionEnabled();
      root.classList.toggle('is-static', !enabled);
      player.setPaused(!enabled || document.hidden || minimized);
      if (enabled && !document.hidden && !minimized) {
        startBlinkLoop();
      } else {
        stopBlinkLoop();
      }
    }

    function stopTyping() {
      if (typeTimer !== null) {
        clearTimeout(typeTimer);
        typeTimer = null;
      }
      typing = false;
      bubble.classList.remove('is-typing');
    }

    function finishTyping() {
      stopTyping();
      bubbleText.textContent = fullText;
      if (!isSleeping) {
        player.play(targetAfterEmotion);
      }
    }

    function clearBubbleHide() {
      if (bubbleHideTimer !== null) {
        clearTimeout(bubbleHideTimer);
        bubbleHideTimer = null;
      }
    }

    function closeBubble({ resetEmotion = true } = {}) {
      stopTyping();
      clearBubbleHide();
      activeBubbleOpen = false;
      bubble.hidden = true;
      spriteBtn.setAttribute('aria-expanded', 'false');
      if (resetEmotion && !isSleeping) {
        targetAfterEmotion = 'idle';
        player.play('idle');
      }
    }

    function say(entry, { autoHide = true, force = false, startWithEmotion = false } = {}) {
      if (destroyed || minimized || !entry) return;
      const line = typeof entry === 'string' ? { text: entry, emotion: 'talking', afterEmotion: 'idle' } : entry;
      targetAfterEmotion = player.resolveName(line.afterEmotion || 'idle');

      // Always reflect emotion even when dialogue is muted.
      if (muted && !force) {
        player.play(line.emotion || targetAfterEmotion);
        return;
      }

      stopTyping();
      clearBubbleHide();

      fullText = line.text;
      bubble.dataset.accent = line.accent === 'white' ? 'white' : 'pink';
      bubble.hidden = false;
      activeBubbleOpen = true;
      spriteBtn.setAttribute('aria-expanded', 'true');

      const playTalkAndType = () => {
        if (destroyed || minimized || !activeBubbleOpen) return;
        const instant = !isMotionEnabled();
        if (instant) {
          bubbleText.textContent = fullText;
          typing = false;
          bubble.classList.remove('is-typing');
          player.play(targetAfterEmotion === 'idle' ? line.emotion || 'idle' : targetAfterEmotion);
          if (autoHide) {
            bubbleHideTimer = setTimeout(() => closeBubble(), AUTO_HIDE_MS);
          }
          return;
        }

        typing = true;
        bubble.classList.add('is-typing');
        bubbleText.textContent = '';
        player.play('talking');

        let idx = 0;
        const step = () => {
          if (destroyed || !typing) return;
          idx += 1;
          bubbleText.textContent = fullText.slice(0, idx);
          if (idx < fullText.length) {
            const ch = fullText[idx - 1];
            const pause = ch === '!' || ch === '?' || ch === '.' ? 130 : ch === ',' ? 70 : TYPE_CHAR_MS;
            typeTimer = setTimeout(step, pause);
          } else {
            typing = false;
            typeTimer = null;
            bubble.classList.remove('is-typing');
            player.play(targetAfterEmotion);
            if (autoHide) {
              bubbleHideTimer = setTimeout(() => closeBubble(), AUTO_HIDE_MS);
            }
          }
        };
        typeTimer = setTimeout(step, 40);
      };

      // If entry demands a one-shot emotion first (e.g., initial arrival surprised),
      // play that strip once and segue into talking.
      const lead = line.emotion ? player.resolveName(line.emotion) : null;
      if (startWithEmotion && lead && player.animations[lead]?.repeat === 0 && isMotionEnabled()) {
        player.play(lead, { restart: true, onComplete: playTalkAndType });
      } else {
        playTalkAndType();
      }
    }

    // ── Idle blink loop (deterministic, subtle) ─────────────────────
    function startBlinkLoop() {
      stopBlinkLoop();
      blinkTimer = setInterval(() => {
        if (destroyed || document.hidden || minimized || !isMotionEnabled()) return;
        if (!isSleeping && !typing && player.currentName === 'idle') {
          player.play('blink', {
            restart: true,
            onComplete: () => {
              if (!isSleeping && !typing && player.currentName === 'blink') {
                player.play('idle');
              }
            },
          });
        }
      }, BLINK_INTERVAL_MS);
    }

    function stopBlinkLoop() {
      if (blinkTimer !== null) {
        clearInterval(blinkTimer);
        blinkTimer = null;
      }
    }

    // ── Inactivity → sleeping ───────────────────────────────────────
    function resetInactivity() {
      if (inactivityTimer !== null) clearTimeout(inactivityTimer);
      if (isSleeping && !minimized) {
        isSleeping = false;
        root.classList.remove('is-sleeping');
        player.play('surprised', {
          restart: true,
          onComplete: () => {
            if (!isSleeping && !typing) player.play('idle');
          },
        });
      }
      if (destroyed || minimized) return;
      inactivityTimer = setTimeout(() => {
        if (destroyed || minimized || document.hidden) return;
        isSleeping = true;
        root.classList.add('is-sleeping');
        closeBubble({ resetEmotion: false });
        player.play('sleeping');
      }, INACTIVITY_MS);
    }

    // ── Scroll-following position (rAF only while interpolating) ────
    function computeTargetOffsetY() {
      const vh = window.innerHeight || 800;
      const docH = Math.max(document.documentElement.scrollHeight - vh, 1);
      const progress = Math.min(1, Math.max(0, window.scrollY / docH));
      // Gentle vertical travel that never hides content or leaves viewport.
      const maxTravel = vh < 640 ? 22 : Math.min(72, Math.round(vh * 0.08));
      const sectionShift =
        currentSection === 'skills' ? -10 : currentSection === 'projects' ? -14 : currentSection === 'contact' ? 6 : 0;
      return Math.round(-progress * maxTravel + sectionShift);
    }

    function applyOffset(y) {
      root.style.setProperty('--dalbi-scroll-y', `${y.toFixed(1)}px`);
    }

    function cancelScrollRaf() {
      if (scrollRafId !== null) {
        cancelAnimationFrame(scrollRafId);
        scrollRafId = null;
      }
    }

    function scheduleScrollFollow() {
      if (destroyed || minimized) return;
      targetOffsetY = computeTargetOffsetY();
      if (!isMotionEnabled()) {
        cancelScrollRaf();
        currentOffsetY = targetOffsetY;
        applyOffset(currentOffsetY);
        return;
      }
      if (scrollRafId !== null) return;
      const tick = () => {
        scrollRafId = null;
        if (destroyed || minimized) return;
        const delta = targetOffsetY - currentOffsetY;
        if (Math.abs(delta) < 0.4) {
          currentOffsetY = targetOffsetY;
          applyOffset(currentOffsetY);
          return;
        }
        currentOffsetY += delta * 0.14;
        applyOffset(currentOffsetY);
        scrollRafId = requestAnimationFrame(tick);
      };
      scrollRafId = requestAnimationFrame(tick);
    }

    // ── Section detection ───────────────────────────────────────────
    const sectionSpecs = [
      { key: 'about', selector: '#about, #character-status' },
      { key: 'skills', selector: '#skills-section, #attributes' },
      { key: 'projects', selector: '#projects' },
      { key: 'contact', selector: '#contact, .system-footer' },
    ];
    const observedSections = [];
    for (const spec of sectionSpecs) {
      const el = document.querySelector(spec.selector);
      if (el) observedSections.push({ key: spec.key, el });
    }

    function setActiveSection(key, { speakOnFirstVisit = false } = {}) {
      if (currentSection === key) return;
      currentSection = key;
      if (key !== 'skills') currentPanelId = null;
      root.dataset.section = key;
      scheduleScrollFollow();

      if (isSleeping || minimized || !speakOnFirstVisit) return;
      if (seenSections.has(key)) return;
      seenSections.add(key);

      const line = DIALOGUE[key]?.[0];
      if (line) {
        say(line, { autoHide: true });
      }
    }

    let sectionObserver = null;
    if ('IntersectionObserver' in window && observedSections.length) {
      sectionObserver = new IntersectionObserver(
        (entries) => {
          let best = null;
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            if (!best || entry.intersectionRatio > best.intersectionRatio) best = entry;
          }
          if (!best) return;
          const match = observedSections.find((s) => s.el === best.target);
          if (match) setActiveSection(match.key, { speakOnFirstVisit: seenSections.size > 0 });
        },
        { threshold: [0.22, 0.5], rootMargin: '-10% 0px -15% 0px' },
      );
      for (const s of observedSections) sectionObserver.observe(s.el);
    }

    // ── Event handlers ──────────────────────────────────────────────
    function handleSpriteClick() {
      if (isSleeping) {
        isSleeping = false;
        root.classList.remove('is-sleeping');
        resetInactivity();
        say(DIALOGUE.wake[0], { autoHide: true, startWithEmotion: true });
        announce('Dalbi woke up: ' + DIALOGUE.wake[0].text);
        return;
      }

      resetInactivity();
      pokeCount += 1;
      clearTimeout(pokeResetTimer);
      pokeResetTimer = setTimeout(() => {
        pokeCount = 0;
      }, 6000);

      let entry;
      if (pokeCount >= 4) {
        entry = DIALOGUE.pokeAnnoyed[0];
        pokeCount = 0;
      } else if (pokeCount === 3) {
        entry = DIALOGUE.pokeMischievous[0];
      } else if (currentPanelId && DIALOGUE.panels[currentPanelId] && pokeCount === 2) {
        entry = DIALOGUE.panels[currentPanelId];
      } else if (activeBubbleOpen && !typing && pokeCount === 1) {
        closeBubble();
        announce('Dalbi dialogue closed.');
        return;
      } else {
        const list = DIALOGUE[currentSection] || DIALOGUE.pokeHappy;
        entry = pokeCount === 1 ? list[0] : DIALOGUE.pokeHappy[0];
      }

      say(entry, { autoHide: false, force: false });
      if (!muted) announce('Dalbi says: ' + entry.text);
    }

    function handleBubbleClick() {
      if (typing) finishTyping();
    }

    function handleCloseClick(event) {
      event.stopPropagation();
      closeBubble();
      announce('Dalbi dialogue closed.');
    }

    function handleMuteClick() {
      muted = !muted;
      savePrefs({ muted, minimized });
      syncMuteButton();
      if (muted) {
        closeBubble();
        announce('Dalbi dialogue muted.');
      } else {
        resetInactivity();
        say(DIALOGUE.pokeHappy[0], { autoHide: true });
        announce('Dalbi dialogue unmuted.');
      }
    }

    function handleMinimizeClick() {
      minimized = true;
      savePrefs({ muted, minimized });
      syncMinimized();
      announce('Dalbi companion minimized.');
      restoreBtn.focus();
    }

    function handleRestoreClick() {
      minimized = false;
      savePrefs({ muted, minimized });
      syncMinimized();
      player.play('surprised', {
        restart: true,
        onComplete: () => {
          if (!isSleeping && !typing) player.play('idle');
        },
      });
      announce('Dalbi companion restored.');
      spriteBtn.focus();
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape' && activeBubbleOpen) {
        closeBubble();
      }
      resetInactivity();
    }

    function handleScroll() {
      resetInactivity();
      scheduleScrollFollow();
    }

    function handleResize() {
      scheduleScrollFollow();
    }

    function handleVisibility() {
      syncMotionState();
      if (!document.hidden) resetInactivity();
    }

    function handleActivity() {
      if (!document.hidden) resetInactivity();
    }

    // Track which attribute panel the user interacts with for richer context.
    function handlePanelFocus(event) {
      const panel = event.target.closest?.('.holo-window[data-group]');
      if (panel) currentPanelId = panel.dataset.group;
    }

    spriteBtn.addEventListener('click', handleSpriteClick);
    bubble.addEventListener('click', handleBubbleClick);
    closeBtn.addEventListener('click', handleCloseClick);
    muteBtn.addEventListener('click', handleMuteClick);
    minBtn.addEventListener('click', handleMinimizeClick);
    restoreBtn.addEventListener('click', handleRestoreClick);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);
    document.addEventListener('pointerdown', handleActivity, { passive: true });
    document.addEventListener('focusin', handlePanelFocus);

    // ── Public notification hook for portfolio interactions ─────────
    function notify(eventType, detail = {}) {
      if (destroyed) return;
      if (eventType === 'motion-toggle') {
        const enabled = Boolean(detail.enabled);
        syncMotionState();
        if (!enabled) {
          say(DIALOGUE.motionOff[0], { autoHide: true });
        } else {
          resetInactivity();
          say(DIALOGUE.motionOn[0], { autoHide: true });
        }
        return;
      }

      if (minimized) return;
      resetInactivity();

      if (eventType === 'status-open') {
        seenSections.add('skills');
        currentSection = 'skills';
        root.dataset.section = 'skills';
        scheduleScrollFollow();
        say(DIALOGUE.statusOpen[0], { autoHide: true });
      } else if (eventType === 'skill') {
        const groupId = detail.groupId || null;
        if (groupId) currentPanelId = groupId;
        const skillName = detail.skillName || '';
        const panelLine = groupId && DIALOGUE.panels[groupId];
        if (/AI/i.test(skillName)) {
          say({ text: `${skillName}? Now we're talking my language.`, accent: 'pink', emotion: 'mischievous', afterEmotion: 'idle' }, { autoHide: true });
        } else if (detail.status === 'acquiring') {
          say({ text: `Oooh, ${skillName} is leveling up!`, accent: 'pink', emotion: 'excited', afterEmotion: 'excited' }, { autoHide: true });
        } else if (panelLine) {
          say({ ...panelLine, text: `${skillName} equipped! ${panelLine.text}` }, { autoHide: true });
        } else {
          say(DIALOGUE.pokeHappy[0], { autoHide: true });
        }
      } else if (eventType === 'contact-link') {
        say(DIALOGUE.contact[0], { autoHide: true });
      }
    }

    // ── Initial boot sequence ───────────────────────────────────────
    root.dataset.section = currentSection;
    syncMuteButton();
    syncMinimized();
    applyOffset(computeTargetOffsetY());
    currentOffsetY = computeTargetOffsetY();
    seenSections.add('about');

    let arrivalTimer = null;
    if (!minimized) {
      resetInactivity();
      arrivalTimer = setTimeout(() => {
        if (destroyed || minimized) return;
        say(DIALOGUE.arrival[0], { autoHide: true, startWithEmotion: true });
      }, 650);
    }

    // ── Cleanup ─────────────────────────────────────────────────────
    function destroy() {
      if (destroyed) return;
      destroyed = true;
      clearTimeout(arrivalTimer);
      clearTimeout(pokeResetTimer);
      clearTimeout(inactivityTimer);
      clearBubbleHide();
      stopTyping();
      stopBlinkLoop();
      cancelScrollRaf();
      if (sectionObserver) sectionObserver.disconnect();
      spriteBtn.removeEventListener('click', handleSpriteClick);
      bubble.removeEventListener('click', handleBubbleClick);
      closeBtn.removeEventListener('click', handleCloseClick);
      muteBtn.removeEventListener('click', handleMuteClick);
      minBtn.removeEventListener('click', handleMinimizeClick);
      restoreBtn.removeEventListener('click', handleRestoreClick);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      document.removeEventListener('pointerdown', handleActivity);
      document.removeEventListener('focusin', handlePanelFocus);
      player.destroy();
      root.remove();
    }

    root.__dalbiDestroy = destroy;

    return {
      root,
      player,
      say,
      notify,
      syncMotionState,
      setEmotion: (name) => player.play(name),
      destroy,
    };
  }

  Portfolio.DalbiSpritePlayer = DalbiSpritePlayer;
  Portfolio.mountDalbi = mountDalbi;
})();
