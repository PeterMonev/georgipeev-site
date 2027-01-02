import type { Lang } from "../../../api/types";
import { MOSAIC, type Place } from "../../../site/places";
import type { WordKey } from "../../../site/siteContext";

type Note = Record<Lang, string>;
const note = (bg: string, en: string): Note => ({ bg, en });

/** The parts of the site, as its own menu has them, and after them what is on every page. */
export const PARTS = ["home", "about", "concerts", "songs", "gallery", "news", "contact", "privacy", "site", "search", "other"] as const;
export type Part = (typeof PARTS)[number];

/** What a part is called here, where it can be seen, and where the rest of what is on it is edited. */
export const PART: Record<Part, { name: Note; at?: string; more?: { to: string; text: Note } }> = {
  home: { name: note("Начална", "Home"), at: "/" },
  about: {
    name: note("За мен", "About"),
    at: "/about",
    more: { to: "/admin/about", text: note("Биографията и връзките", "The biography and the links") },
  },
  concerts: {
    name: note("Концерти", "Concerts"),
    at: "/concerts",
    more: { to: "/admin/concerts", text: note("Самите концерти", "The concerts themselves") },
  },
  songs: {
    name: note("Песни", "Songs"),
    at: "/songs",
    more: { to: "/admin/songs", text: note("Самите песни", "The songs themselves") },
  },
  gallery: {
    name: note("Галерия", "Gallery"),
    at: "/gallery",
    more: { to: "/admin/photos", text: note("Самите снимки", "The pictures themselves") },
  },
  news: {
    name: note("Новини", "News"),
    at: "/news",
    more: { to: "/admin/news", text: note("Самите новини", "The stories themselves") },
  },
  contact: {
    name: note("Запитване", "Booking"),
    at: "/contact",
    more: { to: "/admin/enquiries", text: note("Получените запитвания", "The enquiries received") },
  },
  privacy: { name: note("Лични данни", "Privacy"), at: "/privacy" },
  site: {
    name: note("Меню и край", "Menu and foot"),
    at: "/",
    more: { to: "/admin/about", text: note("Връзките към Spotify, YouTube и другите", "The links to Spotify, YouTube and the others") },
  },
  search: { name: note("Google и споделяне", "Google and sharing") },
  other: { name: note("Съобщения", "Messages") },
};

/** The spots for a photograph on each part, the shape they are cut to, and what they are. */
export const PLACES: Partial<Record<Part, { place: Place; shape: string; name: Note }[]>> = {
  home: [
    { place: "home.wide", shape: "16 / 9", name: note("Голямата снимка, на компютър", "The large one, on a computer") },
    { place: "home.tall", shape: "9 / 16", name: note("Голямата снимка, на телефон", "The large one, on a phone") },
    ...MOSAIC.map((place, i) => ({
      place,
      shape: i === 0 ? "4 / 3" : "1",
      name: i === 0 ? note("Галерия: голямата", "Gallery: the large one") : note(`Галерия: малка ${i}`, `Gallery: small ${i}`),
    })),
  ],
  about: [{ place: "about.portrait", shape: "4 / 5", name: note("Портретът, тук и на началната", "The portrait, here and on the home page") }],
  contact: [{ place: "contact.photo", shape: "16 / 9", name: note("Снимката до формата", "The picture beside the form") }],
  search: [
    {
      place: "search.share",
      shape: "1.91 / 1",
      name: note("Снимката, когато някой сподели сайта", "The picture when somebody shares the site"),
    },
  ],
};

