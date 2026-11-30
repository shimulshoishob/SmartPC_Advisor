"use client";
import { useEffect, useRef, useState } from "react";
import { CATEGORY_LABEL } from "@/lib/format";
import { LICENSE_URL, PHOTOS, type Photo } from "@/lib/componentPhotos";
import { imageSrc } from "@/lib/api";
import { SLIDE_MS, prefersReducedMotion } from "@/lib/slideshow";
import { PreviewDialog } from "@/components/PreviewDialog";

const BRAND_COLOR: Record<string, string> = { AMD: "#c8102e", Intel: "#0071c5", NVIDIA: "#5a9400" };
const BODY = "#2c2c2e", EDGE = "#48484a", METAL = "#c7c7cc", LIGHT = "#e5e5ea", GOLD = "#d4a843";

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

function Fan({ x, y, r, accent }: { x: number; y: number; r: number; accent: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill="#1c1c1e" stroke={EDGE} strokeWidth="2" />
      {range(7).map((i) => <path key={i} d={`M0 0 Q ${r * 0.55} ${-r * 0.5} ${r * 0.82} ${-r * 0.12} Q ${r * 0.5} ${r * 0.08} 0 0Z`} fill={EDGE} transform={`rotate(${(i * 360) / 7})`} />)}
      <circle r={r * 0.26} fill={accent} />
    </g>
  );
}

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

/** Original drawings of each part type, used when a component has no photo. */
function Art({ category, accent }: { category: string; accent: string }) {
  switch (category) {
    case "cpu": return <>
      {range(9).map((i) => <g key={i} fill={GOLD}><rect x={68 + i * 7.6} y="25" width="3" height="8" /><rect x={68 + i * 7.6} y="107" width="3" height="8" /><rect x="55" y={38 + i * 7.6} width="8" height="3" /><rect x="137" y={38 + i * 7.6} width="8" height="3" /></g>)}
      <rect x="62" y="32" width="76" height="76" rx="6" fill="#1f5c3f" />
      <rect x="72" y="42" width="56" height="56" rx="8" fill={METAL} />
      <rect x="78" y="48" width="44" height="44" rx="4" fill={LIGHT} />
      <rect x="86" y="66" width="28" height="7" rx="3.5" fill={accent} />
    </>;
    case "gpu": return <>
      <rect x="22" y="30" width="6" height="86" rx="2" fill={METAL} />
      <rect x="28" y="38" width="150" height="62" rx="8" fill={BODY} />
      <rect x="28" y="38" width="150" height="6" rx="3" fill={accent} />
      <Fan x={68} y={72} r={25} accent={accent} />
      <Fan x={136} y={72} r={25} accent={accent} />
      <rect x="48" y="100" width="62" height="9" fill={GOLD} />
      {range(9).map((i) => <rect key={i} x={52 + i * 6.5} y="100" width="1.5" height="9" fill="#8a6d1f" />)}
    </>;
    case "motherboard": return <>
      <rect x="50" y="12" width="100" height="116" rx="5" fill="#1e3a34" />
      <rect x="55" y="18" width="14" height="52" rx="2" fill={METAL} />
      <rect x="77" y="24" width="38" height="38" rx="3" fill={LIGHT} /><rect x="86" y="33" width="20" height="20" rx="2" fill={EDGE} />
      {range(4).map((i) => <rect key={i} x={121 + i * 6.5} y="19" width="4" height="60" rx="1" fill={i % 2 ? accent : BODY} />)}
      {range(3).map((i) => <rect key={i} x="58" y={84 + i * 13} width="64" height="6" rx="1" fill={BODY} />)}
      <rect x="126" y="90" width="18" height="18" rx="2" fill={METAL} />
      {range(3).map((i) => <rect key={i} x="128" y={113 + i * 4} width="16" height="2" fill={GOLD} />)}
    </>;
    case "ram": return <>
      {[36, 76].map((y) => <g key={y}>
        <path d={`M28 ${y}h144v26h-144z`} fill={BODY} />
        <path d={`M28 ${y}l8-8h128l8 8z`} fill={EDGE} />
        <rect x="42" y={y + 10} width="116" height="6" rx="3" fill={accent} />
        <rect x="32" y={y + 26} width="136" height="7" fill={GOLD} />
        <rect x="94" y={y + 26} width="4" height="7" fill="#f5f5f7" />
      </g>)}
    </>;
    case "storage": return <>
      <rect x="24" y="52" width="146" height="38" rx="3" fill="#14532d" />
      <rect x="170" y="56" width="8" height="30" fill={GOLD} /><rect x="170" y="68" width="8" height="4" fill="#f5f5f7" />
      <circle cx="28" cy="71" r="5" fill="#f5f5f7" />
      <rect x="40" y="58" width="42" height="26" rx="2" fill={BODY} /><rect x="88" y="58" width="42" height="26" rx="2" fill={BODY} />
      <rect x="138" y="62" width="22" height="18" rx="2" fill={BODY} />
      <rect x="46" y="68" width="30" height="5" rx="2.5" fill={accent} />
    </>;
    case "psu": return <>
      <rect x="38" y="28" width="124" height="86" rx="7" fill={BODY} />
      <circle cx="88" cy="71" r="35" fill="#1c1c1e" />
      {range(4).map((i) => <circle key={i} cx="88" cy="71" r={9 + i * 8} fill="none" stroke={EDGE} strokeWidth="2.5" />)}
      <path d="M53 71h70M88 36v70" stroke={EDGE} strokeWidth="2.5" />
      <circle cx="88" cy="71" r="6" fill={accent} />
      <rect x="134" y="44" width="18" height="24" rx="3" fill={METAL} />
      <rect x="134" y="80" width="18" height="14" rx="3" fill={accent} />
    </>;
    case "case": return <>
      <rect x="58" y="10" width="84" height="116" rx="7" fill={BODY} />
      <rect x="65" y="18" width="52" height="100" rx="3" fill="#1c1c1e" />
      <Fan x={91} y={39} r={16} accent={accent} />
      <rect x="71" y="62" width="40" height="30" rx="2" fill="#1e3a34" />
      <rect x="71" y="97" width="40" height="15" rx="2" fill={EDGE} />
      {range(14).map((i) => <rect key={i} x="123" y={20 + i * 7} width="13" height="2.5" rx="1" fill={EDGE} />)}
      <rect x="66" y="126" width="14" height="5" fill={EDGE} /><rect x="120" y="126" width="14" height="5" fill={EDGE} />
    </>;
    default: return <>
      {range(12).map((i) => <rect key={i} x="54" y={20 + i * 7.5} width="92" height="4" rx="1" fill={METAL} />)}
      {[70, 84, 116, 130].map((x) => <rect key={x} x={x - 2.5} y="13" width="5" height="104" rx="2.5" fill="#b87333" />)}
      <rect x="76" y="116" width="48" height="14" rx="2" fill={EDGE} />
      <Fan x={100} y={64} r={35} accent={accent} />
    </>;
  }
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
};

