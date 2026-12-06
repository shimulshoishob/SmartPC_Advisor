"use client";
import { useEffect, useRef, useState } from "react";
import { CATEGORY_LABEL } from "@/lib/format";
import { LICENSE_URL, PHOTOS, type Photo } from "@/lib/componentPhotos";
import { imageSrc } from "@/lib/api";
import { SLIDE_MS, prefersReducedMotion } from "@/lib/slideshow";
import { PreviewDialog } from "@/components/PreviewDialog";
import { PartArt } from "@/components/PartArt";

function Credit({ photo, links }: { photo: Photo; links: boolean }) {
  const { author, license, source, note } = photo;
  const credited = Boolean(author || license || source);
  if (!credited && !note) return null;
  const link = (href: string | undefined, text: string) => links && href
    ? <a className="underline" href={href} target="_blank" rel="noopener noreferrer">{text}</a>
    : text;
  return (
    <figcaption className="meta mt-1.5">
      {note && <span className="block font-medium text-warn">{note}</span>}
      {credited && <>
        {link(source, "Photo")}
        {author && `: ${author}`}
        {license && <> · {link(LICENSE_URL[license], license)}</>}
        {links && source?.startsWith("https://commons.wikimedia.org/") && " · resized, via Wikimedia Commons"}
      </>}
    </figcaption>
  );
}

type Props = {
  category: string; brand: string; name: string;
  /** Photos uploaded by an admin, main one first. They take priority over everything else. */
  images?: { id: number; url: string }[];
  url?: string | null;
  className?: string;
  creditLinks?: boolean;
  /** Show thumbnails and a pause button under the photo. */
  gallery?: boolean;
  /** Product-tile look: a borderless white stage, as on a store page. */
  tile?: boolean;
};

/** A component's photo. Several photos change automatically; clicking opens a large preview.
 *  Contains buttons, so do not place it inside a link. */
export function ComponentImage({ category, brand, name, images, url, className = "h-40", creditLinks = false, gallery = false, tile = false }: Props) {
  const [failed, setFailed] = useState<string | null>(null);
  const [picked, setPicked] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const [visible, setVisible] = useState(false);
  const [preview, setPreview] = useState(false);
  const ref = useRef<HTMLElement>(null);

  const uploaded = images?.length ? images : null;
  const count = uploaded?.length ?? 0;
  const index = picked < count ? picked : 0;
  const bundled = uploaded || url ? undefined : PHOTOS[name];
  const raw = uploaded?.[index].url || url || bundled?.src;
  // cards use uniform square copies; the detail page shows the photo as it is, larger
  const sized = (u: string) => imageSrc(u, gallery ? 1280 : 640, !gallery);
  const src = raw ? sized(raw) : null;
  const photo = src && failed !== src ? src : null;
  const slides = uploaded ? uploaded.map((i) => sized(i.url)) : photo ? [photo] : [];
  const type = CATEGORY_LABEL[category] ?? category;

  useEffect(() => { if (prefersReducedMotion()) setPaused(true); }, []);
  // only run the slideshow while the photo is on screen
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  const playing = count > 1 && visible && !paused && !hover && !preview;
  // load the next photo ahead of time so the change does not flash an empty frame
  const next = playing ? slides[(index + 1) % count] : null;
  useEffect(() => {
    if (!next) return;
    const img = new Image();
    img.referrerPolicy = "no-referrer";
    img.src = next;
  }, [next]);
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => setPicked((index + 1) % count), SLIDE_MS);
    return () => clearTimeout(t);
  }, [playing, index, count]);

  return (
    <figure ref={ref} className={tile ? "" : "mb-4"}>
      <div className={`group relative overflow-hidden ${tile ? "rounded-2xl bg-white" : `rounded-xl ${photo ? "border border-line/60 bg-white" : "bg-surface"}`} ${className}`} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
        {photo
          ? <button type="button" className="block h-full w-full cursor-zoom-in" aria-label={`Preview photos of ${name}`} onClick={() => setPreview(true)}>
              <img key={photo} src={photo} alt={name} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(photo)} className={`fade-in h-full w-full object-contain ${tile ? "p-4 mix-blend-multiply transition duration-300 group-hover:scale-105" : "p-1.5"}`} />
              <span aria-hidden className="meta absolute right-2 top-2 rounded-full bg-card/90 px-2.5 py-0.5 opacity-0 shadow-sm group-focus-within:opacity-100 group-hover:opacity-100">Preview</span>
            </button>
          : <>
            <PartArt category={category} brand={brand} label={`${type} illustration, not a product photo`} className={tile ? "h-full w-full p-6" : "h-full w-full p-2"} />
            <span className="meta absolute bottom-1.5 right-2.5" aria-hidden>Illustration</span>
          </>}
        {count > 1 && <span className="meta pointer-events-none absolute bottom-1.5 right-2.5 rounded-full bg-card/90 px-2 tabular-nums shadow-soft">{index + 1} / {count}</span>}
      </div>
      {gallery && count > 1 && uploaded && (
        <>
          <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
            {uploaded.map((img, i) => (
              <button key={img.id} type="button" aria-label={`Show photo ${i + 1} of ${count}`} aria-pressed={index === i} onClick={() => setPicked(i)}
                className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 bg-surface ${index === i ? "border-accent" : "border-transparent"}`}>
                <img src={imageSrc(img.url, 160, true)} alt="" loading="lazy" decoding="async" className="h-full w-full object-contain" />
              </button>
            ))}
          </div>
          <button type="button" className="meta mt-1 underline" onClick={() => setPaused(!paused)}>{paused ? "Play slideshow" : "Pause slideshow"}</button>
        </>
      )}
      {photo && bundled && <Credit photo={bundled} links={creditLinks} />}
      {preview && slides.length > 0 && (
        <PreviewDialog name={name} slides={uploaded ? uploaded.map((i) => imageSrc(i.url, 1280)) : slides} thumbs={uploaded?.map((i) => imageSrc(i.url, 160, true))} start={uploaded ? index : 0} onClose={() => setPreview(false)}>
          {bundled && <Credit photo={bundled} links />}
        </PreviewDialog>
      )}
    </figure>
  );
}
