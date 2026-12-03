// ---------------------------------------------------------------------------
// Single source of truth for your identity. Edit this file to update your
// name, role, or links anywhere on the site.
// ---------------------------------------------------------------------------

export const site = {
  name: 'Archit Gupta',
  role: 'PhD Candidate',
  affiliation: {
    name: 'Byrne Lab',
    url: 'https://med.uth.edu/neuroscience/faculty-labs/byrne-lab/',
  },
  university: 'UTHealth Houston',
  // Under the name on the personal pages (notes), instead of "role, university".
  personalLine: 'In my own time',
  email: 'archit.gupta@uth.tmc.edu',
  location: 'Houston, TX',
  // Lives in /public; prefix with import.meta.env.BASE_URL wherever it's used.
  avatar: 'profile_pic.jpg',
  // Default link-preview image. Square, so the small Twitter/X card is used.
  ogImage: 'profile_pic.jpg',

  // One short line that introduces you. Markdown-free, plain text for now.
  tagline: 'PhD candidate in neuroscience at UTHealth Houston.',

  // Homepage search/share snippet. Keep it between 25 and 160 characters.
  description:
    'Archit Gupta, PhD candidate in neuroscience at UTHealth Houston, investigating circuit mechanisms of learning and memory.',

  // Third-person bio for machines: the homepage Person JSON-LD and /llms.txt.
  bio:
    'Archit Gupta is a PhD candidate in neuroscience in the Byrne lab at the University of Texas Health Science Center at Houston, developing computational tools to understand how neural circuit dynamics support learning and memory.',

  // Research themes, most current first. Feed the Person JSON-LD
  // (`knowsAbout`) and the themes list in /llms.txt.
  themes: [
    'Learning and memory',
    'Neural variability',
    'Decision making',
    'Neural circuits',
    'Population encoding',
  ],

  // Substack publication (notes are mirrored from src/data/substack.xml).
  substack: 'https://architg1.substack.com',

  socials: [
    { name: 'Substack', url: 'https://substack.com/@architg1' },
    { name: 'GitHub', url: 'https://github.com/architg1' },
    { name: 'Google Scholar', short: 'Scholar', url: 'https://scholar.google.com/citations?user=xn_Nd5kAAAAJ&hl=en' },
    { name: 'LinkedIn', url: 'https://www.linkedin.com/in/architgupta18/' },
    { name: 'Email', url: 'mailto:archit.gupta@uth.tmc.edu' },
  ],
} as const;

export type Site = typeof site;
