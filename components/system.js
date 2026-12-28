/**
 * Reusable DOM builders for the holographic status interface.
 * Loaded as a classic script after icons.js so it works over http:// and file://.
 */
(function () {
  'use strict';

  const Portfolio = (window.Portfolio = window.Portfolio || {});
  const { createIcon, createIdentitySeal, createWindowControls } = Portfolio;

  function createDiamondMark() {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 12 12');
    svg.setAttribute('width', '12');
    svg.setAttribute('height', '12');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('class', 'diamond-mark');

    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', 'M6 1L11 6L6 11L1 6Z');
    path.setAttribute('fill', 'currentColor');
    svg.append(path);
    return svg;
  }

  /** Creates a chamfered holographic window shell with layered borders and title bar. */
  function createHoloWindow({ title, code, variant = 'default', headingLevel = 'h2', id }) {
    const root = document.createElement('section');
    root.className = `holo-window holo-window--${variant}`;
    if (id) {
      root.id = id;
      root.tabIndex = -1;
    }

    // Layered border / surface / scanline elements (all decorative).
    const frame = document.createElement('div');
    frame.className = 'holo-frame';
    frame.setAttribute('aria-hidden', 'true');

    const borderOuter = document.createElement('div');
    borderOuter.className = 'holo-border holo-border--outer';
    const borderInner = document.createElement('div');
    borderInner.className = 'holo-border holo-border--inner';
    const borderMid = document.createElement('div');
    borderMid.className = 'holo-border holo-border--mid';
    const borderMidCut = document.createElement('div');
    borderMidCut.className = 'holo-border holo-border--mid-cut';
    const surface = document.createElement('div');
    surface.className = 'holo-surface';
    const scan = document.createElement('div');
    scan.className = 'holo-scan';

    frame.append(borderOuter, borderInner, borderMid, borderMidCut, surface, scan);

    const content = document.createElement('div');
    content.className = 'holo-content';

    const titlebar = document.createElement('header');
    titlebar.className = 'holo-titlebar';

    const titleGroup = document.createElement('div');
    titleGroup.className = 'holo-titlebar__group';

    const cornerGlyph = document.createElement('span');
    cornerGlyph.className = 'holo-titlebar__glyph';
    cornerGlyph.setAttribute('aria-hidden', 'true');
    cornerGlyph.append(createDiamondMark());

    const heading = document.createElement(headingLevel);
    heading.className = 'holo-title';
    heading.textContent = title;
    titleGroup.append(cornerGlyph, heading);

    const metaGroup = document.createElement('div');
    metaGroup.className = 'holo-titlebar__meta';
    if (code) {
      const codeEl = document.createElement('span');
      codeEl.className = 'holo-code';
      codeEl.setAttribute('translate', 'no');
      codeEl.textContent = code;
      metaGroup.append(codeEl);
    }
    metaGroup.append(createWindowControls());

    titlebar.append(titleGroup, metaGroup);
    content.append(titlebar);
    root.append(frame, content);

    return { root, content, heading };
  }

  /** Main [ CHARACTER STATUS ] window. */
  function createCharacterWindow(character, config) {
    const win = createHoloWindow({
      title: `[ ${config.title} ]`,
      code: `ID // ${character.id}`,
      variant: 'hero',
      headingLevel: 'h1',
      id: 'character-status',
    });
    win.root.setAttribute('aria-labelledby', 'character-status-title');
    win.heading.id = 'character-status-title';

    const body = document.createElement('div');
    body.className = 'character-body';

    // Left: identity seal and name / class
    const identity = document.createElement('div');
    identity.className = 'character-identity';

    const seal = document.createElement('div');
    seal.className = 'identity-seal';
    seal.setAttribute('aria-hidden', 'true');
    const parts = character.name.trim().split(/\s+/);
    const initials = parts.map((part) => part[0]).join('').slice(0, 2).toUpperCase();
    seal.append(createIdentitySeal(initials));

    const nameBlock = document.createElement('div');
    nameBlock.className = 'character-name-block';

    const eyebrow = document.createElement('p');
    eyebrow.className = 'character-eyebrow';
    const sysTag = document.createElement('span');
    sysTag.className = 'character-sysmsg';
    sysTag.textContent = '[ SYSTEM MESSAGE ]';
    eyebrow.append(sysTag, document.createTextNode(' CHARACTER DETECTED'));

    const name = document.createElement('p');
    name.className = 'character-name';
    name.setAttribute('translate', 'no');
    const firstLine = document.createElement('span');
    firstLine.className = 'name-line';
    firstLine.textContent = parts[0];
    const secondLine = document.createElement('span');
    secondLine.className = 'name-line';
    secondLine.textContent = parts.slice(1).join(' ');
    name.append(firstLine, document.createTextNode(' '), secondLine);

    const classTag = document.createElement('p');
    classTag.className = 'character-class';
    classTag.append(document.createTextNode('CLASS: '));
    const classStrong = document.createElement('strong');
    classStrong.textContent = character.class;
    classTag.append(classStrong);

    nameBlock.append(eyebrow, name, classTag);
    identity.append(seal, nameBlock);

    // Right: structured character stats
    const stats = document.createElement('dl');
    stats.className = 'character-stats';

    const entries = [
      ['SPECIALIZATION', character.specialization],
      ['CURRENT OBJECTIVE', character.objective],
      ['STATUS', character.status],
    ];

    for (const [label, value] of entries) {
      const row = document.createElement('div');
      row.className = 'stat-row';
      const dt = document.createElement('dt');
      dt.textContent = label;
      const dd = document.createElement('dd');
      if (label === 'STATUS') {
        const dot = document.createElement('span');
        dot.className = 'status-dot';
        dot.setAttribute('aria-hidden', 'true');
        dd.append(dot);
      }
      dd.append(document.createTextNode(value));
      row.append(dt, dd);
      stats.append(row);
    }

    body.append(identity, stats);

    // Command bar with the status-window control
    const commandBar = document.createElement('div');
    commandBar.className = 'character-commandbar';

    const hint = document.createElement('p');
    hint.className = 'commandbar-hint';
    hint.textContent = 'ATTRIBUTE ARCHIVE // 5 CATEGORIES REGISTERED';

    const action = document.createElement('button');
    action.type = 'button';
    action.className = 'system-button';
    action.id = 'open-status-window';
    action.textContent = '[ OPEN STATUS WINDOW ]';

    commandBar.append(hint, action);
    win.content.append(body, commandBar);
    return { ...win, action };
  }

  /** Creates a single attribute row with icon, status indicator, and expandable detail. */
  function createSkillItem(skill, groupId) {
    const item = document.createElement('li');
    item.className = `skill skill--${skill.status}`;

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'skill-trigger';
    const detailId = `detail-${groupId}-${slug(skill.name)}`;
    trigger.setAttribute('aria-controls', detailId);
    trigger.setAttribute('aria-expanded', 'false');

    const iconWrap = document.createElement('span');
    iconWrap.className = 'skill-icon-wrap';
    iconWrap.setAttribute('aria-hidden', 'true');
    iconWrap.append(createIcon(skill.icon));

    const label = document.createElement('span');
    label.className = 'skill-name';
    label.setAttribute('translate', 'no');
    label.textContent = skill.name;

    const status = document.createElement('span');
    status.className = 'skill-status';
    const pip = document.createElement('span');
    pip.className = 'skill-pip';
    pip.setAttribute('aria-hidden', 'true');
    status.append(pip, document.createTextNode(skill.status === 'acquiring' ? '[ ACQUIRING ]' : '[ EQUIPPED ]'));

    const echo = document.createElement('span');
    echo.className = 'skill-echo';
    echo.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 4; i += 1) {
      const dash = document.createElement('i');
      dash.style.setProperty('--dash-index', String(i));
      echo.append(dash);
    }

    const chevron = document.createElement('span');
    chevron.className = 'skill-chevron';
    chevron.setAttribute('aria-hidden', 'true');

    trigger.append(iconWrap, label, status, echo, chevron);

    const detail = document.createElement('div');
    detail.className = 'skill-detail';
    detail.id = detailId;
    detail.hidden = true;
    const detailText = document.createElement('p');
    detailText.textContent = skill.description;
    detail.append(detailText);

    item.append(trigger, detail);
    return { item, trigger, detail };
  }

  /** Attribute sub-window containing a list of skills. */
  function createAttributePanel(group) {
    const win = createHoloWindow({
      title: group.title,
      code: group.code,
      variant: group.variant === 'in-progress' ? 'progress' : 'attribute',
    });
    win.root.classList.add(`holo-window--span-${group.span}`);
    win.root.dataset.group = group.id;

    const list = document.createElement('ul');
    list.className = 'skill-list';
    const skillRefs = [];
    for (const skill of group.skills) {
      const ref = createSkillItem(skill, group.id);
      list.append(ref.item);
      skillRefs.push(ref);
    }
    win.content.append(list);
    return { ...win, skillRefs };
  }

  /** Boot sequence strip (decorative system fiction). */
  function createBootLog(messages) {
    const log = document.createElement('div');
    log.className = 'boot-log';
    log.setAttribute('aria-hidden', 'true');

    messages.forEach((message, index) => {
      const line = document.createElement('span');
      line.className = 'boot-line';
      line.style.setProperty('--boot-delay', `${index * 0.12}s`);
      line.textContent = message;
      log.append(line);
    });
    return log;
  }

  /** Floating system notification (decorative system fiction). */
  function createNotification(note, index) {
    const el = document.createElement('div');
    el.className = `float-note float-note--${note.position}`;
    el.setAttribute('aria-hidden', 'true');
    el.style.setProperty('--note-delay', `${index * 0.9}s`);

    const bar = document.createElement('span');
    bar.className = 'float-note__bar';
    bar.setAttribute('aria-hidden', 'true');
    const text = document.createElement('span');
    text.className = 'float-note__text';
    text.textContent = note.text;
    el.append(bar, text);
    return el;
  }

  function slug(value) {
    return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  Portfolio.createHoloWindow = createHoloWindow;
  Portfolio.createCharacterWindow = createCharacterWindow;
  Portfolio.createSkillItem = createSkillItem;
  Portfolio.createAttributePanel = createAttributePanel;
  Portfolio.createBootLog = createBootLog;
  Portfolio.createNotification = createNotification;
})();
