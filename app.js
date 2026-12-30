/**
 * Portfolio behavior. Uses classic scripts (no ES modules) so opening index.html
 * directly from disk (file://) works without a server as well as over HTTP.
 * On load, interactive components replace the pre-rendered static fallback markup.
 */
(function () {
  'use strict';

  const {
    attributeGroups,
    bootMessages,
    character,
    externalLinks,
    notifications,
    systemConfig,
    createAttributePanel,
    createBootLog,
    createCharacterWindow,
    createNotification,
    mountDalbi,
  } = window.Portfolio;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const suppressedTriggers = new WeakSet();
  const activeEntrances = new Set();
  let motionOverride = null; // null = follow OS preference; true/false = explicit user choice
  let entranceFailsafeTimer;
  let dalbi = null;

  const EASE_OUT = 'cubic-bezier(0.16, 1, 0.3, 1)';
  const REST_GLOW =
    'drop-shadow(0 0 14px rgba(54, 204, 255, 0.26)) drop-shadow(0 16px 34px rgba(0, 6, 22, 0.72))';
  // Opacity stays 1 throughout so content is never invisible before first paint,
  // on suspended timelines, or under headless capture tools.
  const MATERIALIZE_FROM = {
    opacity: 1,
    transform: 'translateY(10px) scale(0.99)',
    filter: `blur(8px) brightness(1.45) ${REST_GLOW}`,
  };
  const MATERIALIZE_TO = {
    opacity: 1,
    transform: 'translateY(0) scale(1)',
    filter: `blur(0px) brightness(1) ${REST_GLOW}`,
  };

  function isMotionEnabled() {
    return motionOverride !== null ? motionOverride : !prefersReducedMotion.matches;
  }

  function cancelEntrances() {
    clearTimeout(entranceFailsafeTimer);
    for (const anim of activeEntrances) {
      try { anim.cancel(); } catch (_) { /* already finished */ }
    }
    activeEntrances.clear();
  }

  function runEntrance(element, keyframes, options) {
    if (!element || typeof element.animate !== 'function') return;
    const anim = element.animate(keyframes, { ...options, fill: 'backwards' });
    activeEntrances.add(anim);
    anim.finished.then(
      () => activeEntrances.delete(anim),
      () => activeEntrances.delete(anim),
    );
  }

  function scheduleEntranceFailsafe(maxDurationMs) {
    clearTimeout(entranceFailsafeTimer);
    entranceFailsafeTimer = setTimeout(() => cancelEntrances(), maxDurationMs);
  }

  function playMaterialize(stage) {
    cancelEntrances();
    let maxEnd = 600;

    for (const line of stage.querySelectorAll('.boot-line')) {
      const rawDelay = line.style.getPropertyValue('--boot-delay').trim();
      const delay = rawDelay.endsWith('ms')
        ? parseFloat(rawDelay) || 0
        : (parseFloat(rawDelay) || 0) * 1000;
      maxEnd = Math.max(maxEnd, delay + 420);
      runEntrance(
        line,
        [
          { opacity: 1, transform: 'translateY(-4px)', filter: 'blur(3px)' },
          { opacity: 1, transform: 'translateY(0)', filter: 'blur(0px)' },
        ],
        { duration: 420, delay, easing: EASE_OUT },
      );
    }

    runEntrance(
      stage.querySelector('.attributes-section__header'),
      [
        { opacity: 1, transform: 'translateY(8px)', filter: 'blur(4px)' },
        { opacity: 1, transform: 'translateY(0)', filter: 'blur(0px)' },
      ],
      { duration: 460, delay: 100, easing: EASE_OUT },
    );

    for (const win of stage.querySelectorAll('.holo-window')) {
      const index = Number(win.style.getPropertyValue('--panel-index')) || 0;
      const delay = 60 + index * 55;
      maxEnd = Math.max(maxEnd, delay + 480);
      runEntrance(win, [MATERIALIZE_FROM, MATERIALIZE_TO], {
        duration: 480,
        delay,
        easing: EASE_OUT,
      });
    }

    scheduleEntranceFailsafe(maxEnd + 120);
  }

  function syncMotionPreference() {
    const enabled = isMotionEnabled();
    document.documentElement.classList.toggle('motion-enabled', enabled);
    const toggle = document.getElementById('motion-toggle');
    if (toggle) {
      toggle.setAttribute('aria-pressed', String(enabled));
      toggle.textContent = enabled ? '[ SYSTEM MOTION: ON ]' : '[ SYSTEM MOTION: OFF ]';
    }
    if (!enabled) {
      cancelEntrances();
      const stage = document.querySelector('.system-stage');
      if (stage) stage.classList.add('is-materialized');
    }
  }

  function wireMotionToggle() {
    const toggle = document.getElementById('motion-toggle');
    if (!toggle) return;
    toggle.addEventListener('click', () => {
      motionOverride = !isMotionEnabled();
      syncMotionPreference();
      const announcer = document.getElementById('system-announcer');
      if (announcer) {
        announcer.textContent = isMotionEnabled() ? 'Decorative system motion enabled.' : 'Decorative system motion paused.';
      }
      if (dalbi) dalbi.notify('motion-toggle', { enabled: isMotionEnabled() });
    });
    syncMotionPreference();
  }

  if (typeof prefersReducedMotion.addEventListener === 'function') {
    prefersReducedMotion.addEventListener('change', () => {
      if (motionOverride === null) {
        syncMotionPreference();
        if (dalbi) dalbi.syncMotionState();
      }
    });
  }

  function mountInterface() {
    const bootMount = document.getElementById('boot-log-mount');
    const noteMount = document.getElementById('notifications-mount');
    const characterMount = document.getElementById('character-mount');
    const attributesMount = document.getElementById('attributes-mount');

    // Channel hero (components/channel.js) replaced the boot log, floating
    // notifications and holo character window; mounts may be absent.
    if (bootMount) bootMount.replaceChildren(createBootLog(bootMessages));
    if (noteMount) noteMount.replaceChildren(...notifications.map((note, index) => createNotification(note, index)));

    let characterWindow = null;
    if (characterMount) {
      characterWindow = createCharacterWindow(character, systemConfig);
      characterMount.replaceChildren(characterWindow.root);
    }

    const panels = attributeGroups.map((group, index) => {
      const panel = createAttributePanel(group);
      panel.root.style.setProperty('--panel-index', String(index + 1));
      wireSkillItems(panel.skillRefs, group);
      return panel.root;
    });
    attributesMount.replaceChildren(...panels);

    if (characterWindow) wireStatusButton(characterWindow.action);
    wireExternalLinks();
    wireMotionToggle();
    wireMaterialization();

    // Dalbi now hosts the channel hero (components/channel.js);
    // the floating companion is retired to avoid two Dalbis.
  }

  function setSkillDetail(ref, visible) {
    ref.detail.hidden = !visible;
    ref.trigger.setAttribute('aria-expanded', String(visible));
    ref.item.classList.toggle('is-revealed', visible);

    const panel = ref.item.closest('.holo-window');
    if (panel) {
      panel.classList.toggle('is-skill-active', Boolean(panel.querySelector('.skill.is-revealed')));
    }
  }

  function wireSkillItems(refs, group) {
    refs.forEach((ref, index) => {
      const { item, trigger } = ref;
      const skill = group?.skills?.[index];
      const isPinned = () => item.classList.contains('is-pinned');

      trigger.addEventListener('click', () => {
        const nextPinned = !isPinned();
        suppressedTriggers.delete(trigger);
        item.classList.toggle('is-pinned', nextPinned);
        setSkillDetail(ref, nextPinned);
        if (nextPinned && dalbi && skill) {
          dalbi.notify('skill', { skillName: skill.name, groupId: group.id, status: skill.status });
        }
      });

      trigger.addEventListener('focus', () => {
        if (!isPinned() && !suppressedTriggers.has(trigger)) setSkillDetail(ref, true);
      });

      trigger.addEventListener('blur', () => {
        suppressedTriggers.delete(trigger);
        if (!isPinned()) setSkillDetail(ref, false);
      });

      item.addEventListener('pointerenter', (event) => {
        if (event.pointerType === 'mouse' && !isPinned() && !suppressedTriggers.has(trigger)) {
          setSkillDetail(ref, true);
        }
      });
      item.addEventListener('pointerleave', (event) => {
        suppressedTriggers.delete(trigger);
        if (event.pointerType === 'mouse' && !isPinned() && document.activeElement !== trigger) {
          setSkillDetail(ref, false);
        }
      });
    });
  }

  function wireStatusButton(button) {
    const stage = document.querySelector('.system-stage');
    const announcer = document.getElementById('system-announcer');
    const attributes = document.getElementById('attributes');
    let rebootTimer;

    button.addEventListener('click', () => {
      stage.classList.remove('is-rebooting');
      // Force a reflow so the scan sweep animation can replay cleanly.
      void stage.offsetWidth;
      stage.classList.add('is-rebooting');
      stage.classList.add('is-materialized');

      announcer.textContent = '[ SYSTEM ] DEVELOPMENT MODE ACTIVE — Attribute archive opened';

      clearTimeout(rebootTimer);
      rebootTimer = setTimeout(() => stage.classList.remove('is-rebooting'), 1100);

      if (isMotionEnabled()) {
        cancelEntrances();
        for (const win of stage.querySelectorAll('.holo-window')) {
          runEntrance(win, [MATERIALIZE_FROM, MATERIALIZE_TO], {
            duration: 540,
            easing: EASE_OUT,
          });
        }
        scheduleEntranceFailsafe(700);
        attributes.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        attributes.scrollIntoView({ block: 'start' });
      }
      attributes.focus({ preventScroll: true });
      if (dalbi) dalbi.notify('status-open');
    });
  }

  function wireMaterialization() {
    const stage = document.querySelector('.system-stage');
    let revealed = false;

    const revealStage = () => {
      if (revealed) return;
      revealed = true;
      stage.classList.add('is-materialized');
      if (isMotionEnabled()) playMaterialize(stage);
    };

    if (!isMotionEnabled() || !('IntersectionObserver' in window)) {
      revealStage();
      return;
    }

    const inInitialViewport = stage.getBoundingClientRect().top < window.innerHeight * 0.9;
    if (inInitialViewport) {
      revealStage();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            revealStage();
            observer.disconnect();
          }
        }
      },
      { threshold: 0.08 },
    );
    observer.observe(stage);
    setTimeout(revealStage, 1200);
  }

  function wireExternalLinks() {
    const github = document.getElementById('link-github');
    const linkedin = document.getElementById('link-linkedin');
    const byLabel = Object.fromEntries(externalLinks.map((link) => [link.label, link.href]));
    if (github && byLabel['GITHUB / @OUSSAMABEKKALI']) github.href = byLabel['GITHUB / @OUSSAMABEKKALI'];
    if (linkedin && byLabel['LINKEDIN / OUSSAMA BEKKALI']) linkedin.href = byLabel['LINKEDIN / OUSSAMA BEKKALI'];
    for (const link of [github, linkedin]) {
      if (link) {
        link.addEventListener('click', () => {
          if (dalbi) dalbi.notify('contact-link', { label: link.textContent });
        });
      }
    }
  }

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    for (const item of document.querySelectorAll('.skill.is-revealed')) {
      const trigger = item.querySelector('.skill-trigger');
      const detail = item.querySelector('.skill-detail');
      item.classList.remove('is-pinned', 'is-revealed');
      if (trigger) {
        trigger.setAttribute('aria-expanded', 'false');
        if (document.activeElement === trigger) suppressedTriggers.add(trigger);
      }
      if (detail) detail.hidden = true;
    }
    for (const panel of document.querySelectorAll('.holo-window.is-skill-active')) {
      panel.classList.remove('is-skill-active');
    }
  });

  mountInterface();
})();
