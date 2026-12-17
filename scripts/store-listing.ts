/**
 * Store listing sync (logic and tests: src/release/store-listing.ts). Runs on plain Node 26
 * (type stripping) with no npm packages, because the amo command holds store secrets.
 *
 *   node scripts/store-listing.ts check
 *   node scripts/store-listing.ts amo [--dry-run]       env: AMO_JWT_ISSUER, AMO_JWT_SECRET,
 *                                                       FIREFOX_EXTENSION_ID, IMAGES=true|false
 *   node scripts/store-listing.ts manual-issue <before.json|""> <images-changed: true|false>
 */
import { createHmac, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import {
  amoAddonPatch,
  amoCaptions,
  listingProblems,
  manualStoresIssue,
  type Listing,
} from '../src/release/store-listing.ts';

const LISTING_PATH = 'store/listing.json';
const SCREENSHOTS = [1, 2, 3, 4].map((n) => `store/en/screenshot-${n}.png`);
const AMO = 'https://addons.mozilla.org/api/v5/addons/addon';

const load = (path: string) => JSON.parse(readFileSync(path, 'utf8')) as Listing;

function check(listing: Listing) {
  const problems = listingProblems(listing);
  for (const p of problems) console.log(`::error file=${LISTING_PATH}::${p}`);
  if (problems.length) process.exit(1);
}

const b64url = (data: string | Buffer) => Buffer.from(data).toString('base64url');

/** AMO API auth: an HS256 JWT signed with the API secret, valid for one minute. */
function amoToken(issuer: string, secret: string): string {
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify({ iss: issuer, jti: randomUUID(), iat: now, exp: now + 60 }));
  const sig = createHmac('sha256', secret).update(`${head}.${body}`).digest('base64url');
  return `${head}.${body}.${sig}`;
}

async function amo(listing: Listing, dryRun: boolean) {
  const issuer = process.env.AMO_JWT_ISSUER ?? '';
  const secret = process.env.AMO_JWT_SECRET ?? '';
  const id = process.env.FIREFOX_EXTENSION_ID ?? '';
  const images = process.env.IMAGES === 'true';
  const addon = `${AMO}/${encodeURIComponent(id)}/`;
  const captions = amoCaptions(listing);

  if (dryRun) {
    console.log(
      JSON.stringify({ addon, patch: amoAddonPatch(listing), captions, images }, null, 2),
    );
    return;
  }
  if (!issuer || !secret || !id)
    throw new Error('AMO_JWT_ISSUER, AMO_JWT_SECRET and FIREFOX_EXTENSION_ID are required');

  async function call(method: string, url: string, body?: unknown): Promise<unknown> {
    const isForm = body instanceof FormData;
    const res = await fetch(url, {
      method,
      headers: {
        Authorization: `JWT ${amoToken(issuer, secret)}`,
        ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body ? { body: isForm ? body : JSON.stringify(body) } : {}),
    });
    const text = await res.text();
    if (!res.ok) throw new Error(`${method} ${url}: HTTP ${res.status} ${text.slice(0, 500)}`);
    return text ? JSON.parse(text) : null;
  }

  await call('PATCH', addon, amoAddonPatch(listing));
  console.log('Summary and description updated.');

  const detail = (await call('GET', addon)) as { previews?: { id: number }[] };
  let previews = (detail.previews ?? []).map((p) => p.id);

  if (images) {
    for (const previewId of previews) await call('DELETE', `${addon}previews/${previewId}/`);
    previews = [];
    for (const [i, path] of SCREENSHOTS.entries()) {
      const form = new FormData();
      form.append(
        'image',
        new Blob([readFileSync(path)], { type: 'image/png' }),
        `screenshot-${i + 1}.png`,
      );
      form.append('position', String(i));
      const created = (await call('POST', `${addon}previews/`, form)) as { id: number };
      previews.push(created.id);
      await sleep(500);
    }
    console.log(`Uploaded ${previews.length} screenshots.`);
  }

  if (previews.length !== captions.length) {
    console.log(
      `::warning title=Firefox screenshots::AMO has ${previews.length} screenshots, the listing has ${captions.length} captions. Run the workflow with "Re-upload the Firefox screenshots".`,
    );
  }
  for (const [i, previewId] of previews.entries()) {
    const caption = captions[i];
    if (caption) await call('PATCH', `${addon}previews/${previewId}/`, { caption, position: i });
  }
  console.log('Captions updated.');
}

const [command, ...args] = process.argv.slice(2);
const listing = load(LISTING_PATH);
check(listing);

if (command === 'check') {
  console.log('Listing OK.');
} else if (command === 'amo') {
  await amo(listing, args.includes('--dry-run'));
} else if (command === 'manual-issue') {
  const [beforePath, imagesChanged] = args;
  const before = beforePath ? load(beforePath) : null;
  process.stdout.write(manualStoresIssue(before, listing, imagesChanged === 'true'));
} else {
  console.error(
    'Usage: node scripts/store-listing.ts check|amo [--dry-run]|manual-issue <before> <images>',
  );
  process.exit(2);
}
