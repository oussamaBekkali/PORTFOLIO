document.documentElement.classList.add("js");

const materialize = document.querySelectorAll("[data-materialize]");
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const reducedMotion = motionPreference.matches;

if (reducedMotion || !("IntersectionObserver" in window)) {
  materialize.forEach((element) => element.classList.add("is-visible"));
} else {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.14, rootMargin: "0px 0px -36px 0px" },
  );

  materialize.forEach((element) => revealObserver.observe(element));
}

const systemModals = Array.from(document.querySelectorAll("[data-system-modal]"));
const modalOpeners = new WeakMap();
const fallbackInertStates = new WeakMap();

function openFallbackModal(modal) {
  const affected = Array.from(document.body.children).filter((element) => element !== modal);
  fallbackInertStates.set(
    modal,
    affected.map((element) => [element, element.inert]),
  );
  affected.forEach((element) => {
    element.inert = true;
  });
  modal.dataset.fallbackModal = "true";
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("open", "");
}

function finishSystemModal(modal) {
  delete modal.dataset.closing;

  const affected = fallbackInertStates.get(modal);
  if (affected) {
    affected.forEach(([element, wasInert]) => {
      element.inert = wasInert;
    });
    fallbackInertStates.delete(modal);
    delete modal.dataset.fallbackModal;
    modal.removeAttribute("aria-modal");
  }

  if (!systemModals.some((openModal) => openModal.open)) {
    document.documentElement.classList.remove("system-window-open");
  }

  const opener = modalOpeners.get(modal);
  const focusTarget = opener?.closest("[hidden]") ? companionToggle : opener;
  if (focusTarget?.isConnected) focusTarget.focus();
}

function openSystemModal(trigger) {
  const modal = document.getElementById(trigger.getAttribute("aria-controls"));
  if (!modal || modal.open) return;

  modalOpeners.set(modal, trigger);
  if (typeof modal.showModal === "function") {
    try {
      modal.showModal();
    } catch (error) {
      if (error?.name !== "NotAllowedError") throw error;
      openFallbackModal(modal);
    }
  } else {
    openFallbackModal(modal);
  }
  document.documentElement.classList.add("system-window-open");
  modal.querySelectorAll("[data-materialize]").forEach((element) => {
    element.classList.add("is-visible");
  });
  modal.querySelector("[data-close-window]")?.focus();
}

function closeSystemModal(modal) {
  if (!modal.open || modal.dataset.closing === "true") return;

  if (modal.dataset.fallbackModal === "true") {
    modal.removeAttribute("open");
    finishSystemModal(modal);
    return;
  }

  if (reducedMotion) {
    modal.close();
    return;
  }

  modal.dataset.closing = "true";
  window.setTimeout(() => {
    if (modal.open) modal.close();
  }, 170);
}

document.querySelectorAll("[data-open-window]").forEach((trigger) => {
  trigger.addEventListener("click", () => openSystemModal(trigger));
});

systemModals.forEach((modal) => {
  modal.querySelector("[data-close-window]")?.addEventListener("click", () => {
    closeSystemModal(modal);
  });
  modal.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeSystemModal(modal);
  });
  modal.addEventListener("click", (event) => {
    if (event.target !== modal) return;
    if (modal.dataset.fallbackModal === "true") {
      closeSystemModal(modal);
      return;
    }

    const bounds = modal.getBoundingClientRect();
    const outside =
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom;
    if (outside) closeSystemModal(modal);
  });
  modal.addEventListener("close", () => {
    finishSystemModal(modal);
  });
  modal.addEventListener("keydown", (event) => {
    if (modal.dataset.fallbackModal !== "true" || event.key !== "Tab") return;

    const focusable = Array.from(
      modal.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    );
    const first = focusable[0];
    const last = focusable.at(-1);
    if (!first || !last) {
      event.preventDefault();
    } else if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  const fallbackModal = systemModals.find(
    (modal) => modal.dataset.fallbackModal === "true" && modal.open,
  );
  if (!fallbackModal) return;

  event.preventDefault();
  closeSystemModal(fallbackModal);
});

const companion = document.querySelector(".companion");
const companionToggle = document.querySelector("[data-companion-toggle]");
const companionDialogue = document.querySelector("[data-companion-dialogue]");
const companionMessage = document.querySelector("[data-companion-message]");
const companionAnnouncement = document.querySelector("[data-companion-announcement]");
const companionClose = document.querySelector("[data-companion-close]");
const companionMute = document.querySelector("[data-companion-mute]");
const companionMinimize = document.querySelector("[data-companion-minimize]");
const companionRestore = document.querySelector("[data-companion-restore]");
const companionStatus = document.querySelector("[data-companion-status]");
const companionSections = ["top", "status", "about"]
  .map((id) => document.getElementById(id))
  .filter(Boolean);

const sectionExpressions = {
  top: "curious",
  status: "thinking",
  about: "curious",
};

