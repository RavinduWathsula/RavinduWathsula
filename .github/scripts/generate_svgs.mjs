import fs from 'node:fs';
import path from 'node:path';

const USERNAME = process.env.GITHUB_USERNAME || 'RavinduWathsula';
const TOKEN = process.env.GITHUB_TOKEN || '';
const OUT_DIR = path.resolve(process.cwd(), 'assets');

const LANG_COLORS = {
  JavaScript: '#F7DF1E',
  TypeScript: '#3178C6',
  Dart: '#00B4AB',
  HTML: '#E34F26',
  CSS: '#563D7C',
  Python: '#3572A5',
  PHP: '#777BB4',
  'C++': '#F34B7D',
  C: '#555555',
  Java: '#B07219',
  CMake: '#DA3434',
  Swift: '#F05138',
  Kotlin: '#A97BFF',
  Other: '#64748B',
};

const FEATURED_PROJECTS = [
  {
    repo: 'Hostel-Management-System',
    file: 'project-hostel.svg',
    title: 'AEGIS · Hostel System',
    category: 'FULL-STACK OPS',
    accentA: '#00C6FF',
    accentB: '#3B82F6',
    line1: 'Real-time hostel operations platform for room allocation,',
    line2: 'resident workflows & interactive admin analytics.',
    tags: ['React', 'Express', 'MySQL', 'Chart.js'],
    icon: 'building',
    cta: 'EXPLORE REPO',
  },
  {
    repo: 'onlinestore',
    file: 'project-onlinestore.svg',
    title: 'NeoCart · Online Store',
    category: 'COMMERCE ENGINE',
    accentA: '#9D4EDD',
    accentB: '#EC4899',
    line1: 'Glassmorphic e-commerce storefront with dynamic cart,',
    line2: 'PHP REST endpoints, session auth & MySQL inventory.',
    tags: ['React', 'Tailwind', 'PHP API', 'MySQL'],
    icon: 'cart',
    cta: 'EXPLORE REPO',
  },
  {
    repo: 'portfolio3d',
    file: 'project-portfolio3d.svg',
    title: 'Portfolio 3D · WebGL',
    category: 'LIVE DEPLOYMENT',
    live: true,
    accentA: '#00F5D4',
    accentB: '#00C6FF',
    line1: 'Interactive 3D developer experience built with React Three',
    line2: 'Fiber, Framer Motion & live GitHub calendar telemetry.',
    tags: ['React', 'Three.js', 'Motion', 'Tailwind'],
    icon: 'cube',
    cta: 'LIVE + SOURCE',
  },
  {
    repo: 'my-portfolio',
    file: 'project-portfolio.svg',
    title: 'Developer Portfolio',
    category: 'PERSONAL BRAND',
    accentA: '#38BDF8',
    accentB: '#9D4EDD',
    line1: 'Responsive personal portfolio showcasing CS academics,',
    line2: 'certifications, technical skills & project case studies.',
    tags: ['HTML5', 'CSS3', 'JavaScript', 'UI/UX'],
    icon: 'terminal',
    cta: 'EXPLORE REPO',
  },
];

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${bytes} B`;
}

function formatDate(iso) {
  if (!iso) return 'Recent';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Recent';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function relativeTime(iso) {
  const ms = Date.now() - new Date(iso).getTime();
  const days = Math.max(0, Math.floor(ms / 86400000));
  if (days === 0) return 'Today';
  if (days === 1) return '1d ago';
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

async function ghFetch(url, options = {}) {
  const headers = {
    'User-Agent': 'RavinduWathsula-Profile-Generator',
    Accept: 'application/vnd.github+json',
    ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
    ...options.headers,
  };
  const res = await fetch(url, { ...options, headers });
  if (!res.ok) {
    throw new Error(`GitHub request failed (${res.status}) for ${url}`);
  }
  return res.json();
}

async function fetchContributionData() {
  if (TOKEN) {
    try {
      const query = `
        query($login: String!) {
          user(login: $login) {
            contributionsCollection {
              totalCommitContributions
              totalPullRequestContributions
              totalIssueContributions
              totalRepositoryContributions
              contributionCalendar {
                totalContributions
                weeks {
                  contributionDays {
                    date
                    contributionCount
                  }
                }
              }
            }
          }
        }
      `;
      const res = await ghFetch('https://api.github.com/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, variables: { login: USERNAME } }),
      });
      const col = res?.data?.user?.contributionsCollection;
      if (col) {
        const weeks = col.contributionCalendar.weeks.map((w) => ({
          date: w.contributionDays[0]?.date || '',
          count: w.contributionDays.reduce((s, d) => s + d.contributionCount, 0),
        }));
        const allDays = col.contributionCalendar.weeks.flatMap((w) => w.contributionDays);
        return {
          totalContributions: col.contributionCalendar.totalContributions,
          totalCommits: col.totalCommitContributions,
          totalPRs: col.totalPullRequestContributions,
          activeDays: allDays.filter((d) => d.contributionCount > 0).length,
          weeks,
        };
      }
    } catch (err) {
      console.warn('GraphQL fallback:', err.message);
    }
  }

  // Public fallback via GitHub contributions HTML fragment
  try {
    const html = await fetch(`https://github.com/users/${USERNAME}/contributions`, {
      headers: { 'User-Agent': 'RavinduWathsula-Profile-Generator' },
    }).then((r) => r.text());

    const totalMatch = html.match(/([\d,]+)\s+contributions?\s+in the last year/i);
    const totalContributions = totalMatch ? Number(totalMatch[1].replace(/,/g, '')) : 317;

    // Parse tooltip counts mapped by component id
    const countMap = new Map();
    const tipRegex = /for="([^"]+)"[^>]*>([^<]+)<\/tool-tip>/g;
    let tip;
    while ((tip = tipRegex.exec(html)) !== null) {
      const numMatch = tip[2].match(/^(\d+)\s+contribution/);
      countMap.set(tip[1], numMatch ? Number(numMatch[1]) : 0);
    }

    const tdRegex = /<td\b[^>]*ContributionCalendar-day[^>]*>/g;
    const days = [];
    let m;
    while ((m = tdRegex.exec(html)) !== null) {
      const tag = m[0];
      const id = tag.match(/id="([^"]+)"/)?.[1];
      const date = tag.match(/data-date="(\d{4}-\d{2}-\d{2})"/)?.[1];
      const level = tag.match(/data-level="(\d)"/)?.[1];
      if (!date) continue;
      const count = id && countMap.has(id) ? countMap.get(id) : Number(level || 0) * 2;
      days.push({ date, count, level: Number(level || 0) });
    }
    days.sort((a, b) => a.date.localeCompare(b.date));

    const weeks = [];
    for (let i = 0; i < days.length; i += 7) {
      const slice = days.slice(i, i + 7);
      weeks.push({
        date: slice[0]?.date || '',
        count: slice.reduce((s, d) => s + d.count, 0),
      });
    }

    return {
      totalContributions,
      totalCommits: totalContributions,
      totalPRs: 0,
      activeDays: days.filter((d) => d.level > 0 || d.count > 0).length,
      weeks,
    };
  } catch (err) {
    console.warn('HTML contribution fallback:', err.message);
    return {
      totalContributions: 317,
      totalCommits: 317,
      totalPRs: 0,
      activeDays: 90,
      weeks: Array.from({ length: 16 }, (_, i) => ({ date: '', count: (i % 5) * 4 + 3 })),
    };
  }
}

