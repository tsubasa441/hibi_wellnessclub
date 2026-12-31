import type { Lang } from "@/lib/lang";
import { formatLinkDate, type LinkItem } from "@/lib/linkItems";

export type SiteEventType = "running" | "training" | "boxing" | "yoga" | "pilates";

export type SiteEvent = {
  id: string;
  name: string;
  url: string;
  date: string | null;
  type: SiteEventType | null;
  time?: string;
  place?: string;
  // 会場名に日本語が含まれるときだけ、英語表示用の名前を持つ
  placeEn?: string;
  // 会場の [経度, 緯度]。立体地図で使う（住所を国土地理院の住所検索で変換した値）
  at?: [number, number];
  price?: string;
  note?: string;
  capacity?: number;
};

export type SiteLink = Pick<LinkItem, "id" | "title" | "url" | "event_date">;

type EventDetail = Required<Pick<SiteEvent, "name" | "time" | "place" | "price" | "capacity">> & {
  formId: string;
  date: string;
  type: SiteEventType;
  note?: string;
  placeEn?: string;
  at?: [number, number];
};

// 受付中かどうかは link_items が決める。link_items に無い時刻・会場・料金だけを、申込フォームから写して持つ
const EVENT_DETAILS: EventDetail[] = [
  {
    formId: "1FAIpQLSfOeNot1xvNVsKSNFXmRG_eiHHxh1lX3Xe3kUrkGNH0qsJEXg",
    date: "2027-01-07",
    type: "running",
    name: "UNPLAN RUN",
    at: [130.37999, 33.590237],
    time: "19:15〜21:20",
    place: "UNPLAN FUKUOKA",
    price: "1,800円",
    note: "ドリンク1杯込み",
    capacity: 40,
  },
  {
    formId: "1FAIpQLScZLp-tDA6Z-x8Mq9PdC6Bc5DKhuhUklqscTT1zc7G9xiU6LQ",
    date: "2027-01-10",
    type: "pilates",
    name: "Mat pilates",
    at: [130.39801, 33.580143],
    time: "10:00〜11:15",
    place: "edgy pilates studio",
    price: "2,000円",
    capacity: 10,
  },
  {
    formId: "1FAIpQLSet7_Z4F0UxhiOUq_NOQvfnCmzGAHboC8YMBFnjUvIrR5PdPQ",
    date: "2027-01-11",
    type: "running",
    name: "MONDAY FEELS GOOD RUN",
    at: [130.398438, 33.579437],
    time: "19:30〜21:30",
    place: "FEELS GOOD（中央区薬院）",
    placeEn: "FEELS GOOD (Yakuin, Chuo-ku)",
    price: "2,000円",
    note: "ドリンク1杯込み",
    capacity: 40,
  },
  {
    formId: "1FAIpQLSeF3NSuwvFzG8IzVuCMO0MAFJB_og_yQSggNFsP5onlKxX8aw",
    date: "2027-01-13",
    type: "running",
    name: "GOOD UP NIGHT RUN",
    at: [130.406815, 33.578613],
    time: "19:30〜21:30",
    place: "good up coffee",
    price: "2,000円",
    note: "ドリンク1杯込み",
    capacity: 40,
  },
  {
    formId: "1FAIpQLScMOxXJeLIEgYrk9dnyMEeUTcYJhD0M-jLOBN22pmM0hdpx9g",
    date: "2027-01-15",
    type: "yoga",
    name: "candle night yoga & journaling",
    at: [130.391983, 33.585304],
    time: "19:20〜20:50",
    place: "福岡レンタルスタジオ CREA大名 2F",
    placeEn: "Rental studio CREA Daimyo, 2F",
    price: "2,500円",
    capacity: 15,
  },
  {
    formId: "1FAIpQLSdHciIvOk5PspoN08aYo2TxyrFwX9-xemvBS_RBK8U8YVXOag",
    date: "2027-01-17",
    type: "boxing",
    name: "Boxing",
    at: [130.354507, 33.582413],
    time: "9:00〜10:15",
    place: "ZEAL BOXING FITNESS 西新",
    placeEn: "ZEAL BOXING FITNESS Nishijin",
    price: "2,000円",
    note: "事前決済はPayPayのみ",
    capacity: 10,
  },
  {
    formId: "1FAIpQLSeKxrT_Kj5r2eNZt7gqXoNc73XhL0P9GGpbo0xTwNYIxBJgIw",
    date: "2027-01-23",
    type: "yoga",
    name: "MORNING YOGA",
    at: [130.391983, 33.585304],
    time: "9:00〜9:50",
    place: "福岡レンタルスタジオ CREA大名Ⅱ 3F",
    placeEn: "Rental studio CREA Daimyo II, 3F",
    price: "1,800円",
    capacity: 10,
  },
  {
    formId: "1FAIpQLSeEhyXXT_XdRYywTpCQ05I1vCioj_J2uC92oTrZ4N4CFnHlvg",
    date: "2027-01-24",
    type: "running",
    name: "SUGARY RUN",
    at: [130.395737, 33.585732],
    time: "8:30〜11:00",
    place: "SUGARY 今泉店",
    placeEn: "SUGARY Imaizumi",
    price: "2,200円",
    capacity: 30,
  },
];

