import Image from "next/image";
import { pickText, type Lang } from "@/lib/lang";

type Photo = { file: string; width: number; height?: number; ja: string; en: string };

// ja / en は画面に出さず、読み上げ用の代替テキストに使う。
// 写真は public/images/photos に置く（高さは900pxまで。位置情報などは取り除いておく）
const DEFAULT_HEIGHT = 900;

const ALBUMS: { title: string; label: string; photos: Photo[] }[] = [
  {
    title: "Run Photos",
    label: "ランニング",
    photos: [
      { file: "run-5", width: 1168, height: 588, ja: "桜井二見ヶ浦での集合写真", en: "Group photo at Sakurai Futamigaura" },
      { file: "run-2", width: 1600, ja: "UNPLAN での集合写真", en: "Group photo at UNPLAN" },
      { file: "run-6", width: 1168, height: 638, ja: "カフェでの交流", en: "Catching up at a cafe" },
      { file: "run-4", width: 500, ja: "夜の店先でのひととき", en: "Evening outside the shop" },
    ],
  },
  {
    title: "Yoga Photos",
    label: "ヨガ",
    photos: [
      { file: "yoga-1", width: 1600, ja: "木陰でのヨガ", en: "Yoga in the shade" },
      { file: "yoga-5", width: 1168, height: 636, ja: "夕暮れのヨガ", en: "Yoga at dusk" },
      { file: "yoga-3", width: 1600, ja: "夜の公園でのヨガ", en: "Night yoga in the park" },
      { file: "yoga-4", width: 1600, ja: "室内でのヨガ", en: "Indoor yoga" },
    ],
  },
  {
    title: "Boxing Photos",
    label: "ボクシング",
    photos: [
      { file: "boxing-1", width: 1600, ja: "ジムでの集合写真", en: "Group photo at the gym" },
      { file: "boxing-2", width: 1622, ja: "構えとステップの練習", en: "Practicing stance and footwork" },
      { file: "boxing-3", width: 1168, height: 632, ja: "グローブをつけての練習", en: "Training with gloves on" },
      { file: "boxing-4", width: 1124, height: 634, ja: "ファイティングポーズの練習", en: "Practicing the guard" },
    ],
  },
  {
    title: "Training Photos",
    label: "トレーニング",
    photos: [
      { file: "training-1", width: 1600, ja: "ビーチでの集合写真", en: "Group photo on the beach" },
      { file: "training-2", width: 1626, ja: "砂浜でのトレーニング", en: "Training on the sand" },
      { file: "training-3", width: 500, ja: "ペアでのトレーニング", en: "Partner training" },
      { file: "training-4", width: 1088, height: 408, ja: "逆立ちのトレーニング", en: "Partner handstands" },
    ],
  },
  {
    title: "Pilates Photos",
    label: "ピラティス",
    photos: [
      { file: "pilates-2", width: 1626, ja: "スタジオでのピラティス", en: "Pilates in the studio" },
      { file: "pilates-1", width: 500, ja: "体幹を使う動き", en: "Working the core" },
      { file: "pilates-3", width: 1620, ja: "姿勢を整える時間", en: "Finding good posture" },
      { file: "pilates-5", width: 500, height: 462, ja: "マットでのピラティス", en: "Mat Pilates" },
    ],
  },
  {
    title: "Agriculture Photos",
    label: "農業体験",
    photos: [
      { file: "agriculture-1", width: 1350, ja: "柿畑での集合写真", en: "Group photo in the persimmon orchard" },
      { file: "agriculture-5", width: 786, ja: "じゃがいもの収穫", en: "Harvesting potatoes" },
      { file: "agriculture-3", width: 1350, ja: "にんじんの収穫", en: "Harvesting carrots" },
      { file: "agriculture-4", width: 1350, ja: "柿の収穫", en: "Picking persimmons" },
    ],
  },
];

export default function PhotoAlbums({ lang }: { lang: Lang }) {
  const t = pickText(lang);

  return (
    <section className="sec" id="photos">
      {ALBUMS.map((album) => (
        <div key={album.title} className="album">
          <header>
            <h2 lang="en">{album.title}</h2>
            {lang === "ja" && <p>{album.label}</p>}
          </header>
          <ul>
            {album.photos.map((photo) => (
              <li key={photo.file}>
                <div>
                  <Image
                    src={`/images/photos/${photo.file}.jpg`}
                    alt={t(photo.ja, photo.en)}
                    width={photo.width}
                    height={photo.height ?? DEFAULT_HEIGHT}
                    sizes="(max-width: 820px) 90vw, 540px"
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
