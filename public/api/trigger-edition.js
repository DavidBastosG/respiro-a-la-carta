import { handleSchedule } from '@vercel/schedules';

const DEFAULT_REPO = 'rebcmayo/respiro-a-la-carta';
const DEFAULT_WORKFLOW = 'daily-edition.yml';
const DEFAULT_REF = 'main';
const SITE_ORIGIN = 'https://respiro-a-la-carta.vercel.app';

function getTodayMadrid() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Madrid',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const byType = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${byType.year}-${byType.month}-${byType.day}`;
}

async function editionAlreadyPublished(dateStr) {
  try {
    const resp = await fetch(`${SITE_ORIGIN}/data/archive/${encodeURIComponent(dateStr)}.json`, {
      method: 'HEAD',
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    return resp.ok;
  } catch (err) {
    console.warn(`[trigger-edition] Could not check archive for ${dateStr}:`, err?.message || err);
    return false;
  }
}

export const POST = handleSchedule(async (metadata) => {
  const todayMadrid = getTodayMadrid();
  console.log(
    `[trigger-edition] Schedule "${metadata.name}" run ${metadata.executionId} (scheduledAt=${metadata.scheduledAt.toISOString()}, todayMadrid=${todayMadrid})`
  );

  const token = (process.env.GITHUB_DISPATCH_TOKEN || process.env.GITHUB_TOKEN || '').trim();
  if (!token) {
    const msg = 'Missing GITHUB_DISPATCH_TOKEN (or GITHUB_TOKEN) in Vercel Environment Variables.';
    console.error(`[trigger-edition] ${msg}`);
    throw new Error(msg);
  }

  const alreadyPublished = await editionAlreadyPublished(todayMadrid);
  if (alreadyPublished) {
    console.log(`[trigger-edition] Edition ${todayMadrid} already exists on live site. Skipping dispatch.`);
    return;
  }

  const repo = (process.env.GITHUB_REPO || DEFAULT_REPO).trim();
  const workflow = (process.env.GITHUB_WORKFLOW_FILE || DEFAULT_WORKFLOW).trim();
  const ref = (process.env.GITHUB_WORKFLOW_REF || DEFAULT_REF).trim();
  const dispatchUrl = `https://api.github.com/repos/${repo}/actions/workflows/${encodeURIComponent(workflow)}/dispatches`;

  const resp = await fetch(dispatchUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
      'User-Agent': 'respiro-a-la-carta-vercel-schedule',
    },
    body: JSON.stringify({ ref }),
    signal: AbortSignal.timeout(15000),
  });

  if (!resp.ok) {
    const body = await resp.text().catch(() => '');
    const msg = `GitHub dispatch failed: HTTP ${resp.status} ${body.slice(0, 300)}`;
    console.error(`[trigger-edition] ${msg}`);
    throw new Error(msg);
  }

  console.log(`[trigger-edition] Dispatched ${repo}/${workflow} on ref=${ref} for ${todayMadrid} (HTTP ${resp.status}).`);
});