const TYPE_PATTERNS: [SiteEventType, RegExp][] = [
  ["running", /\brun\b|ラン/i],
  ["training", /training|トレーニング/i],
  ["boxing", /boxing|ボクシング/i],
  ["yoga", /yoga|ヨガ/i],
  ["pilates", /pilates|ピラティス/i],
];

function toEvent({ formId, ...detail }: EventDetail): SiteEvent {
  return { ...detail, id: formId, url: `https://docs.google.com/forms/d/e/${formId}/viewform` };
}

function findDetail(link: SiteLink, details: EventDetail[]): EventDetail | undefined {
  // 開催日が変わっていたら、写しの時刻や会場も古い可能性があるため使わない
  const sameDate = details.filter((d) => d.date === link.event_date);
  return (
    sameDate.find((d) => link.url.includes(d.formId)) ??
    sameDate.find((d) => link.title.toLowerCase().includes(d.name.toLowerCase()))
  );
}

export function mergeEvents(links: SiteLink[], details: EventDetail[] = EVENT_DETAILS): SiteEvent[] {
  return links.map((link) => {
    const detail = findDetail(link, details);
    if (detail) return { ...toEvent(detail), id: link.id, url: link.url };
    const type = TYPE_PATTERNS.find(([, pattern]) => pattern.test(link.title))?.[0] ?? null;
    return { id: link.id, name: link.title, url: link.url, date: link.event_date, type };
  });
}

// 次に開催がある月の全日程。終わった回は link_items から消えるため、写しで補う
export function getMonthEvents(
  upcoming: SiteEvent[],
  today: string,
  details: EventDetail[] = EVENT_DETAILS
): SiteEvent[] {
  const month = upcoming.find((e) => e.date)?.date?.slice(0, 7);
  if (!month) return [];
  const past = details.filter((d) => d.date.startsWith(month) && d.date < today).map(toEvent);
  return [...past, ...upcoming.filter((e) => e.date?.startsWith(month))];
}

export function getMonthDay(date: string): { month: number; day: number; weekday: string } {
  const [, month, day] = date.split("-").map(Number);
  return { month, day, weekday: formatLinkDate(date).slice(-2, -1) };
}

const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS_EN: Record<string, string> = {
  日: "Sunday",
  月: "Monday",
  火: "Tuesday",
  水: "Wednesday",
  木: "Thursday",
  金: "Friday",
  土: "Saturday",
};

export type EventDay = {
  month: string; // 1月 / January
  day: string; // 1.7 / Jan 7
  weekday: string; // 木曜日 / Thursday
  full: string; // 1月7日(木) / Thu, Jan 7
};

export function formatEventDay(date: string, lang: Lang): EventDay {
  const { month, day, weekday } = getMonthDay(date);
  if (lang === "ja") {
    return { month: `${month}月`, day: `${month}.${day}`, weekday: `${weekday}曜日`, full: `${month}月${day}日(${weekday})` };
  }
  const monthEn = MONTHS_EN[month - 1];
  const dayEn = `${monthEn.slice(0, 3)} ${day}`;
  return { month: monthEn, day: dayEn, weekday: WEEKDAYS_EN[weekday], full: `${WEEKDAYS_EN[weekday].slice(0, 3)}, ${dayEn}` };
}

export function getEventText(event: SiteEvent, lang: Lang): { time?: string; place?: string } {
  if (lang === "ja") return { time: event.time, place: event.place };
  return { time: event.time?.replace("〜", "–"), place: event.placeEn ?? event.place };
}