const automaticDialogue = {
  top: { text: "Whoa! Someone entered the system!", expression: "surprised" },
  status: { text: "Hmm... Interesting abilities detected!", expression: "thinking" },
  about: { text: "Want to know who built this world?", expression: "curious" },
};

const manualDialogue = {
  top: [
    { text: "Hehe! Welcome to this human's domain!", expression: "happy" },
    { text: "A new visitor? This should be interesting.", expression: "excited" },
  ],
  status: [
    { text: "Hmm... Interesting abilities detected!", expression: "thinking" },
    { text: "This skill tree is still growing.", expression: "curious" },
  ],
  about: [
    { text: "Want to know who built this world?", expression: "curious" },
    { text: "A human with a plan. How intriguing.", expression: "unimpressed" },
  ],
};

const manualDialogueIndex = { top: 0, status: 0, about: 0 };
const seenAutomaticSections = new Set(["top"]);
let activeSection = "top";
let automaticMuted = false;
let currentDialogueIsAutomatic = false;
let messageTimer = 0;
let closeTimer = 0;
let sectionTimer = 0;
let greetingTimer = 0;
let idleTimer = 0;
let scrollIdleTimer = 0;
let movementFrame = 0;
let currentX = 0;
let currentY = 0;
let targetX = 0;
let targetY = 0;
let idlePromptShown = false;
let lastAutomaticAt = 0;

function setExpression(expression) {
  companion.dataset.expression = expression;
}

function stopDialogueTimers() {
  window.clearInterval(messageTimer);
  window.clearTimeout(closeTimer);
  messageTimer = 0;
  closeTimer = 0;
}

function scheduleIdleDialogue() {
  window.clearTimeout(idleTimer);

  if (
    automaticMuted ||
    idlePromptShown ||
    companion.dataset.minimized === "true" ||
    document.visibilityState === "hidden"
  ) {
    return;
  }

  idleTimer = window.setTimeout(() => {
    if (!companionDialogue.hidden) {
      scheduleIdleDialogue();
      return;
    }

    idlePromptShown = true;
    showDialogue(
      { text: "Hey! Are you still there?", expression: "sleepy" },
      true,
    );
  }, 45000);
}

function closeDialogue(returnFocus = false) {
  stopDialogueTimers();
  companionDialogue.hidden = true;
  companionToggle.setAttribute("aria-expanded", "false");
  currentDialogueIsAutomatic = false;

  if (companion.dataset.minimized !== "true") {
    setExpression(sectionExpressions[activeSection] || "curious");
  }

  if (returnFocus) companionToggle.focus();
  scheduleIdleDialogue();
}

function showDialogue(line, automatic = false) {
  if (companion.dataset.minimized === "true") return;

  stopDialogueTimers();
  window.clearTimeout(idleTimer);
  currentDialogueIsAutomatic = automatic;
  companionDialogue.hidden = false;
  companionToggle.setAttribute("aria-expanded", "true");
  setExpression(line.expression);
  companionMessage.textContent = "";
  companionAnnouncement.textContent = "";

  if (automatic) lastAutomaticAt = Date.now();

  if (reducedMotion) {
    companionMessage.textContent = line.text;
    companionAnnouncement.textContent = line.text;
  } else {
    let characterIndex = 0;
    messageTimer = window.setInterval(() => {
      characterIndex += 1;
      companionMessage.textContent = line.text.slice(0, characterIndex);

      if (characterIndex >= line.text.length) {
        window.clearInterval(messageTimer);
        messageTimer = 0;
        companionAnnouncement.textContent = line.text;
      }
    }, 28);
  }

  closeTimer = window.setTimeout(() => closeDialogue(), automatic ? 6200 : 8000);
}

function speakForSection(section, automatic = false) {
  const lines = manualDialogue[section] || manualDialogue.top;
  const index = manualDialogueIndex[section] % lines.length;
  manualDialogueIndex[section] += 1;
  showDialogue(lines[index], automatic);
}

function scheduleSectionDialogue(section) {
  if (
    section === "top" ||
    seenAutomaticSections.has(section) ||
    automaticMuted ||
    companion.dataset.minimized === "true"
  ) {
    return;
  }

  window.clearTimeout(sectionTimer);
  const cooldown = Math.max(850, 9000 - (Date.now() - lastAutomaticAt));
  sectionTimer = window.setTimeout(() => {
    if (
      section !== activeSection ||
      automaticMuted ||
      companion.dataset.minimized === "true"
    ) {
      return;
    }
    if (!companionDialogue.hidden) {
      scheduleSectionDialogue(section);
      return;
    }

    seenAutomaticSections.add(section);
    showDialogue(automaticDialogue[section], true);
  }, cooldown);
}

function getSectionAtReadingLine() {
  const marker = window.innerHeight * 0.42;
  const current = companionSections
    .filter((section) => section.getBoundingClientRect().top <= marker)
    .at(-1);

  return current?.id || "top";
}

