import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'yaml';

const root = process.cwd();
const isProductionBuild = process.env.NODE_ENV !== 'development';
const errors = [];

async function documents(directory) {
  const names = (await readdir(join(root, directory), { withFileTypes: true }))
    .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
    .map((entry) => entry.name);
  return Promise.all(names.map(async (name) => {
    const filePath = join(root, directory, name);
    const source = await readFile(filePath, 'utf8');
    const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
    if (!match?.[1]) {
      errors.push(`${directory}/${name}: missing YAML frontmatter`);
      return { file: name, data: {} };
    }
    try {
      return { file: name, data: parse(match[1]) ?? {} };
    } catch (error) {
      errors.push(`${directory}/${name}: invalid YAML (${String(error)})`);
      return { file: name, data: {} };
    }
  }));
}

const vagues = await documents('src/content/vagues');
const comunicats = await documents('src/content/comunicats');
for (const entry of [...vagues, ...comunicats]) {
  if (entry.data.example === true && isProductionBuild) {
    errors.push(`${entry.file}: example:true is forbidden in a production build`);
  }
}

const releaseGroups = new Map();
for (const { file, data } of comunicats) {
  if (typeof data.number !== 'number' || typeof data.translationKey !== 'string') continue;
  const group = releaseGroups.get(data.translationKey) ?? [];
  group.push({ file, data });
  releaseGroups.set(data.translationKey, group);
}
const officialReleases = [];
for (const [translationKey, translations] of releaseGroups) {
  const first = translations[0];
  if (!first) continue;
  officialReleases.push({ translationKey, number: first.data.number });
  const languages = new Set();
  for (const translated of translations) {
    if (languages.has(translated.data.language)) errors.push(`${translated.file}: duplicate language for ${translationKey}`);
    languages.add(translated.data.language);
    if (translated.data.number !== first.data.number || translated.data.schoolYear !== first.data.schoolYear) {
      errors.push(`${translated.file}: translations must share official number and schoolYear`);
    }
  }
}
officialReleases.sort((a, b) => a.number - b.number);
officialReleases.forEach((release, index) => {
  const expected = index + 1;
  if (release.number !== expected) errors.push(`${release.translationKey}: expected release number ${expected}, found ${release.number}`);
});

if (errors.length) {
  console.error('Content validation failed:\n' + errors.map((error) => `- ${error}`).join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Content validation passed (${vagues.length} vagues, ${officialReleases.length} official releases).`);
}
