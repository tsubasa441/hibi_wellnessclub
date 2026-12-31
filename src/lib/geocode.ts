export type GeocodeResult =
  | { status: "ok"; address: string; lng: number; lat: number }
  | { status: "not_found" }
  | { status: "unavailable" };

export type VenueColumns = { address: string | null; map_lng: number | null; map_lat: number | null };

type SearchItem = { geometry: { coordinates: [number, number] }; properties: { title: string } };

export const GEOCODE_ERRORS = {
  not_found: "住所から場所を見つけられませんでした。「福岡市中央区大名1-5-5」のように番地まで入力してください",
  unavailable: "住所の場所を調べられませんでした。時間をおいて保存し直すか、住所を空欄にして保存してください",
};

// 国土地理院の住所検索。番地が見つからないと町名だけを返すため、番地まで一致したものだけを使う
export async function geocodeAddress(address: string): Promise<GeocodeResult> {
  try {
    const url = `https://msearch.gsi.go.jp/address-search/AddressSearch?q=${encodeURIComponent(address)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000), cache: "no-store" });
    if (!res.ok) return { status: "unavailable" };
    const [item] = (await res.json()) as SearchItem[];
    if (!item || !/(番|号|番地)$/.test(item.properties.title)) return { status: "not_found" };
    const [lng, lat] = item.geometry.coordinates;
    return { status: "ok", address: item.properties.title, lng, lat };
  } catch {
    return { status: "unavailable" };
  }
}

export async function resolveVenue(
  input: string | undefined,
  current?: VenueColumns | null
): Promise<{ columns: VenueColumns } | { error: string }> {
  const address = input?.trim() || null;
  if (!address) return { columns: { address: null, map_lng: null, map_lat: null } };
  // 住所が同じなら調べ直さない（検索が止まっていても、ほかの項目を編集できるように）
  if (current?.address === address && current.map_lng !== null) {
    return { columns: { address, map_lng: current.map_lng, map_lat: current.map_lat } };
  }
  const result = await geocodeAddress(address);
  if (result.status !== "ok") return { error: GEOCODE_ERRORS[result.status] };
  return { columns: { address, map_lng: result.lng, map_lat: result.lat } };
}