/** What each text is, in the words of somebody looking at the site. In the order they are met. */
export const NOTES: Record<WordKey, Note> = {
  "site.name": note("Името ти, навсякъде", "Your name, everywhere"),
  "site.tagline": note("Под името, най-долу", "Under the name, at the foot"),
  "site.about": note("Меню: страницата за теб", "Menu: the page about you"),
  "site.concerts": note("Меню: концертите", "Menu: the concerts"),
  "site.songs": note("Меню: песните", "Menu: the songs"),
  "site.gallery": note("Меню: снимките", "Menu: the pictures"),
  "site.news": note("Меню: новините", "Menu: the news"),
  "site.contact": note("Меню: запитването", "Menu: booking"),
  "site.privacy": note("Връзката към личните данни", "The link to the privacy page"),
  "site.pages": note("Най-долу: над страниците", "At the foot: above the pages"),
  "site.follow": note("Най-долу: над Spotify, YouTube и другите", "At the foot: above Spotify, YouTube and the others"),
  "site.enquire": note("Бутонът към запитването", "The button to the booking form"),
  "site.share": note("Бутонът за споделяне", "The share button"),
  "site.shared": note("Бутонът, след като адресът е копиран", "The share button, once the address is copied"),
  "site.notShared": note("Бутонът, ако не се копира", "The share button, if it could not copy"),

  "home.hint": note("Подсказката под бутоните", "The hint under the buttons"),
  "home.line": note("Изречението, което светва дума по дума", "The sentence that lights up word by word"),
  "home.photo": note("Върху голямата снимка", "On the large picture"),
  "home.toAbout": note("Бутонът върху голямата снимка", "The button on the large picture"),
  "home.story": note("Бутонът към биографията", "The button to the biography"),
  "home.allConcerts": note("Към всички концерти", "To all the concerts"),
  "home.allSongs": note("Към всички песни", "To all the songs"),
  "home.allPhotos": note("Към всички снимки", "To all the pictures"),
  "home.allNews": note("Към всички новини", "To all the news"),
  "home.invite": note("Поканата накрая: заглавие", "The invitation at the end: title"),
  "home.inviteText": note("Поканата накрая: текст", "The invitation at the end: text"),

  "about.listen": note("Бутонът към песните", "The button to the songs"),
  "about.links": note("Над връзките под биографията", "Above the links under the biography"),
  "about.empty": note("Ако няма биография", "When there is no biography"),

  "concerts.intro": note("Под заглавието", "Under the title"),
  "concerts.next": note("Над първия концерт", "Above the first concert"),
  "concerts.later": note("Над останалите", "Above the others"),
  "concerts.ticket": note("Върху билета, горе вдясно", "On the ticket, top right"),
  "concerts.tickets": note("Бутон: билети", "Button: tickets"),
  "concerts.more": note("Бутон: към страницата на концерта", "Button: to the page of the concert"),
  "concerts.calendar": note("Бутон: в календара", "Button: add to calendar"),
  "concerts.map": note("Бутон: към картата", "Button: to the map"),
  "concerts.over": note("Когато концертът е минал", "When the concert is over"),
  "concerts.others": note("Под един концерт, над другите дати", "Under a concert, above the other dates"),
  "concerts.empty": note("Когато няма дати", "When there are no dates"),
  "concerts.emptyText": note("Когато няма дати: вторият ред", "When there are no dates: the second line"),
  "concerts.invite": note("Поканата накрая: заглавие", "The invitation at the end: title"),
  "concerts.inviteText": note("Поканата накрая: текст", "The invitation at the end: text"),
  "concerts.missing": note("При грешен адрес на концерт", "At a wrong address of a concert"),
  "concerts.missingText": note("При грешен адрес: обяснение", "At a wrong address: why"),

  "songs.intro": note("Под заглавието", "Under the title"),
  "songs.play": note("Бутон: пускане", "Button: play"),
  "songs.stop": note("Бутон: спиране", "Button: stop"),
  "songs.spotify": note("Връзката към Spotify", "The link to Spotify"),
  "songs.empty": note("Когато няма песни", "When there are no songs"),

  "gallery.intro": note("Под заглавието", "Under the title"),
  "gallery.empty": note("Когато няма снимки", "When there are no pictures"),

  "news.intro": note("Под заглавието", "Under the title"),
  "news.read": note("Под всяка новина", "Under each story"),
  "news.open": note("Бутонът към връзката в новината", "The button to the link in a story"),
  "news.onward": note("За четци на екрана: към следващата", "For screen readers: to the next one"),
  "news.next": note("Накрая на новината: следващата", "At the end of a story: the next one"),
  "news.latest": note("Накрая на най-старата новина", "At the end of the oldest story"),
  "news.empty": note("Когато няма новини", "When there is no news"),
  "news.missing": note("При грешен адрес на новина", "At a wrong address of a story"),

  "contact.intro": note("Под заглавието", "Under the title"),
  "contact.name": note("Поле: име", "Field: name"),
  "contact.email": note("Поле: имейл", "Field: email"),
  "contact.phone": note("Поле: телефон", "Field: telephone"),
  "contact.date": note("Поле: дата", "Field: date"),
  "contact.occasion": note("Над поводите", "Above the occasions"),
  "contact.occasion1": note("Първи повод", "First occasion"),
  "contact.occasion2": note("Втори повод", "Second occasion"),
  "contact.occasion3": note("Трети повод", "Third occasion"),
  "contact.occasion4": note("Последният: нито един от тях", "The last: none of them"),
  "contact.message": note("Поле: съобщение", "Field: message"),
  "contact.messageHint": note("Сивият текст в празното съобщение", "The grey text in the empty message"),
  "contact.send": note("Бутон: изпращане", "Button: send"),
  "contact.sending": note("Бутонът, докато изпраща", "The button while it is sending"),
  "contact.kept": note("Под бутона: какво става с написаното", "Under the button: what happens to what is written"),
  "contact.keptMore": note("Под бутона: връзката към личните данни", "Under the button: the link to the privacy page"),
  "contact.evening": note("Върху билета, преди да е избран повод", "On the ticket, before an occasion is chosen"),
  "contact.ticket": note("Върху билета, горе вдясно", "On the ticket, top right"),
  "contact.noDate": note("Върху билета, когато няма дата", "On the ticket, when there is no date"),
  "contact.sent": note("Печатът върху откъсната част", "The stamp on the stub"),
  "contact.thanks": note("След изпращане: заглавие", "After sending: title"),
  "contact.arrived": note("След изпращане: преди имейла на човека", "After sending: before the person's email"),
  "contact.again": note("След изпращане: бутон", "After sending: button"),
  "contact.failed": note("Когато не се изпрати", "When it was not sent"),
  "contact.tooMany": note("Когато пращат твърде много подред", "When too many are sent in a row"),

  "privacy.title": note("Заглавието", "The title"),
  "privacy.intro": note("Под заглавието", "Under the title"),
  "privacy.contents": note("За четци на екрана: съдържанието отстрани", "For screen readers: the contents at the side"),
  "privacy.text": note("Целият текст", "The whole text"),

  "search.home": note("Под сайта в Google", "Under the site in Google"),
  "search.concerts": note("Под концертите в Google", "Under the concerts in Google"),
  "search.songs": note("Под песните в Google", "Under the songs in Google"),
  "search.gallery": note("Под галерията в Google", "Under the gallery in Google"),
  "search.news": note("Под новините в Google", "Under the news in Google"),
  "search.contact": note("Под запитването в Google", "Under booking in Google"),
  "search.privacy": note("Под личните данни в Google", "Under the privacy page in Google"),

  "other.loading": note("Докато нещо се зарежда", "While something is loading"),
  "other.again": note("Бутон: опитай пак", "Button: try again"),
  "other.failed": note("Когато нещо не се зареди", "When something did not load"),
  "other.failedText": note("Когато нещо не се зареди: обяснение", "When something did not load: why"),
  "other.missing": note("Няма такава страница: малкият надпис", "No such page: the small line"),
  "other.missingTitle": note("Няма такава страница: заглавие", "No such page: title"),
  "other.missingLine": note("Няма такава страница: текст", "No such page: text"),
  "other.missingWhy": note("Няма такава страница: обяснение", "No such page: why"),
  "other.toStart": note("Няма такава страница: бутон към началото", "No such page: button to the home page"),
  "other.broken": note("Ако страница се счупи: малкият надпис", "If a page breaks: the small line"),
  "other.brokenTitle": note("Ако страница се счупи: заглавие", "If a page breaks: title"),
  "other.brokenText": note("Ако страница се счупи: текст", "If a page breaks: text"),
  "other.reload": note("Ако страница се счупи: бутон", "If a page breaks: button"),
};

export const ALL_KEYS = Object.keys(NOTES) as WordKey[];
export const partOf = (key: WordKey) => key.slice(0, key.indexOf(".")) as Part;
