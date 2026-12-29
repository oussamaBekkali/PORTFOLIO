/**
 * Portfolio system data.
 * Edit here to update character info, attributes, or system messages.
 * Non-numeric status indicators are used by design: no proficiency values are claimed.
 * Loaded as a classic script so the page works over http:// and file:// alike.
 */
(function () {
  'use strict';

  const Portfolio = (window.Portfolio = window.Portfolio || {});

  Portfolio.systemConfig = {
    title: 'FULL STACK DEVELOPER',
  };

  Portfolio.character = {
    name: 'Oussama Bekkali',
    class: 'FULL STACK DEVELOPER',
    specialization: 'WEB & MOBILE DEVELOPMENT',
    objective: 'BUILDING DIGITAL EXPERIENCES',
    status: 'ACTIVE',
    id: 'DEV-OB-001',
  };

  Portfolio.bootMessages = [
    '[ SYSTEM INITIALIZED ]',
    'DEVELOPER PROFILE DETECTED',
    '[ CHARACTER INFORMATION LOADED ]',
    'NEW SKILLS ARE BEING ACQUIRED...',
  ];

  Portfolio.notifications = [
    { id: 'db', text: '[ SYSTEM ] SKILL DATABASE LOADED', position: 'left' },
    { id: 'knowledge', text: '[ SYSTEM ] NEW KNOWLEDGE DETECTED', position: 'right' },
    { id: 'mode', text: '[ SYSTEM ] DEVELOPMENT MODE ACTIVE', position: 'bottom' },
  ];

  /**
   * Descriptions explain what each technology is; they are not proficiency claims.
   * `status` is one of: 'equipped' | 'acquiring'.
   */
  Portfolio.attributeGroups = [
    {
      id: 'frontend',
      title: '[ FRONTEND ATTRIBUTES ]',
      code: 'ATB-FE',
      span: 'wide',
      skills: [
        { name: 'HTML5', icon: 'html', status: 'equipped', description: 'Structuring web pages with semantic elements and accessible document landmarks.' },
        { name: 'CSS3', icon: 'css', status: 'equipped', description: 'Building responsive layouts, visual systems, and motion for the web.' },
        { name: 'JavaScript', icon: 'javascript', status: 'equipped', description: 'Adding interactive browser behavior and application logic.' },
        { name: 'Tailwind CSS', icon: 'tailwind', status: 'equipped', description: 'Composing consistent interfaces with utility-first styling.' },
      ],
    },
    {
      id: 'backend',
      title: '[ BACKEND ATTRIBUTES ]',
      code: 'ATB-BE',
      span: 'narrow',
      skills: [
        { name: 'PHP', icon: 'php', status: 'equipped', description: 'Using a server-side language to build dynamic web applications.' },
        { name: 'Laravel', icon: 'laravel', status: 'equipped', description: 'Structuring PHP applications with routing and API support.' },
        { name: 'WordPress', icon: 'wordpress', status: 'equipped', description: 'Working with a content platform, including theme and plugin development.' },
      ],
    },
    {
      id: 'database',
      title: '[ DATABASE ATTRIBUTES ]',
      code: 'ATB-DB',
      span: 'third',
      skills: [
        { name: 'MySQL', icon: 'mysql', status: 'equipped', description: 'Organizing relational data and working with structured queries.' },
      ],
    },
    {
      id: 'tools',
      title: '[ DEVELOPMENT TOOLS ]',
      code: 'ATB-TL',
      span: 'two-thirds',
      skills: [
        { name: 'AI Prompt Engineering', icon: 'prompt', status: 'equipped', description: 'Writing precise instructions and workflows for language-model tasks.' },
        { name: 'AI Agents', icon: 'agents', status: 'equipped', description: 'Designing tool-using agents and multi-step task flows.' },
        { name: 'Git', icon: 'git', status: 'equipped', description: 'Tracking code changes with version control and branching.' },
        { name: 'GitHub', icon: 'github', status: 'equipped', description: 'Hosting repositories and collaborating through pull requests.' },
        { name: 'VS Code', icon: 'vscode', status: 'equipped', description: 'Working in a code editor and integrated development workspace.' },
      ],
    },
    {
      id: 'progress',
      title: '[ SKILLS IN PROGRESS ]',
      code: 'ATB-IP',
      span: 'full',
      variant: 'in-progress',
      skills: [
        { name: 'TypeScript', icon: 'typescript', status: 'acquiring', description: 'Learning to add static types to JavaScript applications.' },
        { name: 'Advanced Laravel', icon: 'laravel', status: 'acquiring', description: 'Learning advanced Laravel architecture and application patterns.' },
        { name: 'Mobile Application Development', icon: 'mobile', status: 'acquiring', description: 'Learning to build native and cross-platform mobile applications.' },
      ],
    },
  ];

  Portfolio.externalLinks = [
    { label: 'GITHUB / @OUSSAMABEKKALI', href: 'https://github.com/oussamaBekkali' },
    { label: 'LINKEDIN / OUSSAMA BEKKALI', href: 'https://www.linkedin.com/in/oussama-bekkali-427254416' },
  ];
})();
