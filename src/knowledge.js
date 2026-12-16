// Facts about Avishake come from the knowledge base's approved public export, fetched by
// `npm run knowledge` into src/knowledge/ (git-ignored, sha256-checked). A missing file fails the
// build, so a deploy never ships without facts. Never edit facts here: change them in
// personal-knowledge-base and publish. Media (photos, videos) are this site's own and are mapped
// to knowledge ids in the components that show them.
import personFile from '@/knowledge/v1/person.json';
import contactFile from '@/knowledge/v1/contact.json';
import educationFile from '@/knowledge/v1/education.json';
import eventsFile from '@/knowledge/v1/events.json';
import experienceFile from '@/knowledge/v1/experience.json';
import honorsFile from '@/knowledge/v1/honors.json';
import publicationsFile from '@/knowledge/v1/publications.json';
import organizationsFile from '@/knowledge/v1/organizations.json';
import projectsFile from '@/knowledge/v1/projects.json';
import skillsFile from '@/knowledge/v1/skills.json';
import categoriesFile from '@/knowledge/v1/skill-categories.json';

function need(value, what) {
  if (value === undefined || value === null || value === '') throw new Error(`knowledge: missing ${what}`);
  return value;
}

export const person = need(personFile.item, 'person');
export const name = need(person.name?.full, 'person name');
export const headline = need(person.headline, 'headline');
export const tagline = person.tagline ?? '';

const emailPoint = contactFile.items.find((c) => c.kind === 'email' && c.preferred) ?? contactFile.items.find((c) => c.kind === 'email');
export const email = need(emailPoint?.value, 'email');

const P = person.profiles ?? {};
/** Public profiles in a fixed order, only those the knowledge base has. */
export const links = [
  ['GitHub', P.github?.url],
  ['LinkedIn', P.linkedin?.url],
  ['X', P.x?.url],
  ['Scholar', P.scholar?.url],
  ['Blog', P.blog?.url],
  ['Portfolio', P.site?.url],
]
  .filter(([, url]) => url)
  .map(([label, url]) => ({ label, url }));
export const githubHandle = need(P.github?.handle, 'GitHub handle');

const orgName = new Map(organizationsFile.items.map((o) => [o.id, o.name]));
const year = (d) => String(d ?? '').slice(0, 4);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "2023-08-03" → "Aug 2023", "2020" → "2020" (the knowledge base's own precision, never more). */
const when = (d) => {
  const [y, m] = String(d ?? '').split('-');
  return m ? `${MONTHS[Number(m) - 1]} ${y}` : y ?? '';
};
const span = (a, b) => (b === undefined ? when(a) : `${when(a)} – ${b ? when(b) : 'present'}`);

/** Kinds of journey entries, in the order the timeline's filter shows them. */
export const journeyKinds = [
  { id: 'work', label: 'Work' },
  { id: 'education', label: 'Education' },
  { id: 'publication', label: 'Publications' },
  { id: 'honor', label: 'Honors' },
  { id: 'venture', label: 'Ventures' },
  { id: 'life', label: 'Life' },
];

/**
 * The journey, oldest first: school stages and degrees (start and completion), work, publications,
 * honors, the organizations the owner founded, and public life events. Every text is the knowledge
 * base's own field; nothing is written here.
 */
export const journey = (() => {
  const out = [];
  const add = (e) => out.push({ detail: '', subtitle: '', link: '', ...e, year: year(e.date) });
  for (const e of educationFile.items) {
    const where = e.school ?? orgName.get(e.institution) ?? '';
    const cred = e.credential?.name ?? '';
    const grade = e.grades?.cgpa ? `CGPA ${e.grades.cgpa}/${e.grades.scale ?? 10}${e.grades.division ? `, ${e.grades.division}` : ''}` : '';
    const coursework = (e.coursework ?? []).length ? `Coursework: ${e.coursework.join(', ')}.` : '';
    if (e.start) add({ id: `${e.id}#start`, kind: 'education', date: String(e.start), when: when(e.start), title: where, subtitle: cred, detail: coursework });
    if (e.end) add({ id: `${e.id}#end`, kind: 'education', date: String(e.end), when: when(e.end), title: `Completed: ${e.credential?.short ?? cred}`, subtitle: where, detail: grade });
  }
  for (const x of experienceFile.items) {
    const org = orgName.get(x.organization) ?? '';
    add({ id: x.id, kind: 'work', date: String(x.start), when: span(x.start, x.end ?? null), title: x.role, subtitle: [org, x.location].filter(Boolean).join(' · '), detail: x.summary ?? '', current: !x.end });
  }
  for (const p of publicationsFile.items) {
    add({ id: p.id, kind: 'publication', date: String(p.published), when: when(p.published), title: p.title, subtitle: p.venue ?? '', detail: (p.authors ?? []).join(', '), link: p.url ?? (p.doi ? `https://doi.org/${p.doi}` : '') });
  }
  for (const h of honorsFile.items) add({ id: h.id, kind: 'honor', date: String(h.date), when: when(h.date), title: h.title, subtitle: h.issuer ?? '', detail: h.description ?? '' });
  for (const o of organizationsFile.items) {
    if (!o.founded?.date || !(o.founders ?? []).includes(person.id)) continue;
    add({ id: `${o.id}#founded`, kind: 'venture', date: String(o.founded.date), when: when(o.founded.date), title: `Founded ${o.name}`, subtitle: o.tagline ?? '', detail: o.about ?? '' });
  }
  for (const ev of eventsFile.items) add({ id: ev.id, kind: 'life', date: String(ev.date), when: when(ev.date), title: ev.title, subtitle: ev.location ?? '', detail: ev.description ?? '' });
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
})();

/** Most recent public projects that have a link (newest first). */
export function recentProjects(n) {
  return projectsFile.items
    .filter((p) => p.links?.repo || p.links?.live)
    .sort((a, b) => String(b.start ?? '').localeCompare(String(a.start ?? '')))
    .slice(0, n)
    .map((p) => ({ title: p.title, url: p.links.live ?? p.links.repo, tagline: p.tagline ?? '' }));
}

const catOrder = new Map(categoriesFile.items.map((c) => [c.id, c.order ?? 99]));
/** Skill names in the knowledge base's category and skill order. */
export const skills = skillsFile.items
  .slice()
  .sort((a, b) => (catOrder.get(a.category) ?? 99) - (catOrder.get(b.category) ?? 99) || (a.order ?? 999) - (b.order ?? 999))
  .map((s) => s.name);
