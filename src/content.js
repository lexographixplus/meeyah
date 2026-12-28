export const email = 'mariamasanyang.co.hire@gmail.com'
export const linkedin = 'https://www.linkedin.com/in/mariama-sanyang-508789300'
export const introduction =
  'I lead communications at CorpsAfrica/The Gambia and produce documentaries about community-led development.'

export const work = [
  {
    slug: 'documenting-community-led-development',
    name: 'CorpsAfrica/The Gambia',
    line: 'Documenting 125 community projects',
    category: 'Development communication',
    title: 'Documenting community-led development across <em>The Gambia</em>',
    role: 'Communications Lead',
    period: 'April 2025 – present',
    org: 'CorpsAfrica/The Gambia',
    description:
      'At CorpsAfrica/The Gambia, I support communication and documentation for 125 community development projects.',
    detail:
      'I document work in education, health, water and sanitation, agriculture, livelihoods, climate action and social inclusion. I produce multimedia stories and reports, and collaborate with communications teams across CorpsAfrica’s West African network.',
  },
  {
    slug: 'tekki-fi-youth-employment',
    name: 'Tekki-Fi',
    line: 'Youth employment and communications',
    category: 'Development communication',
    title: 'Youth employment and the <em>Tekki-Fi Project</em>',
    role: 'Monitoring, Evaluation & Communications',
    period: '2021 – 2022',
    org: 'IMVF',
    description:
      'Tekki-Fi was an EU-funded initiative focused on youth employment and economic opportunities in The Gambia.',
    detail:
      'My work at IMVF combined communications with monitoring and evaluation. I supported the team in following the programme’s progress and communicating its work on opportunities for young people.',
  },
  {
    slug: 'bamboo-village-resort',
    name: 'Bamboo Village Resort',
    line: 'Marketing and public relations',
    category: 'Branding & digital communications',
    title: 'Brand visibility for <em>Bamboo Village Resort</em>',
    role: 'Marketing & Public Relations Manager',
    period: '2023 – 2024',
    org: 'Bamboo Village Resort / Seaview Group',
    description:
      'I managed marketing and public relations for Bamboo Village Resort, part of the Seaview Group.',
    detail:
      'In hospitality, my work extended from how the resort presented itself to how it communicated with clients. I worked on brand visibility, client engagement and business development.',
  },
  {
    slug: 'community-development-documentaries',
    films: [
      // Add one { title: 'Film title', url: 'https://drive.google.com/file/d/FILE_ID/view' } per film.
    ],
    name: 'Community documentaries',
    line: 'Documentary production in The Gambia',
    category: 'Documentaries & video production',
    title: 'Community-led development <em>in The Gambia</em>',
    role: 'Producer',
    org: 'CorpsAfrica/The Gambia',
    description:
      'I produce documentaries and field stories about community development and local leadership in The Gambia.',
    detail:
      'The work explores how communities shape change. As a producer, I’m interested in whose voices we hear and how people participate in telling their own stories.',
  },
  {
    slug: 'giz-ecowas-pilot-project',
    name: 'GIZ ECOWAS Pilot Project',
    line: 'Qualitative research',
    category: 'Research',
    title: 'Research for the <em>GIZ ECOWAS Pilot Project</em>',
    role: 'Qualitative Researcher',
    period: '2022',
    org: 'GIZ',
    description:
      'I contributed qualitative research to the GIZ ECOWAS Pilot Project, a regional development initiative.',
  },
]

export const experience = [
  [work[0].org, work[0].role, work[0].period],
  [work[2].org, work[2].role, work[2].period],
  ['GIZ, ECOWAS Pilot Project', work[4].role, '2022'],
  ['Malagen Investigative Media', 'Digital Communications Manager', '2022'],
  ['IMVF, EU-funded Tekki-Fi Project', work[1].role, work[1].period],
]
export const services = [
  [
    'Strategic communications & institutional positioning',
    'I work with organisations to shape how they present themselves and plan what they want to say. At CorpsAfrica/The Gambia, this includes communications planning and institutional visibility.',
    [
      'Communication strategies and audits',
      'Institutional planning and positioning',
      'Corporate branding',
      'Editorial planning and content strategy',
    ],
  ],
  [
    'Development communication & impact storytelling',
    'I document programmes and the communities behind them. At CorpsAfrica, I support communication and documentation across 125 community development projects.',
    [
      'Development reporting',
      'Impact documentation',
      'Documentary and multimedia production',
      'Community stories and case studies',
    ],
  ],
  [
    'Public relations & stakeholder engagement',
    'I help organisations build relationships with journalists, partners and clients. This was central to my work with Bamboo Village Resort and the Seaview Group.',
    [
      'Public relations strategy',
      'Media relations',
      'Stakeholder mapping and engagement',
      'Event and partnership communications',
    ],
  ],
  [
    'Digital communications & content production',
    'I plan and produce content for digital audiences, drawing on my experience managing digital communications at Malagen Investigative Media.',
    [
      'Digital strategy',
      'Social media planning',
      'Newsletters and publications',
      'Photography and visual storytelling',
    ],
  ],
  [
    'Project coordination & communication support',
    'I support teams with reporting, events and communications training. I’ve trained and supported more than 100 young people and volunteers in communications, storytelling, branding and visibility.',
    [
      'Programme communication',
      'Visibility and reporting',
      'Training and facilitation',
      'Stakeholder and event coordination',
    ],
  ],
]

export function defaultProfile() {
  return {
    introduction,
    bio: `My work in communications has taken me from investigative media and hospitality to international development. Today I lead communications at CorpsAfrica/The Gambia.

When I document a project, I’m interested in who tells the story and how the people involved get to shape it.`,
    more: `I oversee how CorpsAfrica/The Gambia presents its work, coordinate multimedia stories and support partnerships across West Africa. I’ve also taken part in international gatherings in Morocco, Kenya and Rwanda.`,
    experience: experience.map(([org, role, period = '']) => ({ org, role, period })),
    image: '',
    alt: '',
  }
}
