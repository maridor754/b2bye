/**
 * English source strings. Every other locale must provide exactly these keys
 * (enforced by the `Messages` type). Plural forms use Intl.PluralRules categories.
 */
export const en = {
  'app.tagline': 'Wave bye to middlemen on IT job boards',
  'common.on': 'On',
  'common.off': 'Off',
  'common.add': 'Add',
  'common.remove': 'Remove',
  'common.undo': 'Undo',
  'common.settings': 'Settings',
  'common.search': 'Search',

  'popup.thisPage': 'This page',
  'popup.unsupported': 'B2Bye works on supported job boards only.',
  'popup.siteOff': 'Switched off on this site',
  'popup.hiddenOffers': 'Hidden offers',
  'popup.companies': 'Companies',
  'popup.lifetime': 'Waved bye, all time',
  'popup.nothingHidden': 'Nothing hidden here. Clean board!',
  'popup.addPlaceholder': 'Company name…',
  'popup.addLabel': 'Wave bye to a company',
  'popup.showCompany': 'Show again',
  'popup.toggleLabel': 'B2Bye enabled',
  'popup.siteToggleLabel': 'Enabled on this site',
  'popup.reloadHint': 'Open a job board tab to see what was hidden.',

  'button.bye': 'bye',
  'button.byeTitle': 'Hide all offers from {company}',
  'toast.blocked': 'Waved bye to {company}',

  'reason.user-block': 'your list',
  'reason.default-list': 'default list',
  'reason.agency-marker': 'agency marker',

  'category.staffing-agency': 'Staffing & recruitment agencies',
  'category.staffing-agency.desc':
    'Recruitment, staffing and temporary-work agencies, including firms that state a KRAZ registration.',
  'category.it-contracting': 'IT contracting & body leasing',
  'category.it-contracting.desc':
    'Staff augmentation, body leasing and IT contractor brokerage: you work for their client, not for them.',
  'category.it-services-vendor': 'Large IT services vendors',
  'category.it-services-vendor.desc':
    'Big outsourcing / consulting vendors. Off by default: many hire for their own delivery teams.',

  'options.title': 'B2Bye settings',
  'options.nav.lists': 'My lists',
  'options.nav.defaults': 'Default list',
  'options.nav.settings': 'Settings',
  'options.nav.backup': 'Backup',
  'options.nav.about': 'About',
  'options.blocked.title': 'Hidden companies',
  'options.blocked.desc': 'Offers from these companies are removed on every supported board.',
  'options.blocked.empty': 'Your list is empty. Use the “bye” button on any offer to add one.',
  'options.allowed.title': 'Never hide',
  'options.allowed.desc':
    'These companies stay visible even if the default list or a marker matches.',
  'options.allowed.empty': 'No exceptions yet.',
  'options.defaults.desc':
    'A curated, community-maintained list. Entries describe a business model, never a judgement.',
  'options.defaults.entries': {
    one: '{count} company',
    other: '{count} companies',
  },
  'options.defaults.neverHide': 'Never hide',
  'options.defaults.basis': 'Basis',
  'options.defaults.correction': 'Wrong entry? Request a correction',
  'options.settings.language': 'Language',
  'options.settings.language.auto': 'Browser language',
  'options.settings.byeButton': 'Show the “bye” button on offers',
  'options.settings.agencyMarkers': 'Detect agencies that state a KRAZ number in their name',
  'options.settings.sites': 'Job boards',
  'options.backup.desc':
    'Your lists and settings live only in this browser. Export them to move or keep a copy.',
  'options.backup.export': 'Export JSON',
  'options.backup.import': 'Import JSON',
  'options.backup.imported': 'Backup restored.',
  'options.backup.invalid': 'That file is not a B2Bye backup.',
  'options.about.privacy':
    'No accounts, no tracking, no network requests. B2Bye only reads the job board pages you open.',
  'options.about.license':
    'Source-available under PolyForm Noncommercial 1.0.0: free forever, never for sale.',
  'options.about.source': 'Source code & issues',
  'options.about.version': 'Version {version}',
} as const;

export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };
export type MessageKey = keyof typeof en;
export type Messages = {
  readonly [K in MessageKey]: (typeof en)[K] extends string ? string : PluralForms;
};