/** A component's photo. Several photos change automatically; clicking opens a large preview.
 *  Contains buttons, so do not place it inside a link. */
export function ComponentImage({ category, brand, name, images, url, className = "h-40", creditLinks = false, gallery = false }: Props) {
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
  const src = raw ? imageSrc(raw) : null;
  const photo = src && failed !== src ? src : null;
  const slides = uploaded ? uploaded.map((i) => imageSrc(i.url)) : photo ? [photo] : [];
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
    <figure ref={ref} className="mb-4">
      <div className={`group relative overflow-hidden rounded-xl bg-surface ${className}`} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
        {photo
          ? <button type="button" className="block h-full w-full cursor-zoom-in" aria-label={`Preview photos of ${name}`} onClick={() => setPreview(true)}>
              <img key={photo} src={photo} alt={name} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(photo)} className="fade-in h-full w-full object-contain p-3" />
              <span aria-hidden className="meta absolute right-2 top-2 rounded-full bg-white/90 px-2.5 py-0.5 opacity-0 shadow-sm group-focus-within:opacity-100 group-hover:opacity-100">Preview</span>
            </button>
          : <>
            <svg viewBox="0 0 200 140" role="img" aria-label={`${type} illustration, not a product photo`} className="h-full w-full p-2">
              <Art category={category} accent={BRAND_COLOR[brand] ?? "#0071e3"} />
            </svg>
            <span className="meta absolute bottom-1.5 right-2.5" aria-hidden>Illustration</span>
          </>}
        {count > 1 && <span className="meta pointer-events-none absolute bottom-1.5 right-2.5 rounded-full bg-white/90 px-2 tabular-nums">{index + 1} / {count}</span>}
      </div>
      {gallery && count > 1 && uploaded && (
        <>
          <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
            {uploaded.map((img, i) => (
              <button key={img.id} type="button" aria-label={`Show photo ${i + 1} of ${count}`} aria-pressed={index === i} onClick={() => setPicked(i)}
                className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 bg-surface ${index === i ? "border-accent" : "border-transparent"}`}>
                <img src={imageSrc(img.url)} alt="" className="h-full w-full object-contain" />
              </button>
            ))}
          </div>
          <button type="button" className="meta mt-1 underline" onClick={() => setPaused(!paused)}>{paused ? "Play slideshow" : "Pause slideshow"}</button>
        </>
      )}
      {photo && bundled && <Credit photo={bundled} links={creditLinks} />}
      {preview && slides.length > 0 && (
        <PreviewDialog name={name} slides={slides} start={uploaded ? index : 0} onClose={() => setPreview(false)}>
          {bundled && <Credit photo={bundled} links />}
        </PreviewDialog>
      )}
    </figure>
  );
}
