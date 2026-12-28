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
    title: 'CHARACTER STATUS',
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
        { name: 'HTML5', icon: 'html', status: 'equipped', description: 'Semantic markup and accessible document structure for the web.' },
        { name: 'CSS3', icon: 'css', status: 'equipped', description: 'Responsive layouts, visual systems, and motion on the web.' },
        { name: 'JavaScript', icon: 'javascript', status: 'equipped', description: 'Interactive behavior and application logic across browser and runtime.' },
        { name: 'Tailwind CSS', icon: 'tailwind', status: 'equipped', description: 'Utility-first styling for composable, consistent interfaces.' },
      ],
    },
    {
      id: 'backend',
      title: '[ BACKEND ATTRIBUTES ]',
      code: 'ATB-BE',
      span: 'narrow',
      skills: [
        { name: 'PHP', icon: 'php', status: 'equipped', description: 'Server-side language powering dynamic web applications.' },
        { name: 'Laravel', icon: 'laravel', status: 'equipped', description: 'PHP framework for structured applications, routing, and APIs.' },
        { name: 'WordPress', icon: 'wordpress', status: 'equipped', description: 'Content management platform and theme/plugin development.' },
      ],
    },
    {
      id: 'database',
      title: '[ DATABASE ATTRIBUTES ]',
      code: 'ATB-DB',
      span: 'third',
      skills: [
        { name: 'MySQL', icon: 'mysql', status: 'equipped', description: 'Relational database design and structured queries.' },
      ],
    },
    {
      id: 'tools',
      title: '[ DEVELOPMENT TOOLS ]',
      code: 'ATB-TL',
      span: 'two-thirds',
      skills: [
        { name: 'AI Prompt Engineering', icon: 'prompt', status: 'equipped', description: 'Designing precise instructions and structured workflows for language models.' },
        { name: 'AI Agents', icon: 'agents', status: 'equipped', description: 'Building tool-using agents and multi-step automated tasks.' },
        { name: 'Git', icon: 'git', status: 'equipped', description: 'Version control, branching, and collaborative change history.' },
        { name: 'GitHub', icon: 'github', status: 'equipped', description: 'Repository hosting, pull requests, and project collaboration.' },
        { name: 'VS Code', icon: 'vscode', status: 'equipped', description: 'Code editor and integrated development workspace.' },
      ],
    },
    {
      id: 'progress',
      title: '[ SKILLS IN PROGRESS ]',
      code: 'ATB-IP',
      span: 'full',
      variant: 'in-progress',
      skills: [
        { name: 'TypeScript', icon: 'typescript', status: 'acquiring', description: 'Adding static typing to JavaScript applications.' },
        { name: 'Advanced Laravel', icon: 'laravel', status: 'acquiring', description: 'Deepening work with Laravel architecture and advanced patterns.' },
        { name: 'Mobile Application Development', icon: 'mobile', status: 'acquiring', description: 'Building native and cross-platform mobile experiences.' },
      ],
    },
  ];

  Portfolio.externalLinks = [
    { label: 'GITHUB / @OUSSAMABEKKALI', href: 'https://github.com/oussamaBekkali' },
    { label: 'LINKEDIN / OUSSAMA BEKKALI', href: 'https://www.linkedin.com/in/oussama-bekkali-427254416' },
  ];
})();