function renderIcon(type, accent) {
  switch (type) {
    case 'building':
      return `
        <rect x="6" y="4" width="12" height="16" rx="2" fill="none" stroke="${accent}" stroke-width="1.8"/>
        <path d="M9 8h2M13 8h2M9 12h2M13 12h2M10 20v-4h4v4" stroke="${accent}" stroke-width="1.6" stroke-linecap="round"/>
      `;
    case 'cart':
      return `
        <path d="M4 5h2l2.4 9.5a1.5 1.5 0 0 0 1.5 1.1h7.6a1.5 1.5 0 0 0 1.4-1.1L20.5 8H7.2" fill="none" stroke="${accent}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="10" cy="19" r="1.4" fill="${accent}"/>
        <circle cx="17" cy="19" r="1.4" fill="${accent}"/>
      `;
    case 'cube':
      return `
        <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" fill="none" stroke="${accent}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" fill="none" stroke="${accent}" stroke-width="1.6" stroke-linejoin="round"/>
      `;
    case 'terminal':
    default:
      return `
        <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" fill="none" stroke="${accent}" stroke-width="1.8"/>
        <path d="M7.5 10l3 2.5-3 2.5M12.5 15h4" fill="none" stroke="${accent}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      `;
  }
}

function generateHeroBanner({ user, contributions }) {
  const totalContrib = contributions.totalContributions;
  const repoCount = user.public_repos;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="250" viewBox="0 0 1000 250" role="img" aria-label="Ravindu Wathsula - Computer Science Undergraduate and Software Developer">
  <defs>
    <linearGradient id="heroBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#070B14"/>
      <stop offset="55%" stop-color="#0B1120"/>
      <stop offset="100%" stop-color="#111827"/>
    </linearGradient>
    <linearGradient id="heroTitleGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#F8FAFC"/>
      <stop offset="55%" stop-color="#E0F2FE"/>
      <stop offset="100%" stop-color="#00C6FF"/>
    </linearGradient>
    <linearGradient id="heroBar" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#00C6FF"/>
      <stop offset="50%" stop-color="#9D4EDD"/>
      <stop offset="100%" stop-color="#00F5D4"/>
    </linearGradient>
    <radialGradient id="nebulaCyan" cx="18%" cy="22%" r="48%">
      <stop offset="0%" stop-color="#00C6FF" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#00C6FF" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="nebulaViolet" cx="85%" cy="78%" r="52%">
      <stop offset="0%" stop-color="#9D4EDD" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#9D4EDD" stop-opacity="0"/>
    </radialGradient>
    <pattern id="cyberGrid" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#1E293B" stroke-width="0.6" stroke-opacity="0.45"/>
    </pattern>
  </defs>
  <style>
    .pulse { animation: pulseGlow 2.4s ease-in-out infinite; }
    .tag1 { animation: cycle1 12s infinite; }
    .tag2 { animation: cycle2 12s infinite; }
    .tag3 { animation: cycle3 12s infinite; }
    @keyframes pulseGlow { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
    @keyframes cycle1 {
      0%, 28% { opacity: 1; transform: translateY(0); }
      33%, 95% { opacity: 0; transform: translateY(4px); }
      100% { opacity: 1; transform: translateY(0); }
    }
    @keyframes cycle2 {
      0%, 31% { opacity: 0; transform: translateY(4px); }
      36%, 61% { opacity: 1; transform: translateY(0); }
      66%, 100% { opacity: 0; transform: translateY(4px); }
    }
    @keyframes cycle3 {
      0%, 64% { opacity: 0; transform: translateY(4px); }
      69%, 94% { opacity: 1; transform: translateY(0); }
      99%, 100% { opacity: 0; transform: translateY(4px); }
    }
  </style>

  <!-- Canvas -->
  <rect x="1" y="1" width="998" height="248" rx="16" fill="url(#heroBg)" stroke="#1E293B" stroke-width="1.5"/>
  <rect x="1" y="1" width="998" height="248" rx="16" fill="url(#cyberGrid)"/>
  <rect x="1" y="1" width="998" height="248" rx="16" fill="url(#nebulaCyan)"/>
  <rect x="1" y="1" width="998" height="248" rx="16" fill="url(#nebulaViolet)"/>
  <rect x="36" y="1" width="280" height="3" rx="1.5" fill="url(#heroBar)"/>

  <!-- Status Pill -->
  <g transform="translate(38, 28)">
    <rect width="268" height="24" rx="12" fill="#0F172A" stroke="#1E293B" stroke-width="1.2"/>
    <circle class="pulse" cx="15" cy="12" r="3.8" fill="#10B981"/>
    <text x="26" y="15.5" fill="#CBD5E1" font-family="'Fira Code', Consolas, monospace" font-size="10.5" font-weight="600" letter-spacing="0.4">OPEN TO COLLABORATE · KDU CS</text>
  </g>

  <!-- Main Heading -->
  <text x="38" y="106" fill="url(#heroTitleGrad)" font-family="'Segoe UI', Ubuntu, -apple-system, sans-serif" font-size="44" font-weight="800" letter-spacing="-0.6">Ravindu Wathsula</text>
  <text x="40" y="136" fill="#94A3B8" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="15.5" font-weight="500">Computer Science Undergraduate  ·  Full-Stack &amp; Mobile Developer  ·  AI Enthusiast</text>

  <!-- Animated Rotating Prompt Bar -->
  <g transform="translate(38, 160)">
    <rect width="540" height="34" rx="9" fill="#0F172A" fill-opacity="0.9" stroke="#1E293B" stroke-width="1.2"/>
    <text x="14" y="21.5" fill="#9D4EDD" font-family="'Fira Code', Consolas, monospace" font-size="13" font-weight="700">❯</text>
    <text class="tag1" x="30" y="21.5" fill="#00C6FF" font-family="'Fira Code', Consolas, monospace" font-size="12.5" font-weight="600">Building intelligent software &amp; scalable web platforms</text>
    <text class="tag2" x="30" y="21.5" fill="#00F5D4" font-family="'Fira Code', Consolas, monospace" font-size="12.5" font-weight="600">Crafting interactive 3D WebGL &amp; cross-platform mobile apps</text>
    <text class="tag3" x="30" y="21.5" fill="#C084FC" font-family="'Fira Code', Consolas, monospace" font-size="12.5" font-weight="600">Exploring AI, Machine Learning &amp; modern system design</text>
  </g>

  <!-- Footer Tagline -->
  <text x="40" y="220" fill="#64748B" font-family="'Fira Code', Consolas, monospace" font-size="11">✨ Debugging the universe, one line of code at a time.</text>

  <!-- Right Side: Live Developer Card -->
  <g transform="translate(650, 34)">
    <rect width="312" height="182" rx="14" fill="#0B1120" fill-opacity="0.92" stroke="#1E293B" stroke-width="1.3"/>
    <rect x="0" y="0" width="312" height="30" rx="14" fill="#0F172A"/>
    <rect x="0" y="16" width="312" height="14" fill="#0F172A"/>
    <line x1="0" y1="30" x2="312" y2="30" stroke="#1E293B" stroke-width="1"/>
    <circle cx="18" cy="15" r="4.5" fill="#EF4444"/>
    <circle cx="33" cy="15" r="4.5" fill="#F59E0B"/>
    <circle cx="48" cy="15" r="4.5" fill="#10B981"/>
    <text x="156" y="19" text-anchor="middle" fill="#64748B" font-family="'Fira Code', Consolas, monospace" font-size="10.5">profile.telemetry</text>

    <text x="18" y="54" fill="#9D4EDD" font-family="'Fira Code', Consolas, monospace" font-size="11.5">const</text>
    <text x="58" y="54" fill="#F8FAFC" font-family="'Fira Code', Consolas, monospace" font-size="11.5">ravindu = {</text>
    <text x="30" y="75" fill="#94A3B8" font-family="'Fira Code', Consolas, monospace" font-size="11">role:</text>
    <text x="72" y="75" fill="#00C6FF" font-family="'Fira Code', Consolas, monospace" font-size="11">"CS Undergrad"</text>
    <text x="30" y="95" fill="#94A3B8" font-family="'Fira Code', Consolas, monospace" font-size="11">focus:</text>
    <text x="78" y="95" fill="#00F5D4" font-family="'Fira Code', Consolas, monospace" font-size="11">["Web", "Mobile", "AI"]</text>
    <text x="30" y="115" fill="#94A3B8" font-family="'Fira Code', Consolas, monospace" font-size="11">repos:</text>
    <text x="78" y="115" fill="#FBBF24" font-family="'Fira Code', Consolas, monospace" font-size="11">${repoCount} public</text>
    <text x="30" y="135" fill="#94A3B8" font-family="'Fira Code', Consolas, monospace" font-size="11">commits1Y:</text>
    <text x="106" y="135" fill="#34D399" font-family="'Fira Code', Consolas, monospace" font-size="11">${totalContrib} shipped</text>
    <text x="18" y="156" fill="#F8FAFC" font-family="'Fira Code', Consolas, monospace" font-size="11.5">};</text>
  </g>
</svg>`;
}

function generateAboutCard() {
  const pillars = [
    {
      title: 'Full-Stack &amp; 3D Web',
      desc: 'React, Node.js, Express, PHP &amp; Three.js',
      accent: '#00C6FF',
      badge: 'WEB',
    },
    {
      title: 'Mobile Engineering',
      desc: 'Flutter, Dart &amp; responsive mobile UX',
      accent: '#9D4EDD',
      badge: 'APP',
    },
    {
      title: 'AI &amp; Core Systems',
      desc: 'Machine Learning, DSA &amp; Cloud Foundations',
      accent: '#00F5D4',
      badge: 'AI',
    },
  ];

  const pillarNodes = pillars
    .map((p, i) => {
      const y = 52 + i * 56;
      return `
      <g transform="translate(524, ${y})">
        <rect width="448" height="46" rx="10" fill="#0F172A" stroke="#1E293B" stroke-width="1"/>
        <rect x="0" y="10" width="3" height="26" rx="1.5" fill="${p.accent}"/>
        <rect x="16" y="12" width="42" height="22" rx="6" fill="#0B1120" stroke="${p.accent}" stroke-opacity="0.5" stroke-width="1"/>
        <text x="37" y="26.5" text-anchor="middle" fill="${p.accent}" font-family="'Fira Code', Consolas, monospace" font-size="10" font-weight="700">${p.badge}</text>
        <text x="72" y="21" fill="#F8FAFC" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="13" font-weight="700">${p.title}</text>
        <text x="72" y="37" fill="#94A3B8" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="11">${p.desc}</text>
      </g>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="232" viewBox="0 0 1000 232" role="img" aria-label="About Ravindu Wathsula">
  <defs>
    <linearGradient id="aboutBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0B1120"/>
      <stop offset="100%" stop-color="#111827"/>
    </linearGradient>
    <linearGradient id="aboutTop" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#00C6FF"/>
      <stop offset="100%" stop-color="#9D4EDD"/>
    </linearGradient>
  </defs>

  <rect x="1" y="1" width="998" height="230" rx="14" fill="url(#aboutBg)" stroke="#1E293B" stroke-width="1.5"/>
  <rect x="28" y="1" width="180" height="3" rx="1.5" fill="url(#aboutTop)"/>

  <!-- Left Panel: Developer Profile Narrative -->
  <text x="28" y="34" fill="#F8FAFC" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="15.5" font-weight="700">About Me · Engineering Identity</text>
  <text x="28" y="52" fill="#64748B" font-family="'Fira Code', Consolas, monospace" font-size="10.5">General Sir John Kotelawala Defence University (KDU)</text>

  <rect x="28" y="68" width="464" height="138" rx="12" fill="#0F172A" stroke="#1E293B" stroke-width="1"/>
  <text x="46" y="94" fill="#CBD5E1" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="13">Hi! I&apos;m a <tspan fill="#00C6FF" font-weight="700">Computer Science Undergraduate</tspan> building clean,</text>
  <text x="46" y="114" fill="#CBD5E1" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="13">scalable full-stack web &amp; mobile products that solve real</text>
  <text x="46" y="134" fill="#CBD5E1" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="13">operational problems with thoughtful UI craft.</text>

  <line x1="46" y1="152" x2="474" y2="152" stroke="#1E293B" stroke-width="1"/>
  <text x="46" y="175" fill="#9D4EDD" font-family="'Fira Code', Consolas, monospace" font-size="11" font-weight="600">GOAL</text>
  <text x="90" y="175" fill="#94A3B8" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="11.5">Collaborate on impactful software, AI &amp; product teams.</text>
  <text x="46" y="194" fill="#00F5D4" font-family="'Fira Code', Consolas, monospace" font-size="10.5">STATUS: Ready for internships, open-source &amp; freelance builds</text>

  <!-- Divider -->
  <line x1="508" y1="22" x2="508" y2="210" stroke="#1E293B" stroke-width="1.2"/>

  <!-- Right Panel: Core Pillars -->
  <text x="524" y="34" fill="#F8FAFC" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="15.5" font-weight="700">Core Engineering Pillars</text>
  ${pillarNodes}
</svg>`;
}

function generateProjectCard(proj, repoInfo) {
  const stars = repoInfo?.stargazers_count ?? 0;
  const forks = repoInfo?.forks_count ?? 0;
  const primaryLang = repoInfo?.language || 'JavaScript';
  const langColor = LANG_COLORS[primaryLang] || '#00C6FF';
  const updated = formatDate(repoInfo?.updated_at);

  let tagX = 24;
  const tagNodes = proj.tags
    .map((tag) => {
      const w = tag.length * 7.2 + 20;
      const node = `
        <g transform="translate(${tagX}, 124)">
          <rect width="${w}" height="22" rx="6" fill="#0F172A" stroke="#1E293B" stroke-width="1"/>
          <text x="${w / 2}" y="14.5" text-anchor="middle" fill="#CBD5E1" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="11" font-weight="600">${esc(tag)}</text>
        </g>`;
      tagX += w + 8;
      return node;
    })
    .join('');

  const badgeWidth = proj.category.length * 7.2 + (proj.live ? 30 : 20);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="495" height="200" viewBox="0 0 495 200" role="img" aria-label="${esc(proj.title)}">
  <defs>
    <linearGradient id="bg-${esc(proj.repo)}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0B1120"/>
      <stop offset="100%" stop-color="#111827"/>
    </linearGradient>
    <linearGradient id="accent-${esc(proj.repo)}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${proj.accentA}"/>
      <stop offset="100%" stop-color="${proj.accentB}"/>
    </linearGradient>
    <radialGradient id="glow-${esc(proj.repo)}" cx="85%" cy="15%" r="55%">
      <stop offset="0%" stop-color="${proj.accentA}" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="${proj.accentA}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <style>
    .pulse { animation: pulseAnim 2.2s ease-in-out infinite; }
    @keyframes pulseAnim { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
  </style>

  <rect x="1" y="1" width="493" height="198" rx="14" fill="url(#bg-${esc(proj.repo)})" stroke="#1E293B" stroke-width="1.5"/>
  <rect x="1" y="1" width="493" height="198" rx="14" fill="url(#glow-${esc(proj.repo)})"/>
  <rect x="24" y="1" width="120" height="3" rx="1.5" fill="url(#accent-${esc(proj.repo)})"/>

  <!-- Icon Box -->
  <g transform="translate(24, 22)">
    <rect width="38" height="38" rx="10" fill="#0F172A" stroke="url(#accent-${esc(proj.repo)})" stroke-width="1.2"/>
    <g transform="translate(7, 7)">
      ${renderIcon(proj.icon, proj.accentA)}
    </g>
  </g>

  <!-- Title & Repo -->
  <text x="74" y="38" fill="#F8FAFC" font-family="'Segoe UI', Ubuntu, -apple-system, sans-serif" font-size="16" font-weight="700">${esc(proj.title)}</text>
  <text x="74" y="55" fill="#64748B" font-family="'Fira Code', Consolas, monospace" font-size="11">${esc(USERNAME)}/${esc(proj.repo)}</text>

  <!-- Category Pill -->
  <g transform="translate(${471 - badgeWidth}, 24)">
    <rect width="${badgeWidth}" height="22" rx="11" fill="#0F172A" stroke="${proj.live ? '#10B981' : '#334155'}" stroke-width="1"/>
    ${proj.live ? `<circle class="pulse" cx="13" cy="11" r="3.5" fill="#10B981"/>` : ''}
    <text x="${proj.live ? 22 : badgeWidth / 2}" y="14.5" text-anchor="${proj.live ? 'start' : 'middle'}" fill="${proj.live ? '#34D399' : proj.accentA}" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="9.5" font-weight="700" letter-spacing="0.6">${esc(proj.category)}</text>
  </g>

  <!-- Description -->
  <text x="24" y="84" fill="#CBD5E1" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="12.5">${esc(proj.line1)}</text>
  <text x="24" y="102" fill="#94A3B8" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="12.5">${esc(proj.line2)}</text>

  <!-- Tech Pills -->
  ${tagNodes}

  <!-- Footer Divider & Telemetry -->
  <line x1="24" y1="160" x2="471" y2="160" stroke="#1E293B" stroke-width="1"/>
  <circle cx="30" cy="179" r="5" fill="${langColor}"/>
  <text x="41" y="183" fill="#CBD5E1" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="11.5" font-weight="600">${esc(primaryLang)}</text>

  <text x="132" y="183" fill="#94A3B8" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="11.5">★ ${stars}   ⑂ ${forks}</text>
  <text x="225" y="183" fill="#64748B" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="11">Updated ${esc(updated)}</text>

  <text x="471" y="183" text-anchor="end" fill="${proj.accentA}" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="11" font-weight="700" letter-spacing="0.5">${esc(proj.cta)} ↗</text>
</svg>`;
}

function generateStatsCard({ user, totalStars, totalForks, totalBytes, langCount, contributions }) {
  const memberYear = user.created_at ? new Date(user.created_at).getFullYear() : 2024;
  const totalCommits = contributions.totalContributions;
  const score = Math.min(100, Math.round(45 + totalCommits / 15 + user.public_repos * 1.8));
  const grade = score >= 85 ? 'A+' : score >= 75 ? 'A' : score >= 65 ? 'B+' : 'B';
  const circumference = 2 * Math.PI * 44; // ~276.46
  const dashOffset = (circumference * (1 - score / 100)).toFixed(1);

  const tiles = [
    { label: 'CONTRIBUTIONS (1Y)', value: `${totalCommits}`, sub: `${contributions.activeDays} active days`, color: '#00C6FF' },
    { label: 'PUBLIC REPOS', value: `${user.public_repos}`, sub: `Since ${memberYear}`, color: '#9D4EDD' },
    { label: 'CODEBASE VOLUME', value: formatBytes(totalBytes), sub: `${langCount} languages`, color: '#38BDF8' },
    { label: 'COMMUNITY', value: `${user.followers} Followers`, sub: `${user.following} following · ★ ${totalStars + totalForks}`, color: '#10B981' },
  ];

  const tileSvg = tiles
    .map((t, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 22 + col * 158;
      const y = 58 + row * 68;
      return `
      <g transform="translate(${x}, ${y})">
        <rect width="148" height="58" rx="10" fill="#0F172A" stroke="#1E293B" stroke-width="1"/>
        <rect x="0" y="12" width="3" height="34" rx="1.5" fill="${t.color}"/>
        <text x="12" y="19" fill="#64748B" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="9.5" font-weight="700" letter-spacing="0.5">${esc(t.label)}</text>
        <text x="12" y="39" fill="#F8FAFC" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="16" font-weight="700">${esc(t.value)}</text>
        <text x="12" y="52" fill="#94A3B8" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="10">${esc(t.sub)}</text>
      </g>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="495" height="215" viewBox="0 0 495 215" role="img" aria-label="GitHub Developer Telemetry">
  <defs>
    <linearGradient id="statsBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0B1120"/>
      <stop offset="100%" stop-color="#111827"/>
    </linearGradient>
    <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#00C6FF"/>
      <stop offset="100%" stop-color="#9D4EDD"/>
    </linearGradient>
  </defs>
  <style>
    .ring-anim { stroke-dasharray: ${circumference.toFixed(1)}; stroke-dashoffset: ${dashOffset}; }
    .dot-pulse { animation: dotPulse 2s ease-in-out infinite; }
    @keyframes dotPulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
  </style>

  <rect x="1" y="1" width="493" height="213" rx="14" fill="url(#statsBg)" stroke="#1E293B" stroke-width="1.5"/>
  <rect x="22" y="1" width="140" height="3" rx="1.5" fill="url(#ringGrad)"/>

  <text x="22" y="34" fill="#F8FAFC" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="15" font-weight="700">Developer Telemetry</text>
  <text x="22" y="49" fill="#64748B" font-family="'Fira Code', Consolas, monospace" font-size="10.5">@${esc(USERNAME)} · live metrics</text>

  <g transform="translate(362, 18)">
    <rect width="111" height="22" rx="11" fill="#0F172A" stroke="#10B981" stroke-opacity="0.5" stroke-width="1"/>
    <circle class="dot-pulse" cx="14" cy="11" r="3.5" fill="#10B981"/>
    <text x="24" y="14.5" fill="#34D399" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="9.5" font-weight="700" letter-spacing="0.6">ACTIVE BUILDER</text>
  </g>

  ${tileSvg}

  <!-- Rank Ring -->
  <g transform="translate(410, 125)">
    <circle cx="0" cy="0" r="44" fill="#0F172A" stroke="#1E293B" stroke-width="7"/>
    <circle class="ring-anim" cx="0" cy="0" r="44" fill="none" stroke="url(#ringGrad)" stroke-width="7" stroke-linecap="round" transform="rotate(-90)"/>
    <text x="0" y="6" text-anchor="middle" fill="#F8FAFC" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="24" font-weight="800">${esc(grade)}</text>
    <text x="0" y="23" text-anchor="middle" fill="#00C6FF" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="9" font-weight="700" letter-spacing="0.8">VELOCITY</text>
    <text x="0" y="66" text-anchor="middle" fill="#64748B" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="10">Rank Score ${score}/100</text>
  </g>
</svg>`;
}

function generateLanguagesCard(topLangs, totalLangCount) {
  const shown = topLangs.slice(0, 7);
  const shownPct = shown.reduce((s, l) => s + l.pct, 0);
  const otherPct = Math.max(0, +(100 - shownPct).toFixed(1));
  const segments = otherPct > 0.2 ? [...shown, { lang: 'Other', pct: otherPct }] : shown;

  const barWidth = 451;
  let curX = 22;
  const barSegments = segments
    .map((seg, i) => {
      const w = i === segments.length - 1 ? 22 + barWidth - curX : Math.max(4, (seg.pct / 100) * barWidth);
      const color = LANG_COLORS[seg.lang] || '#64748B';
      const rect = `<rect x="${curX.toFixed(1)}" y="66" width="${Math.max(1, w).toFixed(1)}" height="12" fill="${color}"/>`;
      curX += w;
      return rect;
    })
    .join('');

  const legendItems = segments.slice(0, 8).map((seg, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 22 + col * 232;
    const y = 96 + row * 28;
    const color = LANG_COLORS[seg.lang] || '#64748B';
    const miniBarW = Math.max(4, Math.round((seg.pct / 100) * 68));
    return `
      <g transform="translate(${x}, ${y})">
        <circle cx="5" cy="7" r="4.5" fill="${color}"/>
        <text x="16" y="11" fill="#E2E8F0" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="11.5" font-weight="600">${esc(seg.lang)}</text>
        <rect x="102" y="4" width="68" height="6" rx="3" fill="#0F172A"/>
        <rect x="102" y="4" width="${miniBarW}" height="6" rx="3" fill="${color}"/>
        <text x="220" y="11" text-anchor="end" fill="#94A3B8" font-family="'Fira Code', Consolas, monospace" font-size="11">${seg.pct.toFixed(1)}%</text>
      </g>`;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="495" height="215" viewBox="0 0 495 215" role="img" aria-label="Language DNA">
  <defs>
    <linearGradient id="langBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0B1120"/>
      <stop offset="100%" stop-color="#111827"/>
    </linearGradient>
    <linearGradient id="langTop" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#9D4EDD"/>
      <stop offset="100%" stop-color="#00C6FF"/>
    </linearGradient>
    <clipPath id="barClip">
      <rect x="22" y="66" width="${barWidth}" height="12" rx="6"/>
    </clipPath>
  </defs>

  <rect x="1" y="1" width="493" height="213" rx="14" fill="url(#langBg)" stroke="#1E293B" stroke-width="1.5"/>
  <rect x="22" y="1" width="140" height="3" rx="1.5" fill="url(#langTop)"/>

  <text x="22" y="34" fill="#F8FAFC" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="15" font-weight="700">Language DNA</text>
  <text x="22" y="49" fill="#64748B" font-family="'Fira Code', Consolas, monospace" font-size="10.5">Distribution across source repositories</text>

  <g transform="translate(365, 18)">
    <rect width="108" height="22" rx="11" fill="#0F172A" stroke="#334155" stroke-width="1"/>
    <text x="54" y="14.5" text-anchor="middle" fill="#00C6FF" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="9.5" font-weight="700" letter-spacing="0.5">${totalLangCount} LANGUAGES</text>
  </g>

  <rect x="22" y="66" width="${barWidth}" height="12" rx="6" fill="#0F172A"/>
  <g clip-path="url(#barClip)">
    ${barSegments}
  </g>

  ${legendItems}
</svg>`;
}

function generateActivityOverview({ contributions, recentRepos, totalLangBytes }) {
  const recentWeeks = contributions.weeks.slice(-16);
  const maxWeek = Math.max(1, ...recentWeeks.map((w) => w.count));
  const peakWeek = recentWeeks.reduce((best, w) => (w.count > best.count ? w : best), { count: 0, date: '' });

  const chartBaseY = 196;
  const chartMaxH = 104;
  const barStep = 28;
  const bars = recentWeeks
    .map((w, i) => {
      const h = w.count === 0 ? 4 : Math.max(8, Math.round((w.count / maxWeek) * chartMaxH));
      const x = 28 + i * barStep;
      const y = chartBaseY - h;
      const isPeak = w.count === peakWeek.count && w.count > 0;
      return `
        <rect x="${x}" y="${chartBaseY - chartMaxH}" width="18" height="${chartMaxH}" rx="4" fill="#0F172A"/>
        <rect x="${x}" y="${y}" width="18" height="${h}" rx="4" fill="${isPeak ? '#00F5D4' : 'url(#barGrad)'}" opacity="${w.count === 0 ? '0.25' : '0.95'}"/>
        ${isPeak ? `<text x="${x + 9}" y="${y - 6}" text-anchor="middle" fill="#00F5D4" font-family="'Fira Code', Consolas, monospace" font-size="9.5" font-weight="700">${w.count}</text>` : ''}
      `;
    })
    .join('');

  const recentFeed = recentRepos.slice(0, 4).map((r, idx) => {
    const y = 76 + idx * 38;
    const lang = r.language || 'Markdown';
    const dotColor = LANG_COLORS[lang] || '#00C6FF';
    return `
      <g transform="translate(520, ${y})">
        <rect width="452" height="31" rx="8" fill="#0F172A" stroke="#1E293B" stroke-width="1"/>
        <circle cx="15" cy="15.5" r="4.5" fill="${dotColor}"/>
        <text x="28" y="19.5" fill="#F8FAFC" font-family="'Fira Code', Consolas, monospace" font-size="11.5" font-weight="600">${esc(r.name)}</text>
        <text x="325" y="19.5" text-anchor="end" fill="#94A3B8" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="10.5">${esc(lang)}</text>
        <text x="438" y="19.5" text-anchor="end" fill="#00C6FF" font-family="'Fira Code', Consolas, monospace" font-size="10.5">${esc(relativeTime(r.updated_at))}</text>
      </g>`;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="248" viewBox="0 0 1000 248" role="img" aria-label="GitHub Activity Overview">
  <defs>
    <linearGradient id="actBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0B1120"/>
      <stop offset="100%" stop-color="#111827"/>
    </linearGradient>
    <linearGradient id="barGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#00C6FF"/>
      <stop offset="100%" stop-color="#9D4EDD"/>
    </linearGradient>
    <linearGradient id="actTop" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#00C6FF"/>
      <stop offset="50%" stop-color="#9D4EDD"/>
      <stop offset="100%" stop-color="#00F5D4"/>
    </linearGradient>
  </defs>

  <rect x="1" y="1" width="998" height="246" rx="14" fill="url(#actBg)" stroke="#1E293B" stroke-width="1.5"/>
  <rect x="28" y="1" width="220" height="3" rx="1.5" fill="url(#actTop)"/>

  <!-- Left Panel: Weekly Cadence -->
  <text x="28" y="34" fill="#F8FAFC" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="15.5" font-weight="700">16-Week Contribution Cadence</text>
  <text x="28" y="51" fill="#64748B" font-family="'Fira Code', Consolas, monospace" font-size="10.5">${contributions.totalContributions} contributions (1Y) · Peak week: ${peakWeek.count} commits</text>

  <!-- Subtle Horizontal Guide Lines -->
  <line x1="28" y1="92" x2="472" y2="92" stroke="#1E293B" stroke-dasharray="3 4"/>
  <line x1="28" y1="144" x2="472" y2="144" stroke="#1E293B" stroke-dasharray="3 4"/>
  ${bars}

  <text x="28" y="220" fill="#64748B" font-family="'Fira Code', Consolas, monospace" font-size="10">16w ago</text>
  <text x="250" y="220" text-anchor="middle" fill="#94A3B8" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="10.5">Consistent shipping rhythm across web, mobile &amp; 3D</text>
  <text x="472" y="220" text-anchor="end" fill="#00C6FF" font-family="'Fira Code', Consolas, monospace" font-size="10">This week</text>

  <!-- Center Divider -->
  <line x1="496" y1="24" x2="496" y2="224" stroke="#1E293B" stroke-width="1.2"/>

  <!-- Right Panel: Latest Shipped Repos -->
  <text x="520" y="34" fill="#F8FAFC" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="15.5" font-weight="700">Recently Active Repositories</text>
  <text x="520" y="51" fill="#64748B" font-family="'Fira Code', Consolas, monospace" font-size="10.5">Live repository pulse · ${formatBytes(totalLangBytes)} total source indexed</text>

  ${recentFeed}
</svg>`;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const [user, repos, contributions] = await Promise.all([
    ghFetch(`https://api.github.com/users/${USERNAME}`),
    ghFetch(`https://api.github.com/users/${USERNAME}/repos?per_page=100&sort=updated`),
    fetchContributionData(),
  ]);

  const ownRepos = repos.filter((r) => !r.fork);
  const repoByName = new Map(ownRepos.map((r) => [r.name, r]));

  // Aggregate language bytes across non-fork repos
  const langMap = {};
  await Promise.all(
    ownRepos.map(async (r) => {
      try {
        const langs = await ghFetch(r.languages_url);
        for (const [k, v] of Object.entries(langs)) {
          langMap[k] = (langMap[k] || 0) + v;
        }
      } catch {
        // Ignore individual language lookup failures
      }
    }),
  );

  const totalLangBytes = Object.values(langMap).reduce((a, b) => a + b, 0);
  const topLangs = Object.entries(langMap)
    .sort((a, b) => b[1] - a[1])
    .map(([lang, bytes]) => ({
      lang,
      bytes,
      pct: totalLangBytes > 0 ? +((bytes / totalLangBytes) * 100).toFixed(1) : 0,
    }));

  const totalStars = ownRepos.reduce((s, r) => s + (r.stargazers_count || 0), 0);
  const totalForks = ownRepos.reduce((s, r) => s + (r.forks_count || 0), 0);

  // 0. Hero Banner & About Me Cards
  fs.writeFileSync(
    path.join(OUT_DIR, 'hero-banner.svg'),
    generateHeroBanner({ user, contributions }),
    'utf8',
  );
  fs.writeFileSync(
    path.join(OUT_DIR, 'about-me.svg'),
    generateAboutCard(),
    'utf8',
  );

  // 1. Featured Project Cards
  for (const proj of FEATURED_PROJECTS) {
    const svg = generateProjectCard(proj, repoByName.get(proj.repo));
    fs.writeFileSync(path.join(OUT_DIR, proj.file), svg, 'utf8');
  }

  // 2. Developer Telemetry Card
  fs.writeFileSync(
    path.join(OUT_DIR, 'github-stats.svg'),
    generateStatsCard({
      user,
      totalStars,
      totalForks,
      totalBytes: totalLangBytes,
      langCount: topLangs.length,
      contributions,
    }),
    'utf8',
  );

  // 3. Top Languages Card
  fs.writeFileSync(
    path.join(OUT_DIR, 'top-languages.svg'),
    generateLanguagesCard(topLangs, topLangs.length),
    'utf8',
  );

  // 4. Activity Overview Card
  fs.writeFileSync(
    path.join(OUT_DIR, 'activity-overview.svg'),
    generateActivityOverview({
      contributions,
      recentRepos: ownRepos.filter((r) => r.name !== USERNAME),
      totalLangBytes,
    }),
    'utf8',
  );

  console.log(`Generated ${FEATURED_PROJECTS.length + 5} SVG cards in ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
