import type { AdminOverview } from "../../api/types";

export type Step = { isDone: boolean; to: string; text: string; why: string };

/**
 * What the site still lacks, as things to do and not as faults. Each one says
 * what it is good for, and leads to where it is done.
 */
export function steps({ nextConcert, upcomingConcerts, concerts, news, songs, photos, profile }: AdminOverview, en: boolean): Step[] {
  const many = (n: number, one: string, more: string) => (n === 1 ? one : more.replace("#", String(n)));

  return [
    {
      isDone: profile.hasBio,
      to: "/admin/about",
      text: en ? "Write a few lines about yourself" : "Напиши няколко реда за себе си",
      why: en ? "The About page is empty without them." : "Без тях страницата „За мен“ е празна.",
    },
    {
      isDone: photos.published > 0,
      to: "/admin/photos",
      text: en ? "Add the first pictures" : "Качи първите снимки",
      why: en ? "They are what people look for first." : "Тях хората търсят най-напред.",
    },
    {
      isDone: songs.published > 0,
      to: "/admin/songs/new",
      text: en ? "Add a song" : "Добави песен",
      why: en ? "An address from YouTube is enough." : "Стига ти адресът ѝ от YouTube.",
    },
    {
      isDone: upcomingConcerts > 0,
      to: "/admin/concerts/new",
      text: en ? "Announce a concert" : "Обяви концерт",
      why: en ? "The nearest one goes on the front page." : "Най-близкият излиза на първата страница.",
    },
    {
      isDone: profile.links > 0,
      to: "/admin/about",
      text: en ? "Say where you can be heard" : "Кажи къде могат да те чуят",
      why: en ? "Spotify, YouTube, Instagram, Facebook — at the foot of every page." : "Spotify, YouTube, Instagram, Facebook — в края на всяка страница.",
    },
    {
      isDone: nextConcert === null || nextConcert.ticketUrl !== null,
      to: nextConcert === null ? "/admin/concerts" : `/admin/concerts/${nextConcert.id}`,
      text: en ? "Add a ticket link for the next concert" : "Сложи линк за билети на следващия концерт",
      why: en ? "Visitors then get a button that leads straight there." : "Така посетителите имат бутон, който води право там.",
    },
    {
      isDone: photos.unfinished === 0,
      to: "/admin/photos?show=words",
      text: en
        ? many(photos.unfinished, "Describe 1 picture", "Describe # pictures")
        : many(photos.unfinished, "Опиши 1 снимка", "Опиши # снимки"),
      why: en ? "For people who cannot see them, and for Google." : "За хората, които не виждат, и за Google.",
    },
    {
      isDone: profile.hasBio && profile.hasEnglishBio,
      to: "/admin/about",
      text: en ? "Add the biography in English" : "Добави биографията и на английски",
      why: en ? "Until then the English page shows the Bulgarian text." : "Дотогава английската страница показва българския текст.",
    },
    {
      isDone: concerts.unfinished === 0,
      to: "/admin/concerts",
      text: en
        ? many(concerts.unfinished, "Translate 1 concert", "Translate # concerts")
        : many(concerts.unfinished, "Преведи 1 концерт", "Преведи # концерта"),
      why: en ? "Town, venue and note in English." : "Градът, залата и бележката на английски.",
    },
    {
      isDone: news.unfinished + songs.unfinished === 0,
      to: news.unfinished > 0 ? "/admin/news" : "/admin/songs",
      text: en
        ? many(news.unfinished + songs.unfinished, "Translate 1 title", "Translate # stories and songs")
        : many(news.unfinished + songs.unfinished, "Преведи 1 заглавие", "Преведи # новини и песни"),
      why: en ? "The lists mark which ones are waiting." : "В списъците личи кои чакат.",
    },
  ];
}
