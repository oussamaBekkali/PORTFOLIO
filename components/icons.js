/**
 * Authored line icons in a consistent 24x24 / 1.6px stroke system.
 * Returned as SVG DOM nodes so no unsanitized markup is ever inserted.
 * Exposed on window.Portfolio so classic script loading works over file:// too.
 */
(function () {
  'use strict';

  const Portfolio = (window.Portfolio = window.Portfolio || {});

  const NS = 'http://www.w3.org/2000/svg';

  const paths = {
    html: [
      'M5 3.5h14l-1.3 14L12 20.5l-5.7-3L5 3.5Z',
      'M9 8h6M9.4 12h5.2M12 8v9',
    ],
    css: [
      'M5 3.5h14l-1.3 14L12 20.5l-5.7-3L5 3.5Z',
      'M8.5 7.5h7l-.5 4h-6M9 14h6l-.4 3.5-2.6 1.2-2.6-1.2',
    ],
    javascript: [
      'M4 4h16v16H4z',
      'M10.5 9.5c-.6-.7-1.4-1-2.3-1-1.4 0-2.2.7-2.2 1.8 0 2.4 4.5 1.4 4.5 4 0 1.3-1 2.2-2.5 2.2-1 0-1.9-.3-2.5-1',
      'M14.5 15.5c.5.6 1.2.9 2.1.9 1.1 0 1.9-.5 1.9-1.4 0-2.2-4.4-1.3-4.4-3.8 0-1.2 1-2.1 2.4-2.1.9 0 1.7.3 2.3.9',
    ],
    tailwind: [
      'M3 11c1.3-3.6 3.6-5.4 6.9-5.4 3 0 4.8 1.5 5.4 4.5-1.2-1.6-2.6-2.2-4.3-1.8-1.2.3-2 1.2-2.9 2.2C6.5 12.5 5.2 14 3 11Z',
      'M8 16c1.3-3.6 3.6-5.4 6.9-5.4 3 0 4.8 1.5 5.4 4.5-1.2-1.6-2.6-2.2-4.3-1.8-1.2.3-2 1.2-2.9 2.2C11.5 17.5 10.2 19 8 16Z',
    ],
    php: [
      'M3.5 12c0-4.3 3.8-7.8 8.5-7.8s8.5 3.5 8.5 7.8-3.8 7.8-8.5 7.8S3.5 16.3 3.5 12Z',
      'M8.5 9.5h2.2c1.4 0 2.3.9 2.3 2.5s-.9 2.5-2.3 2.5H8.5V9.5Z',
      'M15.2 9.5h2.1c1.2 0 2 .8 2 2.5s-.8 2.5-2 2.5h-2.1V9.5Z',
    ],
    laravel: [
      'M3.5 7.5 7.5 5l4 2.5 4-2.5 4 2.5v9L19.5 19l-4-2.5-4 2.5-4-2.5-4 2.5v-9Z',
      'M3.5 7.5 7.5 10l4-2.5 4 2.5 4-2.5M7.5 10v6.5M11.5 7.5v9M15.5 10v6.5',
    ],
    wordpress: [
      'M12 3.5 3.5 12 12 20.5 20.5 12 12 3.5Z',
      'M7.2 11.2h2l1.4 4.3 1.5-4.3h1.6l1.4 4.3 1.4-4.3h1.4',
      'M6.4 8.6h11.2',
    ],
    mysql: [
      'M4.5 6.5c0-1.7 3.4-3 7.5-3s7.5 1.3 7.5 3-3.4 3-7.5 3-7.5-1.3-7.5-3Z',
      'M4.5 6.5v11c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-11',
      'M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3',
    ],
    prompt: [
      'M4 5.5h16v11H9l-5 3.5v-14.5Z',
      'M8 9.5h8M8 12.5h5',
      'M17 4l.7 1.5L19 6l-1.3.5L17 8l-.7-1.5L15 6l1.3-.5L17 4Z',
    ],
    agents: [
      'M12 4.5 5.5 8.3v7.4L12 19.5l6.5-3.8V8.3L12 4.5Z',
      'M12 9v6M9 12h6',
      'M5.5 8.3 2.5 6.5M18.5 8.3l3-1.8M5.5 15.7l-3 1.8M18.5 15.7l3 1.8',
    ],
    git: [
      'M7 4.5v10.2',
      'M7 6.5 15.5 15',
      'M7 4.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM7 13.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM16.5 13.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
    ],
    github: [
      'M9 19.5c-3.2 1-3.2-1.7-4.5-2M14 21v-3.1c0-.9.1-1.3-.5-1.9 2.3-.3 4.5-1.1 4.5-5a3.9 3.9 0 0 0-1.1-2.7 3.6 3.6 0 0 0-.1-2.7s-.9-.3-2.9 1.1a10 10 0 0 0-5.2 0C6.7 4.8 5.8 5.1 5.8 5.1a3.6 3.6 0 0 0-.1 2.7A3.9 3.9 0 0 0 4.6 10.6c0 3.9 2.2 4.7 4.5 5-.6.6-.6 1.2-.5 1.9V21',
    ],
    vscode: [
      'M3.5 7.2 9.8 12l-6.3 4.8 1.6 2.6 8.7-6.2v3.5L20.5 12l-6.7-4.7v3.5L5.1 4.6 3.5 7.2Z',
    ],
    typescript: [
      'M4 4h16v16H4z',
      'M7.5 9h4M9.5 9v7.5',
      'M17 10.2c-.4-.6-1-.9-1.8-.9-1.2 0-2 .7-2 1.7 0 2.6 3.9 1.4 3.9 4.1 0 1.2-.9 2-2.2 2-.9 0-1.6-.3-2.1-1',
    ],
    mobile: [
      'M7.5 3.5h9v17h-9z',
      'M10.5 6.5h3M11 17.5h2',
      'M12 11.5 9.5 14h2.2l-.7 2.5L14.5 13h-2.2l.7-1.5Z',
    ],
  };

  function createIcon(name) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '24');
    svg.setAttribute('height', '24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.6');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.classList.add('skill-icon');

    const strokes = paths[name] || paths.agents;
    for (const d of strokes) {
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('d', d);
      svg.append(path);
    }
    return svg;
  }

  /** Small window-control glyphs for holographic title bars. */
  function createWindowControls() {
    const group = document.createElement('span');
    group.className = 'window-controls';
    group.setAttribute('aria-hidden', 'true');

    const glyphs = [
      ['M2 7h8', 'minimize'],
      ['M3.5 3.5h6v6h-6z', 'maximize'],
      ['M3 3l7 7M10 3l-7 7', 'close'],
    ];

    for (const [d, label] of glyphs) {
      const btn = document.createElement('span');
      btn.className = `window-control window-control--${label}`;
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 13 13');
      svg.setAttribute('width', '13');
      svg.setAttribute('height', '13');
      svg.setAttribute('fill', 'none');
      svg.setAttribute('stroke', 'currentColor');
      svg.setAttribute('stroke-width', '1.4');
      svg.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('d', d);
      svg.append(path);
      btn.append(svg);
      group.append(btn);
    }
    return group;
  }

  /** Geometric HUD reticle used in the character identity seal. */
  function createIdentitySeal(initials) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 120 120');
    svg.setAttribute('class', 'identity-seal__svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');

    const parts = [
      ['polygon', { points: '60,4 108,30 108,90 60,116 12,90 12,30', class: 'seal-ring seal-ring--outer' }],
      ['polygon', { points: '60,14 99,36 99,84 60,106 21,84 21,36', class: 'seal-ring seal-ring--inner' }],
      ['path', { d: 'M60 2v12M60 106v12M10 30l12 7M98 83l12 7M10 90l12-7M98 37l12-7', class: 'seal-ticks' }],
      ['circle', { cx: 60, cy: 60, r: 31, class: 'seal-circle' }],
    ];

    for (const [tag, attrs] of parts) {
      const el = document.createElementNS(NS, tag);
      for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
      svg.append(el);
    }

    const text = document.createElementNS(NS, 'text');
    text.setAttribute('x', '60');
    text.setAttribute('y', '68');
    text.setAttribute('text-anchor', 'middle');
    text.setAttribute('class', 'seal-initials');
    text.textContent = initials;
    svg.append(text);
    return svg;
  }
  Portfolio.createIcon = createIcon;
  Portfolio.createWindowControls = createWindowControls;
  Portfolio.createIdentitySeal = createIdentitySeal;
})();
