import { imageSrc } from "@/lib/api";
import { PHOTOS } from "@/lib/componentPhotos";
import { PartArt } from "@/components/PartArt";

/** Small decorative picture of a part: its main photo, or a drawing if it has none. */
export function PartThumb({ category, brand, part }: { category: string; brand: string; part?: any }) {
  const url: string | undefined = part?.images?.[0]?.url || part?.image_url || (part ? PHOTOS[part.name]?.src : undefined);
  return (
    <div className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-line/60 ${url ? "bg-white" : "bg-surface"}`}>
      {url ? <img src={imageSrc(url, 160, true)} alt="" loading="lazy" decoding="async" className="h-full w-full object-contain p-1" /> : <PartArt category={category} brand={brand} />}
    </div>
  );
}
