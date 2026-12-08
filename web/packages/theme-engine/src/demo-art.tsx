import type { ReactNode } from 'react';

/**
 * The small illustration system the shipped themes use where a photograph would go.
 *
 * <p>Templates are installed into shops that have not photographed anything yet, so an
 * `asset:` reference resolves to nothing and the most prominent slot on the page becomes a
 * typographic fallback. A `demo:` reference instead draws a product scene from the template's
 * own palette: the shop gets an editorial-looking hero on day one, and uploading a real image
 * replaces it through the normal media picker.
 *
 * <p>The art is deliberately vector and local. It has no network dependency, no stock-photo
 * licence, and it recolours itself from the theme tokens, so a florist's cream-and-rose theme does
 * not get the electronics template's blue illustration.
 */
export function isDemoImage(src: string | null | undefined): src is string {
  return typeof src === 'string' && src.startsWith('demo:');
}

const CARD = 'hsl(var(--card))';

const surface = {
  fill: CARD,
  stroke: 'currentColor',
  strokeOpacity: 0.42,
  strokeWidth: 3,
  strokeLinejoin: 'round',
} as const;

const line = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 3,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

const softLine = { ...line, strokeOpacity: 0.4 } as const;

function Shadow({ cx = 400, cy = 505, rx = 190 }: { cx?: number; cy?: number; rx?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={16} fill="currentColor" opacity={0.08} />;
}

function Base() {
  return (
    <>
      <rect width="800" height="600" fill="currentColor" opacity={0.055} />
      <circle cx="628" cy="214" r="206" fill="currentColor" opacity={0.075} />
      <circle cx="150" cy="470" r="138" fill="currentColor" opacity={0.045} />
      <path d="M0 488C150 458 276 520 438 490s246-18 362 18v92H0Z" fill="currentColor" opacity={0.07} />
      <g stroke="currentColor" strokeOpacity={0.1} strokeWidth={1}>
        {[100, 200, 300, 400, 500, 600, 700].map((x) => (
          <line key={x} x1={x} y1="0" x2={x} y2="600" />
        ))}
      </g>
      <g className="sf-float">
        <circle cx="696" cy="118" r="8" fill="currentColor" opacity={0.3} />
      </g>
      <g className="sf-float-slow">
        <circle cx="118" cy="178" r="5" fill="currentColor" opacity={0.28} />
      </g>
    </>
  );
}

/** A grocery basket, a loaf and a bottle: the three things a corner shop actually sells. */
function Grocery() {
  return (
    <>
      <Shadow cx={390} rx={210} />
      <rect x="168" y="304" width="92" height="126" rx="18" {...surface} />
      <path d="M184 304v-22h18v22M226 304v-22h18v22" {...softLine} />
      <path d="M214 330v72M192 354h46" {...softLine} />
      <path d="M276 454h188l-24-124H300Z" {...surface} />
      <path d="M314 330c0-72 116-72 116 0" {...line} strokeOpacity={0.55} />
      <path d="M306 372h136M316 410h116M326 442h96" {...softLine} />
      <path d="M470 454v-64c0-14 12-24 26-24h30c14 0 26 10 26 24v64Z" {...surface} />
      <path d="M482 366v-20h54v20" {...softLine} />
      <rect x="494" y="330" width="30" height="18" rx="5" {...surface} />
      <path d="M510 410c18-16 38-2 38 16 0 20-24 30-38 40-14-10-38-20-38-40 0-18 20-32 38-16Z" fill="currentColor" opacity={0.72} />
      <path d="M510 410c6-12 20-16 26-10" {...line} strokeOpacity={0.85} />
      <path d="M588 454c-6-30 16-54 44-54 18 0 32 8 40 22-28-2-50 10-62 32Z" fill="currentColor" opacity={0.4} />
      <path d="M604 446c10-14 26-22 44-20" {...line} strokeOpacity={0.55} />
      <circle cx="374" cy="398" r="20" fill="currentColor" opacity={0.55} />
      <circle cx="402" cy="430" r="14" fill="currentColor" opacity={0.35} />
    </>
  );
}

function Fashion() {
  return (
    <>
      <Shadow cx={410} rx={220} />
      <path d="M170 174h438M192 174v322M586 174v322" {...line} strokeOpacity={0.5} />
      <path d="M300 192v28M404 192v28M508 192v28" {...softLine} />
      <path d="M300 220l-30 30h60Z" {...surface} />
      <path d="M404 220l-26 26h52Z" {...surface} />
      <path d="M508 220l-26 26h52Z" {...surface} />
      <path d="M300 248c-30 20-36 70-50 112-8 24 8 46 38 46h32c28 0 42-20 34-46-14-44-24-92-54-112Z" {...surface} />
      <path d="M282 270c12 10 24 10 36 0" {...softLine} />
      <path d="M404 246c-26 10-36 46-36 78s4 58 30 58h12c26 0 32-26 32-58s-12-68-38-78Z" {...surface} />
      <path d="M382 260l-28 30M426 260l26 30" {...softLine} />
      <path d="M508 246c-20 14-24 40-24 64s0 40 22 40 26-16 26-40-4-50-24-64Z" {...surface} />
      <path d="M470 454c8-30 34-48 66-48 18 0 32 4 42 12l-18 36Z" {...surface} />
      <path d="M490 448c14-16 36-28 58-28" {...softLine} />
      <path d="M218 474h112" {...softLine} />
      <circle cx="572" cy="330" r="4" fill="currentColor" opacity={0.5} />
    </>
  );
}

function Electronics() {
  return (
    <>
      <Shadow cx={400} rx={220} />
      <path d="M226 424h328l34 42H192Z" {...surface} />
      <path d="M250 250h278v174H250Z" {...surface} />
      <rect x="268" y="268" width="242" height="138" rx="10" fill="currentColor" opacity={0.18} />
      <path d="M286 386l58-62 46 42 42-50 46 70" {...line} strokeOpacity={0.55} />
      <circle cx="360" cy="314" r="12" fill="currentColor" opacity={0.45} />
      <rect x="568" y="300" width="82" height="160" rx="16" {...surface} />
      <rect x="580" y="318" width="58" height="112" rx="6" fill="currentColor" opacity={0.16} />
      <circle cx="609" cy="446" r="5" fill="currentColor" opacity={0.45} />
      <path d="M178 360c0-64 88-64 88 0" {...line} strokeOpacity={0.55} />
      <rect x="152" y="350" width="30" height="54" rx="13" {...surface} />
      <rect x="262" y="350" width="30" height="54" rx="13" {...surface} />
      <path d="M180 404c-22 20-18 52 10 58" {...softLine} />
      <path d="M520 180l8 18 18 8-18 8-8 18-8-18-18-8 18-8Z" fill="currentColor" opacity={0.32} />
    </>
  );
}

function Cafe() {
  return (
    <>
      <Shadow cx={390} rx={200} />
      <ellipse cx="372" cy="470" rx="118" ry="18" {...surface} />
      <path d="M308 332h124v82c0 34-28 58-62 58s-62-24-62-58Z" {...surface} />
      <path d="M432 350h20c24 0 24 40 0 40h-20" {...line} strokeOpacity={0.55} />
      <path d="M326 332c10 12 10 24 0 36M360 332c10 12 10 24 0 36M394 332c10 12 10 24 0 36" {...softLine} />
      <path d="M338 414h64" {...softLine} />
      <path d="M552 450c-26-34 0-76 40-76 26 0 44 16 48 38-24-12-56-4-72 24Z" {...surface} />
      <path d="M570 430c18-18 42-24 62-18" {...softLine} />
      <path d="M168 340h66l24 110h-114Z" {...surface} />
      <path d="M186 340l16-58 34 12-10 46" {...surface} />
      <path d="M202 282c16-8 28-4 40 8" {...softLine} />
      <circle cx="486" cy="452" r="7" fill="currentColor" opacity={0.45} />
      <circle cx="508" cy="438" r="5" fill="currentColor" opacity={0.32} />
      <path d="M250 470h74" {...softLine} />
    </>
  );
}

function Beauty() {
  return (
    <>
      <Shadow cx={390} rx={200} />
      <path d="M300 300h116v160c0 10-8 18-18 18h-80c-10 0-18-8-18-18Z" {...surface} />
      <path d="M326 300v-28h64v28" {...surface} />
      <rect x="338" y="250" width="40" height="24" rx="8" {...surface} />
      <rect x="320" y="358" width="76" height="54" rx="8" fill="currentColor" opacity={0.16} />
      <path d="M336 380h44M336 396h28" {...softLine} />
      <path d="M502 454v-96h44v96Z" {...surface} />
      <path d="M510 358v-34h28v34" {...surface} />
      <path d="M510 324l14-30 14 30Z" fill="currentColor" opacity={0.72} />
      <ellipse cx="206" cy="430" rx="52" ry="18" {...surface} />
      <path d="M166 430v-52c0-10 8-18 18-18h44c10 0 18 8 18 18v52" {...surface} />
      <ellipse cx="206" cy="378" rx="40" ry="12" {...surface} />
      <path d="M266 470c8-22 30-34 52-28" {...softLine} />
      <path d="M604 230l7 16 16 7-16 7-7 16-7-16-16-7 16-7Z" fill="currentColor" opacity={0.3} />
    </>
  );
}

function Home() {
  return (
    <>
      <Shadow cx={380} rx={230} />
      <ellipse cx="330" cy="486" rx="180" ry="22" fill="currentColor" opacity={0.06} />
      <path d="M222 454v-82c0-18 14-32 32-32h72c18 0 32 14 32 32v82Z" {...surface} />
      <path d="M238 454v-96c0-20 16-36 36-36h32c20 0 36 16 36 36v96" {...surface} />
      <path d="M210 424h160v42H210Z" {...surface} />
      <path d="M210 424c0-12 10-22 22-22h136c12 0 22 10 22 22" {...softLine} />
      <path d="M244 454v22M338 454v22" {...line} strokeOpacity={0.5} />
      <path d="M548 456h92" {...line} strokeOpacity={0.5} />
      <path d="M594 456V268" {...line} strokeOpacity={0.5} />
      <path d="M548 268h92l-18-56h-56Z" {...surface} />
      <path d="M590 456c-16 0-28 10-28 22h56c0-12-12-22-28-22Z" {...surface} />
      <path d="M500 454h-42v-58c0-8 6-14 14-14h14c8 0 14 6 14 14Z" {...surface} />
      <path d="M479 382c-12-24 4-46 26-48 6 22-4 40-26 48Z" fill="currentColor" opacity={0.5} />
      <path d="M479 382c-2-26-20-38-36-34-2 20 12 34 36 34Z" fill="currentColor" opacity={0.3} />
    </>
  );
}

function Jewellery() {
  return (
    <>
      <Shadow cx={390} rx={200} />
      <path d="M268 470V340c0-44 36-80 80-80s80 36 80 80v130" {...surface} />
      <path d="M348 278c-34 20-58 56-58 98" {...softLine} />
      <path d="M348 278c0 30 20 54 50 54 34 0 62-26 62-58" {...line} strokeOpacity={0.55} />
      <path d="M460 274l-12 22 12 16 12-16Z" fill="currentColor" opacity={0.65} />
      <circle cx="528" cy="420" r="52" {...surface} />
      <circle cx="528" cy="420" r="34" {...softLine} />
      <path d="M528 366l16 22h-32Z" fill="currentColor" opacity={0.6} />
      <rect x="170" y="414" width="104" height="58" rx="12" {...surface} />
      <path d="M170 432h104" {...softLine} />
      <path d="M222 414v-16" {...softLine} />
      <path d="M210 214l6 14 14 6-14 6-6 14-6-14-14-6 14-6Z" fill="currentColor" opacity={0.3} />
      <path d="M596 314l5 12 12 5-12 5-5 12-5-12-12-5 12-5Z" fill="currentColor" opacity={0.22} />
    </>
  );
}

function Books() {
  return (
    <>
      <Shadow cx={390} rx={210} />
      <rect x="180" y="430" width="150" height="36" rx="8" {...surface} />
      <rect x="196" y="396" width="136" height="36" rx="8" {...surface} />
      <rect x="188" y="362" width="146" height="36" rx="8" {...surface} />
      <path d="M206 448h92M218 414h88M212 380h92" {...softLine} />
      <path d="M380 454c-2-44 34-80 80-78 44 2 76 38 76 78Z" {...surface} />
      <path d="M460 376v78M390 436c20-28 46-42 70-42 24 0 50 14 70 42" {...softLine} />
      <path d="M348 252l-16 34h32Z" fill="currentColor" opacity={0.5} />
      <path d="M340 286v54" {...softLine} />
      <path d="M590 470h96" {...softLine} />
      <rect x="610" y="398" width="52" height="72" rx="8" {...surface} />
      <path d="M622 418h28M622 434h28M622 450h18" {...softLine} />
    </>
  );
}

function Sports() {
  return (
    <>
      <Shadow cx={390} rx={220} />
      <path d="M204 424h30v52h-30Z" {...surface} />
      <path d="M268 424h30v52h-30Z" {...surface} />
      <path d="M234 448h34" {...line} strokeOpacity={0.55} />
      <path d="M228 440h-18M228 456h-18M274 440h18M274 456h18" {...softLine} />
      <path d="M338 466c0-28 22-50 50-50h96c20 0 36 12 44 30l18 38H356c-10 0-18-8-18-18Z" {...surface} />
      <path d="M380 456c24-14 50-18 76-12M420 424l-10 32M460 418l-6 38" {...softLine} />
      <path d="M560 424l38-12M560 438l42 2" {...softLine} />
      <circle cx="596" cy="356" r="54" {...surface} />
      <path d="M596 302v108M542 356h108" {...softLine} />
      <path d="M562 318c18 18 50 18 68 0M562 394c18-18 50-18 68 0" {...softLine} />
      <path d="M320 250l6 14 14 6-14 6-6 14-6-14-14-6 14-6Z" fill="currentColor" opacity={0.25} />
    </>
  );
}

function General() {
  return (
    <>
      <Shadow cx={390} rx={220} />
      <path d="M250 342h156v138H250Z" {...surface} />
      <path d="M274 342v-28c0-28 24-50 54-50s54 22 54 50v28" {...line} strokeOpacity={0.55} />
      <path d="M282 384h92M282 414h70M282 444h84" {...softLine} />
      <path d="M466 438h178v58H466Z" {...surface} />
      <path d="M466 438h178M510 438v58M600 438v58" {...softLine} />
      <path d="M554 438v-22l34-22 28 22v22" {...surface} />
      <path d="M554 416l34-18 28 18" {...softLine} />
      <path d="M188 470h-48v-64c0-8 6-14 14-14h20c8 0 14 6 14 14Z" {...surface} />
      <path d="M164 392c-16-24-4-48 20-52 8 22-2 42-20 52Z" fill="currentColor" opacity={0.45} />
      <path d="M164 392c0-24-16-38-32-36 0 18 10 32 32 36Z" fill="currentColor" opacity={0.25} />
    </>
  );
}

function Pets() {
  return (
    <>
      <Shadow cx={390} rx={200} />
      <path d="M226 404h156c-8 58-52 88-78 88s-70-30-78-88Z" {...surface} />
      <ellipse cx="304" cy="404" rx="78" ry="18" {...surface} />
      <circle cx="280" cy="392" r="9" fill="currentColor" opacity={0.45} />
      <circle cx="310" cy="386" r="8" fill="currentColor" opacity={0.32} />
      <circle cx="336" cy="396" r="7" fill="currentColor" opacity={0.4} />
      <path d="M452 410c-18 0-30 14-30 30s12 30 30 30c14 0 22-8 30-8s16 8 30 8c18 0 30-14 30-30s-12-30-30-30c-14 0-22 8-30 8s-16-8-30-8Z" {...surface} />
      <circle cx="602" cy="430" r="42" {...surface} />
      <path d="M560 430h84M602 388c-16 22-16 62 0 84" {...softLine} />
      <path d="M190 380c-30 0-54 20-54 48 0 26 20 42 42 42 14 0 22-8 30-8s16 8 30 8c22 0 42-16 42-42 0-28-24-48-54-48Z" {...surface} />
      <path d="M166 424c0-14 12-24 26-24s26 10 26 24" {...softLine} />
      <path d="M220 236c0-14 12-24 24-24s24 10 24 24-12 24-24 24-24-10-24-24Z" fill="currentColor" opacity={0.14} />
      <circle cx="230" cy="226" r="5" fill="currentColor" opacity={0.4} />
      <circle cx="246" cy="220" r="5" fill="currentColor" opacity={0.4} />
      <circle cx="260" cy="230" r="5" fill="currentColor" opacity={0.4} />
    </>
  );
}

function Flowers() {
  const bloom = (x: number, y: number, r: number, key: string) => (
    <g key={key}>
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <ellipse
          key={a}
          cx={x + Math.cos((a * Math.PI) / 180) * r}
          cy={y + Math.sin((a * Math.PI) / 180) * r}
          rx={r * 0.66}
          ry={r * 0.4}
          transform={`rotate(${a} ${x} ${y})`}
          fill="currentColor"
          opacity={0.28}
        />
      ))}
      <circle cx={x} cy={y} r={r * 0.42} {...surface} />
    </g>
  );
  return (
    <>
      <Shadow cx={390} rx={200} />
      <path d="M330 454h120l-16 42H346Z" {...surface} />
      <path d="M350 454c-4-70 18-126 44-170M390 454c0-84 8-140 30-186M426 454c14-64 42-106 76-132" {...line} strokeOpacity={0.5} />
      <path d="M384 356c-20-4-30-18-30-34 18-2 32 10 30 34Z" fill="currentColor" opacity={0.35} />
      <path d="M414 330c4-20 18-30 34-30 2 18-10 32-34 30Z" fill="currentColor" opacity={0.3} />
      {bloom(394, 260, 22, 'a')}
      {bloom(452, 300, 18, 'b')}
      {bloom(330, 306, 16, 'c')}
      <path d="M190 466c-20-58 10-118 58-142 8 58-14 112-58 142Z" {...surface} />
      <path d="M218 430c14-28 30-50 54-66" {...softLine} />
      <ellipse cx="586" cy="466" rx="52" ry="12" fill="currentColor" opacity={0.14} />
      <path d="M566 430c12-10 22-2 22 10 0 14-14 20-22 26-8-6-22-12-22-26 0-12 10-20 22-10Z" fill="currentColor" opacity={0.45} />
    </>
  );
}

