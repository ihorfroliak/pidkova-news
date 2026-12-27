const ext = (u, t) => `<a href="${u}" rel="noopener external">${t}</a>`;
const SLUG = { svit: 'swiat', konflikty: 'konflikty', ukraina: 'ukraina', yevropa: 'europa', ekonomika: 'gospodarka', tekhnolohii: 'technologie', nauka: 'nauka', kultura: 'kultura' };
export default {
  code: 'pl', locale: 'pl-PL', tz: 'Europe/Warsaw', dir: 'pl/', font: 'fira-latin-700.woff2',
  description: 'Wiadomości ze świata po polsku: krótko, neutralnie, własnymi słowami i z podaniem źródła.',
  sections: { svit: 'Świat', konflikty: 'Wojny i konflikty', ukraina: 'Ukraina', yevropa: 'Europa', ekonomika: 'Gospodarka', tekhnolohii: 'Technologie', nauka: 'Nauka', kultura: 'Kultura' },
  slug: k => SLUG[k],
  url: { story: 'wiadomosc', all: 'wszystkie', search: 'szukaj', sources: 'zrodla', rules: 'zasady-redakcyjne', legal: 'informacje-prawne', privacy: 'prywatnosc' },
  nbsp: /(?<=^|[\s(„])([wzioauWZIOAU]|na|do|za|po|ze|we|od|Na|Do|Za|Po|Ze|We|Od) (?=\S)/g,
  other: { lang: 'uk', short: 'UA', label: 'UA – українська версія' },
  t: {
    skip: 'Przejdź do wiadomości', home: 'strona główna', search: 'Szukaj', theme: 'Przełącz jasny i ciemny motyw', nav: 'Działy', about: 'O serwisie', all: 'Wszystkie',
    title: 'Pidkova News: wiadomości ze świata po polsku', h1: 'Pidkova News: wiadomości ze świata', updated: d => `Najnowsze wiadomości: ${d}`,
    main: 'Najważniejsze', latest: 'Więcej wiadomości', src: 'Źródło', srcs: 'Źródła', event: 'Wydarzenie', published: 'Opublikowano', more: n => `Więcej: ${n}`, mapNote: 'Każdy gwóźdź na mapie to wiadomość. Kliknij, aby przeczytać.',
    pin: p => `Globus, gwóźdź wskazuje miejsce wydarzenia: ${p}`,
    basis: 'Materiał, na podstawie którego powstał tekst', madeH: 'Jak powstał ten tekst',
    made: rules => `Tekst napisała sztuczna inteligencja (Claude) na podstawie otwartych materiałów. Przed publikacją nie sprawdził go człowiek, a faktów nie potwierdzaliśmy samodzielnie. <a href="${rules}">Zasady redakcyjne</a>`,
    licence: 'Tekst można rozpowszechniać na licencji', report: 'Zgłoś błąd',
    secDesc: n => `${n}: krótkie wiadomości własnymi słowami z podaniem źródła.`, foot: 'Wiadomości ze świata własnymi słowami. Źródło podajemy przy każdej.', contact: 'Napisz do nas',
    rules: 'Zasady redakcyjne', legal: 'Informacje prawne', privacy: 'Prywatność', sources: 'Źródła',
    q: 'Słowo lub nazwisko z wiadomości', qHint: 'Szukamy we wszystkich opublikowanych wiadomościach.', noJs: a => `Wyszukiwarka wymaga JavaScriptu. Wszystkie wiadomości są <a href="${a}">na jednej liście</a>.`,
    lost: 'Nie znaleziono strony', lostH: 'Nie ma takiej strony', lostP: (s, l) => `Adres mógł się zmienić. Spróbuj <a href="${s}">wyszukać</a> albo zobacz <a href="${l}">wszystkie wiadomości</a>.`,
    cols: ['Źródło', 'Licencja lub warunki', 'Wiadomości w serwisie'],
    sourcesBody: `<p class="big">Teksty opieramy wyłącznie na materiałach, które wolno przerabiać, albo na oficjalnych komunikatach z zezwoleniem na użycie.</p>`,
    sourcesAfter: list => `<h2>Dlaczego nie ma kanałów BBC, DW ani France 24</h2><p>Te i kilka innych redakcji nie zgadza się na automatyczne przetwarzanie swoich tekstów przez sztuczną inteligencję. Zastrzegają to w regulaminach lub ustawieniach technicznych stron. Szanujemy to i nie przekazujemy ich tekstów programowi.</p>
<p>O wydarzeniach, które opisują, dowiadujemy się z kroniki Wikipedii. Prowadzą ją wolontariusze i dodają odnośniki do publikacji. Te odnośniki pokazujemy przy każdej wiadomości.</p>
<h2>Na kogo powołują się nasze wiadomości</h2><p>${list}</p>
<h2>Czego unikamy</h2><p>W tekstach nie korzystamy ze stron partyjnych, anonimowych kanałów, komunikatów firm ani publicystyki. Instytucje państwowe i ponadnarodowe cytujemy jako stronę: piszemy, kto to powiedział. Doniesienia potwierdzone wyłącznie przez Fox News, RT, TASS, Xinhua, CGTN, Press TV, tabloidy i podobne media odrzucamy automatycznie.</p>`,
    rulesBody: repo => `<p class="big">Piszemy krótko, neutralnie i tylko to, co jest we wskazanych źródłach.</p>
<h2>Wybór</h2><ul><li>Najpierw wydarzenia ważne dla świata, potem regionalne.</li><li>Każda wiadomość ma odnośnik do publikacji prasowej lub oficjalnego dokumentu.</li><li>Nie ma reklam, tekstów sponsorowanych ani agitacji politycznej.</li></ul>
<h2>Tekst</h2><ul><li>Piszemy własnymi słowami. Nie kopiujemy cudzych tekstów ani zdjęć.</li><li>Nie dodajemy faktów, liczb ani nazwisk, których nie ma w źródle.</li><li>Jeśli dane podaje jedna strona konfliktu, mówimy o tym wprost.</li><li>Podejrzanych nie nazywamy winnymi przed wyrokiem sądu.</li></ul>
<h2>Sztuczna inteligencja</h2><p>Teksty pisze model Claude firmy Anthropic. W nowych tekstach automatycznych program porównuje liczby ze źródłem i odrzuca wiadomość, jeśli liczba stamtąd nie pochodzi. Nie zastępuje to sprawdzenia przez człowieka: możliwe są błędy w nazwiskach, tłumaczeniu lub treści. Oznaczenie AI jest pod każdą wiadomością.</p>
<h2>Sprostowania</h2><p>Widzisz błąd? <a href="${repo}/issues/new" rel="noopener external">Napisz do nas</a> i podaj adres wiadomości. Wszystkie zmiany w tekstach widać w ${ext(repo + '/commits/main/content', 'publicznej historii')}.</p>`,
    legalBody: ({ repo, publisher, sources }) => `<h2>Kto wydaje serwis</h2><p>${publisher || `Pidkova News to niekomercyjny projekt właściciela konta ${ext(repo.replace(/\/[^/]+$/, ''), repo.split('/').at(-2))} w serwisie GitHub.`} Kontakt: <a href="${repo}/issues/new" rel="noopener external">formularz zgłoszeń</a>. Zgłoszenia są publiczne, dlatego nie podawaj w nich danych osobowych.</p>
<h2>Na czym opierają się teksty</h2><ul><li>Fakty i proste informacje prasowe nie są chronione prawem autorskim. W Polsce mówi o tym art. 4 pkt 4 ${ext('https://eli.gov.pl/eli/DU/2025/24/ogl', 'ustawy o prawie autorskim i prawach pokrewnych')}, a w prawie międzynarodowym art. 2 ust. 8 konwencji berneńskiej.</li><li>Chroniony jest sposób wyrażenia, dlatego piszemy własne teksty i nie kopiujemy cudzych.</li><li>Przerabiamy materiały na otwartych licencjach i oficjalne komunikaty, których wolno używać. <a href="${sources}">Lista i licencje</a>.</li><li>Jeśli uprawniony zastrzegł zakaz automatycznej analizy swoich tekstów, nie przekazujemy ich programowi. Takie zastrzeżenie przewiduje art. 26³ tej samej ustawy.</li></ul>
<h2>Jak korzystać z naszych tekstów</h2><p>Teksty wiadomości są dostępne na licencji ${ext('https://creativecommons.org/licenses/by-sa/4.0/deed.pl', 'CC BY-SA 4.0')}: można je kopiować i zmieniać, także komercyjnie, jeśli podasz Pidkova News, dodasz odnośnik, zaznaczysz zmiany i zachowasz tę licencję. Materiały, do których odsyłamy, mają własne warunki. Nazwy tytułów należą do ich właścicieli i służą tylko wskazaniu źródła. Wymienione redakcje i instytucje nie wspierają nas ani nas nie weryfikują.</p>
<h2>Sztuczna inteligencja</h2><p>Teksty tworzy AI i oznaczamy to pod każdą wiadomością. Oznaczania takich tekstów na tematy ważne publicznie wymaga art. 50 ${ext('https://eur-lex.europa.eu/eli/reg/2024/1689/oj', 'rozporządzenia UE w sprawie sztucznej inteligencji')}.</p>
<h2>Skargi, sprostowania i usunięcie treści</h2><p>Jeśli wiadomość narusza twoje prawa, podaje o tobie nieprawdę albo wykorzystuje twój materiał bez zgody, <a href="${repo}/issues/new" rel="noopener external">zgłoś to</a>. Podaj adres strony, wyjaśnij, co jest nie tak, i wskaż źródło, które to potwierdza.</p>
<h2>Odpowiedzialność</h2><p>Wiadomości mają charakter informacyjny. Nie są poradą prawną, medyczną ani finansową. Przed ważną decyzją sprawdź fakt u źródła.</p>`,
    privacyBody: `<p class="big">Nie zbieramy danych o czytelnikach: nie ma rejestracji, reklam, liczników ani plików cookie.</p>
<h2>Co zapisuje przeglądarka</h2><p>Tylko wybór jasnego lub ciemnego motywu, jeśli go zmienisz. Zostaje na twoim urządzeniu, a usuniesz go, czyszcząc dane strony.</p>
<h2>Hosting</h2><p>Serwis działa w GitHub Pages. GitHub otrzymuje adresy IP odwiedzających i przechowuje je ze względów bezpieczeństwa. Szczegóły są w ${ext('https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement', 'oświadczeniu GitHub o prywatności')}.</p>
<h2>Wyszukiwarka</h2><p>Wyszukiwanie działa w przeglądarce, zapytanie nie jest nigdzie wysyłane. Pojawia się w adresie strony, żeby można było je udostępnić.</p>
<h2>Osoby w wiadomościach</h2><p>Wymieniamy ludzi, gdy jest to potrzebne do opisania wydarzeń ważnych publicznie. Aby poprawić lub usunąć informacje o sobie, użyj kontaktu na dole strony.</p>`,
  },
};
