import type { Messages } from './en';

export const pl: Messages = {
  'app.tagline': 'Pomachaj pośrednikom na portalach z ofertami IT',
  'common.on': 'Wł.',
  'common.off': 'Wył.',
  'common.add': 'Dodaj',
  'common.remove': 'Usuń',
  'common.undo': 'Cofnij',
  'common.settings': 'Ustawienia',
  'common.search': 'Szukaj',

  'popup.thisPage': 'Ta strona',
  'popup.unsupported': 'B2Bye działa tylko na obsługiwanych portalach z ofertami.',
  'popup.siteOff': 'Wyłączone na tej stronie',
  'popup.hiddenOffers': 'Ukryte oferty',
  'popup.companies': 'Odprawiono z kwitkiem',
  'popup.lifetime': 'Pożegnane, łącznie',
  'popup.nothingHidden': 'Nic tu nie ukryto. Czysto!',
  'popup.addPlaceholder': 'Nazwa firmy…',
  'popup.addLabel': 'Pożegnaj firmę',
  'popup.showCompany': 'Pokaż znowu',
  'popup.toggleLabel': 'B2Bye włączone',
  'popup.siteToggleLabel': 'Włączone na tej stronie',
  'popup.reloadHint': 'Otwórz kartę z portalem, żeby zobaczyć, co zostało ukryte.',

  'button.bye': 'bye',
  'button.byeTitle': 'Ukryj wszystkie oferty firmy {company}',
  'toast.blocked': 'Pożegnano: {company}',

  'reason.user-block': 'twoja lista',
  'reason.default-list': 'lista domyślna',
  'reason.agency-marker': 'znacznik agencji',

  'category.staffing-agency': 'Agencje rekrutacyjne i pracy',
  'category.staffing-agency.desc':
    'Agencje rekrutacyjne, pośrednictwa i pracy tymczasowej, w tym firmy podające numer KRAZ.',
  'category.it-contracting': 'Kontraktorzy IT i body leasing',
  'category.it-contracting.desc':
    'Staff augmentation, body leasing i pośrednictwo kontraktorów IT: pracujesz dla ich klienta, nie dla nich.',
  'category.it-services-vendor': 'Duzi dostawcy usług IT',
  'category.it-services-vendor.desc':
    'Duże firmy outsourcingowe i konsultingowe. Domyślnie wyłączone: wiele z nich rekrutuje do własnych zespołów.',

  'options.title': 'Ustawienia B2Bye',
  'options.nav.lists': 'Moje listy',
  'options.nav.defaults': 'Lista domyślna',
  'options.nav.settings': 'Ustawienia',
  'options.nav.backup': 'Kopia zapasowa',
  'options.nav.about': 'O wtyczce',
  'options.blocked.title': 'Ukryte firmy',
  'options.blocked.desc': 'Oferty tych firm znikają na każdym obsługiwanym portalu.',
  'options.blocked.empty':
    'Twoja lista jest pusta. Użyj przycisku „bye” przy dowolnej ofercie, żeby coś dodać.',
  'options.allowed.title': 'Nigdy nie ukrywaj',
  'options.allowed.desc':
    'Te firmy zostają widoczne, nawet jeśli pasuje lista domyślna albo znacznik.',
  'options.allowed.empty': 'Brak wyjątków.',
  'options.defaults.desc':
    'Wyselekcjonowana lista rozwijana przez społeczność. Wpisy opisują model biznesowy, nie oceniają firm.',
  'options.defaults.entries': {
    one: '{count} firma',
    few: '{count} firmy',
    many: '{count} firm',
    other: '{count} firmy',
  },
  'options.defaults.neverHide': 'Nie ukrywaj',
  'options.defaults.basis': 'Podstawa',
  'options.defaults.correction': 'Błędny wpis? Zgłoś poprawkę',
  'options.settings.language': 'Język',
  'options.settings.language.auto': 'Język przeglądarki',
  'options.settings.byeButton': 'Pokazuj przycisk „bye” przy ofertach',
  'options.settings.agencyMarkers': 'Wykrywaj agencje podające numer KRAZ w nazwie',
  'options.settings.sites': 'Portale',
  'options.backup.desc':
    'Twoje listy i ustawienia są tylko w tej przeglądarce. Wyeksportuj je, żeby je przenieść albo zachować kopię.',
  'options.backup.export': 'Eksportuj JSON',
  'options.backup.import': 'Importuj JSON',
  'options.backup.imported': 'Przywrócono kopię.',
  'options.backup.invalid': 'To nie jest plik kopii B2Bye.',
  'options.about.privacy':
    'Bez kont, bez śledzenia, bez żądań sieciowych. B2Bye czyta tylko strony portali, które otwierasz.',
  'options.about.license':
    'Kod dostępny na licencji PolyForm Noncommercial 1.0.0: za darmo na zawsze, nigdy na sprzedaż.',
  'options.about.source': 'Kod źródłowy i zgłoszenia',
  'options.about.version': 'Wersja {version}',
};