function Hardware() {
  return (
    <>
      <Shadow cx={390} rx={210} />
      <path d="M282 454l-70-70 24-24 70 70Z" {...surface} />
      <path d="M212 384l-16-16 24-24 16 16" {...softLine} />
      <path d="M282 454l46-46 24 24-46 46Z" {...surface} />
      <path d="M306 350h58l28 28-28 28h-58l-28-28Z" {...surface} />
      <path d="M452 454l-18-18 96-96 18 18Z" {...surface} />
      <path d="M548 340c-18-18-18-46 0-64 18 18 18 46 0 64Z" {...surface} />
      <path d="M512 376c-18-18-18-46 0-64 18 18 18 46 0 64Z" {...surface} />
      <path d="M574 470h104v-74H574Z" {...surface} />
      <ellipse cx="626" cy="396" rx="52" ry="14" {...surface} />
      <path d="M574 414h104" {...softLine} />
      <path d="M600 396c0-26 12-46 26-46s26 20 26 46" {...line} strokeOpacity={0.5} />
      <path d="M628 432c10 0 18 8 18 18s-8 18-18 18" fill="currentColor" opacity={0.45} />
      <path d="M196 474h46M218 462v24" {...softLine} />
    </>
  );
}

function Pharmacy() {
  return (
    <>
      <Shadow cx={390} rx={200} />
      <rect x="286" y="316" width="104" height="150" rx="16" {...surface} />
      <rect x="304" y="286" width="68" height="34" rx="8" {...surface} />
      <path d="M304 346h68" {...softLine} />
      <path d="M326 382h24M338 370v24" {...line} strokeOpacity={0.6} />
      <path d="M448 412h124c-4 48-30 74-62 74s-58-26-62-74Z" {...surface} />
      <ellipse cx="510" cy="412" rx="62" ry="14" {...surface} />
      <path d="M536 390l56-92 18 12-56 92" {...surface} />
      <circle cx="202" cy="392" r="52" fill="currentColor" opacity={0.14} />
      <path d="M202 364v56M174 392h56" {...line} strokeOpacity={0.7} />
      <path d="M612 454c-14-30 0-66 28-78 16 28 6 62-28 78Z" fill="currentColor" opacity={0.32} />
      <path d="M626 440c4-16 12-28 24-36" {...softLine} />
    </>
  );
}

