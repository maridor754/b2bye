import { expect, serveFixture, test } from './fixtures';

const BOARDS = [
  {
    id: 'justjoinit',
    origin: 'https://justjoin.it',
    path: '/',
    card: '.oc-container:has(.oc-company-meta)',
    title: 'Rust Engineer',
  },
  {
    id: 'nofluffjobs',
    origin: 'https://nofluffjobs.com',
    path: '/pl',
    card: 'a[nfj-postings-item]',
    title: 'Frontend Developer',
  },
  {
    id: 'theprotocol',
    origin: 'https://theprotocol.it',
    path: '/filtry/praca',
    card: 'a[data-test="list-item-offer"]',
    title: 'QA Engineer',
  },
  {
    id: 'bulldogjob',
    origin: 'https://bulldogjob.pl',
    path: '/companies/jobs',
    card: 'a[href*="/companies/jobs/"]:has(h3)',
    title: 'Java Developer',
  },
  {
    id: 'czyjesteldorado',
    origin: 'https://czyjesteldorado.pl',
    path: '/search',
    card: '[data-offer-id]',
    title: 'Go Engineer',
  },
  {
    id: 'linkedin',
    origin: 'https://www.linkedin.com',
    path: '/jobs/search/',
    card: '[role="button"][componentkey^="job-card-component-ref-"]',
    title: 'Kotlin Developer',
  },
] as const;

for (const board of BOARDS) {
  test(`${board.id}: "bye" removes every offer of a company and it stays gone`, async ({
    context,
  }) => {
    await serveFixture(context, board.origin, board.id);
    const page = await context.newPage();
    await page.goto(board.origin + board.path);

    const offer = page.locator(board.card).filter({ hasText: board.title });
    await expect(offer).toBeVisible();
    await offer.hover();
    await offer.locator('b2bye-action').click();

    await expect(offer).toBeHidden();
    await expect(page).toHaveURL(board.origin + board.path); // the card's own link never fired
    await expect(page.locator('b2bye-toast')).toContainText('Waved bye to Product Co');

    await page.reload();
    await expect(page.locator(board.card).filter({ hasText: board.title })).toBeHidden();
  });
}

test('agencies that declare a KRAZ number are hidden automatically', async ({ context }) => {
  await serveFixture(context, 'https://nofluffjobs.com', 'nofluffjobs');
  const page = await context.newPage();
  await page.goto('https://nofluffjobs.com/pl');
  await expect(page.locator('a[nfj-postings-item]').filter({ hasText: 'KRAZ' })).toBeHidden();
  await expect(
    page.locator('a[nfj-postings-item]').filter({ hasText: 'Product Co' }),
  ).toBeVisible();
});

test('undo brings the company back', async ({ context }) => {
  await serveFixture(context, 'https://theprotocol.it', 'theprotocol');
  const page = await context.newPage();
  await page.goto('https://theprotocol.it/filtry/praca');
  const offer = page.locator('a[data-test="list-item-offer"]').filter({ hasText: 'Product Co' });
  await offer.hover();
  await offer.locator('b2bye-action').click();
  await expect(offer).toBeHidden();
  await page.locator('b2bye-toast').getByRole('button', { name: 'Undo' }).click();
  await expect(offer).toBeVisible();
});

test('options page: add a company, switch language, browse the default list', async ({
  context,
  openExtensionPage,
}) => {
  await serveFixture(context, 'https://theprotocol.it', 'theprotocol');
  const options = await openExtensionPage('options.html');
  await expect(options.locator('#version')).toHaveText(/^Version \d+\.\d+\.\d+$/);
  await expect(options.locator('#default-entries .entry').first()).toBeVisible();

  await options.locator('#blocked-panel input').fill('Product Co');
  await options.locator('#blocked-panel button[type=submit]').click();
  await expect(options.locator('#blocked-panel li')).toHaveText(/Product Co/);

  const board = await context.newPage();
  await board.goto('https://theprotocol.it/filtry/praca');
  await expect(
    board.locator('a[data-test="list-item-offer"]').filter({ hasText: 'Product Co' }),
  ).toBeHidden();

  await options.locator('#language').selectOption('pl');
  await expect(options.locator('h1').first()).toHaveText('Moje listy');
});

test('popup shows lifetime stats and adds companies', async ({ openExtensionPage }) => {
  const popup = await openExtensionPage('popup.html');
  await expect(popup.locator('#lifetime')).toHaveText('0');
  await expect(popup.locator('#page')).toContainText('supported job boards only');
  await popup.locator('#add-input').fill('Someone');
  await popup.locator('#add-form button').click();
  await expect(popup.locator('#add-input')).toHaveValue('');
});