function setActiveSection(section) {
  if (!section || section === activeSection) return;

  activeSection = section;
  window.clearTimeout(sectionTimer);
  if (section !== "top") window.clearTimeout(greetingTimer);
  if (companionDialogue.hidden) setExpression(sectionExpressions[section] || "curious");
  updateMovementTarget();
  scheduleMovement();
  scheduleSectionDialogue(section);
}

function updateMovementTarget() {
  if (reducedMotion) return;

  const maxScroll = Math.max(
    1,
    document.documentElement.scrollHeight - window.innerHeight,
  );
  const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
  const sectionIndex = Math.max(
    0,
    companionSections.findIndex((section) => section.id === activeSection),
  );
  const sectionShift = sectionIndex === 1 ? -16 : sectionIndex === 2 ? -6 : 0;

  targetX = Math.min(0, sectionShift + Math.sin(progress * Math.PI * 2) * 9);
  targetY =
    (progress - 0.5) * 16 +
    (sectionIndex === 2 ? -28 : sectionIndex === 1 ? -12 : -2);
}

function animateFollow() {
  movementFrame = 0;
  currentX += (targetX - currentX) * 0.13;
  currentY += (targetY - currentY) * 0.13;
  companion.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0)`;

  if (Math.abs(targetX - currentX) > 0.25 || Math.abs(targetY - currentY) > 0.25) {
    movementFrame = window.requestAnimationFrame(animateFollow);
  } else {
    currentX = targetX;
    currentY = targetY;
    companion.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0)`;
  }
}

function scheduleMovement() {
  if (reducedMotion || movementFrame) return;
  movementFrame = window.requestAnimationFrame(animateFollow);
}

function resetIdleTimer() {
  scheduleIdleDialogue();
}

companionToggle.addEventListener("click", () => {
  window.clearTimeout(greetingTimer);
  speakForSection(activeSection);
});

companionClose.addEventListener("click", () => closeDialogue(true));

companionDialogue.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => closeDialogue());
});

companionDialogue.querySelectorAll("[data-open-window]").forEach((trigger) => {
  trigger.addEventListener("click", () => closeDialogue());
});

companionMute.addEventListener("click", () => {
  automaticMuted = !automaticMuted;
  companionMute.setAttribute("aria-pressed", String(automaticMuted));
  companionMute.textContent = automaticMuted ? "UNMUTE AUTO" : "MUTE AUTO";

  if (automaticMuted) {
    window.clearTimeout(greetingTimer);
    window.clearTimeout(sectionTimer);
    window.clearTimeout(idleTimer);
    if (currentDialogueIsAutomatic) closeDialogue();
  } else {
    scheduleIdleDialogue();
  }
});

companionMinimize.addEventListener("click", () => {
  closeDialogue();
  window.clearTimeout(idleTimer);
  window.clearTimeout(greetingTimer);
  window.clearTimeout(sectionTimer);
  companion.dataset.minimized = "true";
  companionToggle.hidden = true;
  companionRestore.hidden = false;
  companionStatus.textContent = "Nox minimized.";
  companionRestore.focus();
});

companionRestore.addEventListener("click", () => {
  companion.dataset.minimized = "false";
  companionToggle.hidden = false;
  companionRestore.hidden = true;
  setExpression("happy");
  companionStatus.textContent = "Nox restored.";
  companionToggle.focus();
  scheduleIdleDialogue();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !companionDialogue.hidden) {
    closeDialogue(true);
  }
});

document.addEventListener("pointerdown", resetIdleTimer, { passive: true });
document.addEventListener("keydown", resetIdleTimer);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") {
    window.clearTimeout(idleTimer);
  } else {
    scheduleIdleDialogue();
  }
});

window.addEventListener(
  "scroll",
  () => {
    updateMovementTarget();
    scheduleMovement();
    if (!("IntersectionObserver" in window)) {
      setActiveSection(getSectionAtReadingLine());
    }

    window.clearTimeout(scrollIdleTimer);
    scrollIdleTimer = window.setTimeout(resetIdleTimer, 600);
  },
  { passive: true },
);
window.addEventListener("resize", () => {
  updateMovementTarget();
  scheduleMovement();
});

if ("IntersectionObserver" in window) {
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      const active = entries
        .filter((entry) => entry.isIntersecting)
        .sort(
          (left, right) =>
            left.boundingClientRect.top - right.boundingClientRect.top,
        )[0];

      if (active) setActiveSection(active.target.id);
    },
    { rootMargin: "-40% 0px -45% 0px", threshold: 0 },
  );

  companionSections.forEach((section) => sectionObserver.observe(section));
} else {
  setActiveSection(getSectionAtReadingLine());
}

greetingTimer = window.setTimeout(() => {
  if (
    !automaticMuted &&
    activeSection === "top" &&
    companionDialogue.hidden &&
    document.visibilityState !== "hidden"
  ) {
    showDialogue(automaticDialogue.top, true);
  }
}, 1400);

updateMovementTarget();
scheduleMovement();
scheduleIdleDialogue();