const SCENES = {
  grocery: Grocery,
  fashion: Fashion,
  electronics: Electronics,
  cafe: Cafe,
  beauty: Beauty,
  home: Home,
  jewellery: Jewellery,
  books: Books,
  sports: Sports,
  general: General,
  pets: Pets,
  flowers: Flowers,
  hardware: Hardware,
  pharmacy: Pharmacy,
};

type DemoKind = keyof typeof SCENES;
export type DemoCrop = 'hero' | 'wide' | 'story';

/**
 * Renders a `demo:` reference. Unknown kinds fall back to the general market scene rather than
 * an empty box, so an older template that names a retired scene still looks intentional.
 */
export function DemoArt({
  src,
  crop,
  className = '',
}: {
  src: string;
  crop?: DemoCrop;
  className?: string;
}) {
  const reference = src.slice('demo:'.length);
  const [rawKind, rawVariant] = reference.split('/');
  const kind: DemoKind = rawKind && rawKind in SCENES ? (rawKind as DemoKind) : 'general';
  const variant: DemoCrop = crop ?? (rawVariant === 'story' ? 'story' : rawVariant === 'promo' ? 'wide' : 'hero');
  const viewBox = variant === 'story' ? '150 120 500 375' : variant === 'wide' ? '0 110 800 390' : '0 0 800 600';
  const Scene = SCENES[kind];

  return (
    <svg
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid slice"
      className={className}
      style={{ color: 'hsl(var(--primary))' }}
      aria-hidden
      focusable="false"
    >
      <Base />
      <Scene />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Category marks
// ---------------------------------------------------------------------------

/**
 * A small line mark for a shop category. Categories are the shop's own words, so this matches on
 * broad vocabulary and falls back to a shopping bag rather than guessing a wrong object.
 */
export function CategoryGlyph({ label, className = 'size-5' }: { label?: string | null; className?: string }) {
  const key = (label ?? '').toLowerCase();
  let mark: ReactNode;
  if (/coffee|tea|cafe|drink/.test(key)) {
    mark = (
      <>
        <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
        <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
        <path d="M6 2v2M10 2v2M14 2v2" />
      </>
    );
  } else if (/dairy|milk|cheese|butter/.test(key)) {
    mark = (
      <>
        <path d="M8 2h8v4l2 3v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9l2-3Z" />
        <path d="M6 12h12" />
      </>
    );
  } else if (/lentil|rice|grain|bean|pulse|flour/.test(key)) {
    mark = (
      <>
        <path d="M3 11h18a9 9 0 0 1-18 0Z" />
        <path d="M7 8c1-2 3-3 5-3s4 1 5 3" />
        <circle cx="9" cy="15" r=".7" fill="currentColor" stroke="none" />
        <circle cx="13" cy="14" r=".7" fill="currentColor" stroke="none" />
        <circle cx="15" cy="16" r=".7" fill="currentColor" stroke="none" />
      </>
    );
  } else if (/masala|spice|salt|sugar|pepper/.test(key)) {
    mark = (
      <>
        <path d="M6 8h12v11a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3Z" />
        <path d="M8 8V5h8v3M9 3h6" />
        <path d="M10 14h4M12 12v4" />
      </>
    );
  } else if (/oil|ghee/.test(key)) {
    mark = (
      <>
        <path d="M8 3h8v4l2 3v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V10l2-3Z" />
        <path d="M10 13c0-2 2-3 2-4 0 1 2 2 2 4a2 2 0 0 1-4 0Z" />
      </>
    );
  } else if (/snack|chip|biscuit|cookie|sweet/.test(key)) {
    mark = (
      <>
        <path d="M5 3h14l-2 18H7Z" />
        <path d="M8 8h8M8 12h6" />
      </>
    );
  } else if (/bakery|bread|bake|cake|pastry/.test(key)) {
    mark = (
      <>
        <path d="M4 12c0-4 3-7 8-7s8 3 8 7v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z" />
        <path d="M8 8v10M12 7v11M16 8v10" />
      </>
    );
  } else if (/flower|plant|garden|bouquet/.test(key)) {
    mark = (
      <>
        <circle cx="12" cy="8" r="3" />
        <path d="M12 11v9M12 16c-3 0-5-2-5-4 3 0 5 2 5 4ZM12 14c3 0 5-2 5-4-3 0-5 2-5 4Z" />
      </>
    );
  } else if (/pet|dog|cat|animal/.test(key)) {
    mark = (
      <>
        <circle cx="7" cy="7" r="2" />
        <circle cx="12" cy="5" r="2" />
        <circle cx="17" cy="7" r="2" />
        <path d="M6 14c0-3 3-5 6-5s6 2 6 5c0 3-3 5-6 5s-6-2-6-5Z" />
      </>
    );
  } else if (/tech|phone|electronic|computer|gadget/.test(key)) {
    mark = (
      <>
        <rect x="7" y="2" width="10" height="20" rx="2" />
        <path d="M11 18h2" />
      </>
    );
  } else if (/fashion|cloth|shirt|dress|wear/.test(key)) {
    mark = <path d="M12 4a2 2 0 1 0 0 4c-4 0-7 2-7 5l3 2 2-2v8h8v-8l2 2 3-2c0-3-3-5-7-5a2 2 0 0 0 0-4Z" />;
  } else if (/jewel|ring|gold|silver|gem/.test(key)) {
    mark = (
      <>
        <path d="M6 3h12l3 6-9 12L3 9Z" />
        <path d="M3 9h18M9 3l3 6 3-6" />
      </>
    );
  } else if (/book|stationery|read/.test(key)) {
    mark = (
      <>
        <path d="M4 4h6a3 3 0 0 1 3 3v13a3 3 0 0 0-3-3H4Z" />
        <path d="M20 4h-4a3 3 0 0 0-3 3v13a3 3 0 0 1 3-3h4Z" />
      </>
    );
  } else if (/sport|gym|fitness|outdoor/.test(key)) {
    mark = (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c-3 3-3 15 0 18M12 3c3 3 3 15 0 18" />
      </>
    );
  } else if (/hardware|tool|paint|construction/.test(key)) {
    mark = (
      <>
        <path d="M14 4a5 5 0 0 0-6 6L3 15a2 2 0 0 0 3 3l5-5a5 5 0 0 0 6-6l-3 3-3-1-1-3Z" />
      </>
    );
  } else if (/home|furniture|decor|living/.test(key)) {
    mark = (
      <>
        <path d="M4 12h16v6H4Z" />
        <path d="M6 12V8a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v4M7 18v3M17 18v3" />
      </>
    );
  } else if (/health|pharmacy|medicine|wellness/.test(key)) {
    mark = (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v10M7 12h10" />
      </>
    );
  } else {
    mark = (
      <>
        <path d="M6 8h12l-1 13H7Z" />
        <path d="M9 8V6a3 3 0 0 1 6 0v2" />
      </>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable="false"
    >
      {mark}
    </svg>
  );
}
