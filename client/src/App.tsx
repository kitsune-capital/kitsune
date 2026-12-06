import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import {
ArrowRight,
ArrowUpRight,
BadgeCheck,
Brain,
Check,
Coins,
Crown,
Flame,
Gem,
Heart,
KeyRound,
Lightbulb,
Link2,
Lock,
PauseCircle,
Rocket,
ShieldCheck,
Sparkles,
TrendingUp,
Trophy,
Users,
Wallet,
} from "lucide-react";
import { api, type ApiResponse } from "./api";
import type { Actions } from "../../server/src/actions";
import { AdminPanel } from "./Admin";

import foxGenesis from "./assets/fox-genesis.jpg";
import foxVisor from "./assets/fox-visor.jpg";
import foxNightScout from "./assets/fox-night-scout.jpg";
import foxFedora from "./assets/fox-fedoral.jpg";
import foxBomber from "./assets/fox-bomber.jpg";
import foxJersey from "./assets/fox-jersey.jpg";
import foxCaptain from "./assets/fox-captain.jpg";
import foxNinja from "./assets/fox-ninja.jpg";
import foxTactical from "./assets/fox-tactical.jpg";
import foxOfficer from "./assets/fox-officer.jpg";
import foxShadow from "./assets/fox-shadow.jpg";
import foxNeon from "./assets/fox-neon.jpg";
import banner from "./assets/banner.png";

const FIELDS = actionFields<typeof Actions>();

const PROJECT_PROFILE = "https://x.com/Kitsune_Capital";
const OWNER_PROFILE = "https://x.com/platform_360";

type Fox = {
  src: string;
  name: string;
  title: string;
  blurb: string;
  featured?: boolean;
};

const FOXES: Fox[] = [
  {
    src: foxShadow,
    name: "The Monarch",
    title: "Shadow Legendary",
    blurb:
      "Black fur wrapped in a violet aura, gold monocle, and a tiny fox companion riding shotgun. They say only a handful wear the purple glow.",
    featured: true,
  },
  {
    src: foxGenesis,
    name: "The Genesis",
    title: "Crimson Founder",
    blurb: "Red fur, gold monocle, crimson scarf — the face of Kitsune Capital.",
  },
  {
    src: foxNeon,
    name: "The Romantic",
    title: "Neon Heart",
    blurb:
      "White fur, pink heart shades and a neon city skyline. Trades the night shift with style.",
  },
  {
    src: foxCaptain,
    name: "The Captain",
    title: "Golden Hour Commander",
    blurb: "Navy dress uniform, star badge, shades on. Runs a tight ship.",
  },
  {
    src: foxNightScout,
    name: "The Night Scout",
    title: "Starlight Analyst",
    blurb: "Teal fur under a crescent moon — charts the market while others sleep.",
  },
  {
    src: foxFedora,
    name: "The Chairman",
    title: "Boardroom Bull",
    blurb: "Pink fur, fedora, flight jacket. Bullish is a dress code.",
  },
  {
    src: foxBomber,
    name: "The Broker",
    title: "Bomber Jacket Closer",
    blurb: "Blue fur, red tie, Robinhood green. Closes deals before the bell.",
  },
  {
    src: foxVisor,
    name: "The Scout",
    title: "Red Visor",
    blurb: "White fur behind a crimson visor — first eyes on every new listing.",
  },
  {
    src: foxJersey,
    name: "The Striker",
    title: "Number 09",
    blurb: "Flower crown, game-day jersey. Plays the long game, wins it.",
  },
  {
    src: foxNinja,
    name: "The Shadow",
    title: "Silent Stalker",
    blurb: "Ninja wrap and a red visor. Moves before the market does.",
  },
  {
    src: foxTactical,
    name: "The Guardian",
    title: "Tactical Vest",
    blurb: "Blue fur, planet charm, full kit. Protects the bag at all costs.",
  },
  {
    src: foxOfficer,
    name: "The Officer",
    title: "Night Watch",
    blurb: "Bowtie, ribbons and gold-trimmed ears — discipline after dark.",
  },
];

/* ---------------- Reveal on scroll ---------------- */

function Reveal({
  children,
  className,
  delay,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            el.classList.add("is-visible");
            obs.disconnect();
          }
        }
      },
      { threshold: 0.1 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      className={`reveal ${className ?? ""}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}

/* ---------------- Animated candlesticks ---------------- */

function CandleChart() {
  const candles = useMemo(
    () =>
      Array.from({ length: 30 }, (_, i) => {
        const wave = Math.sin(i * 0.9) * 0.5 + Math.sin(i * 0.37) * 0.5;
        const h = 34 + (wave + 1) * 26 + ((i * 37) % 13);
        const up = Math.sin(i * 1.3) > -0.25;
        return { h, up, delay: (i % 9) * 0.22 };
      }),
    [],
  );
  return (
    <div
      aria-hidden="true"
      className="flex h-24 items-end gap-[3px] sm:gap-1.5"
    >
      {candles.map((c, i) => (
        <div
          key={i}
          className="relative flex w-full items-end justify-center"
          style={{ height: "100%" }}
        >
          <div
            className={`absolute w-[2px] ${c.up ? "bg-[#19b8c4]" : "bg-[#d9232e]"}`}
            style={{ height: `${c.h + 14}%`, bottom: 0, opacity: 0.6 }}
          />
          <div
            className={`w-full max-w-[10px] rounded-[2px] ${
              c.up ? "bg-[#19b8c4]" : "bg-[#d9232e]"
            }`}
            style={{
              height: `${c.h}%`,
              transformOrigin: "bottom",
              animation: `candleGrow 3.4s ease-in-out ${c.delay}s infinite`,
            }}
          />
        </div>
      ))}
    </div>
  );
}

/* ---------------- Sparkles ---------------- */

function SparkleField() {
  const sparks = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        left: `${(i * 71) % 100}%`,
        top: `${(i * 37 + 9) % 90}%`,
        size: 10 + ((i * 13) % 16),
        delay: (i % 7) * 0.6,
      })),
    [],
  );
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {sparks.map((s, i) => (
        <Sparkles
          key={i}
          className="absolute text-[#f2b234]"
          style={{
            left: s.left,
            top: s.top,
            width: s.size,
            height: s.size,
            animation: `sparklePulse 3.6s ease-in-out ${s.delay}s infinite`,
          }}
        />
      ))}
    </div>
  );
}

/* ---------------- Ticker ---------------- */

const TICKER_ITEMS = [
  "SUPPLY 3,333",
  "CHAIN · ROBINHOOD",
  "MINT PRICE · TBA",
  "MINT DATE · TBD",
  "GENESIS COLLECTION",
  "200 HAND-DRAWN TRAITS",
  "GTD SPOTS · OPEN NOW",
  "FIRST 500 PUZZLE SOLVERS · DIRECT GTD",
  "HAND-DRAWN · VIBRANT · ONCHAIN READY",
];

function Ticker({ reverse = false }: { reverse?: boolean }) {
  const row = [...TICKER_ITEMS, ...TICKER_ITEMS];
  return (
    <div className="overflow-hidden border-y-[3px] border-[#0a0f1e] bg-[#d9232e] py-2.5">
      <div
        className="anim-ticker flex w-max items-center gap-8 pr-8"
        style={reverse ? { animationDirection: "reverse" } : undefined}
      >
        {row.map((t, i) => (
          <span
            key={i}
            className="flex items-center gap-8 whitespace-nowrap text-sm font-bold tracking-[0.18em] text-[#f4ecd8]"
          >
            {t}
            <Flame className="h-4 w-4 text-[#f2b234]" aria-hidden="true" />
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------------- App ---------------- */

export type PublicConfig = ApiResponse<typeof api, "getPublicConfig">;
export type PublicTask = PublicConfig["tasks"][number];
export type PublicPuzzle = PublicConfig["puzzles"][number];

export function App() {
  const [view, setView] = useState<"site" | "admin">(() =>
    typeof window !== "undefined" && window.location.hash === "#admin"
      ? "admin"
      : "site",
  );
  const config = useQuery({
    queryKey: ["public-config"],
    queryFn: () => api.getPublicConfig({}),
  });
  const cfg = config.data;
  const totalApplications = cfg?.totalApplications ?? 0;

  useEffect(() => {
    const onHash = () =>
      setView(window.location.hash === "#admin" ? "admin" : "site");
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  if (view === "admin") {
    return (
      <AdminPanel
        onExit={() => {
          window.location.hash = "";
          setView("site");
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0d1526] font-[family-name:var(--font-body)] text-[#f4ecd8]">
      <SafeAreaTopScrim backgroundColor="#0d1526" />

      {/* Sticky mini-nav */}
      <header className="sticky top-0 z-40 border-b-[3px] border-[#0a0f1e] bg-[#0d1526]/95 pt-safe backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <a href="#top" className="flex items-center gap-2.5">
            <img
              src={foxGenesis}
              alt="Kitsune Capital Genesis fox"
              className="comic-frame-sm h-10 w-10 rounded-full object-cover"
            />
            <span className="font-display text-sm tracking-wide sm:text-base">
              KITSUNE <span className="text-[#d9232e]">CAPITAL</span>
            </span>
          </a>
          <nav className="hidden items-center gap-6 text-sm font-semibold text-[#a8b2c8] md:flex">
            <a href="#foxes" className="transition hover:text-[#f4ecd8]">
              The Foxes
            </a>
            <a href="#rarity" className="transition hover:text-[#f4ecd8]">
              Rarity
            </a>
            <a href="#utility" className="transition hover:text-[#f4ecd8]">
              Utility
            </a>
            <a href="#roadmap" className="transition hover:text-[#f4ecd8]">
              Roadmap
            </a>
            <a href="#puzzle" className="transition hover:text-[#f4ecd8]">
              Puzzle GTD
            </a>
          </nav>
          <a
            href="#apply"
            className="comic-frame-sm rounded-full bg-[#d9232e] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#b91c26]"
          >
            Apply for GTD
          </a>
        </div>
      </header>

      {/* ---------- HERO ---------- */}
      <section id="top" className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute left-1/2 top-24 h-[480px] w-[480px] -translate-x-1/2 rounded-full bg-[#d9232e] blur-[140px]"
          style={{ animation: "glowPulse 5s ease-in-out infinite" }}
        />
        <SparkleField />
        <div className="relative mx-auto max-w-6xl px-4 pb-10 pt-6 sm:pt-10">
          <Reveal>
            <div className="comic-frame overflow-hidden rounded-3xl">
              <img
                src={banner}
                alt="Kitsune Capital official banner — 3,333 hand-drawn trader foxes on Robinhood Chain, with purple, orange and pink foxes over a candlestick chart"
                className="w-full object-cover"
              />
            </div>
          </Reveal>
          <div className="flex flex-wrap items-center justify-center gap-2 text-center">
            <span className="comic-frame-sm rounded-full bg-[#f2b234] px-3.5 py-1.5 text-xs font-bold tracking-[0.16em] text-[#0d1526]">
              GENESIS COLLECTION
            </span>
            <span className="comic-frame-sm rounded-full bg-[#131f3a] px-3.5 py-1.5 text-xs font-bold tracking-[0.16em] text-[#19b8c4]">
              ROBINHOOD CHAIN
            </span>
            <span className="comic-frame-sm rounded-full bg-[#131f3a] px-3.5 py-1.5 text-xs font-bold tracking-[0.16em] text-[#f4ecd8]">
              3,333 SUPPLY
            </span>
          </div>

          <h1 className="font-display mt-7 text-center text-[13.5vw] leading-[0.95] sm:text-7xl lg:text-8xl">
            KITSUNE
            <br />
            <span className="text-[#d9232e]">CAPITAL</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-center text-base leading-relaxed text-[#a8b2c8] sm:text-lg">
            3,333 hand-drawn fox traders storming Robinhood Chain. Every fox is
            built from 200 hand-drawn traits — no two alike, every one ready
            to trade.
          </p>

          {/* Floating fox fan */}
          <div className="relative mx-auto mt-10 flex max-w-3xl items-end justify-center">
            <img
              src={foxNightScout}
              alt="Teal fox with glasses under a starry night sky"
              className="anim-floaty comic-frame relative z-0 -mr-8 hidden w-40 rotate-[-8deg] rounded-3xl sm:block lg:w-52"
              style={{ "--rot": "-8deg", animationDelay: "0.7s" } as React.CSSProperties}
            />
            <img
              src={foxBomber}
              alt="Blue fox in a green bomber jacket with a red tie"
              className="anim-floaty comic-frame relative z-10 -mr-6 w-32 rotate-[-4deg] rounded-3xl sm:w-44 lg:w-56"
              style={{ "--rot": "-4deg", animationDelay: "0.3s" } as React.CSSProperties}
            />
            <img
              src={foxGenesis}
              alt="The Genesis — red fox with a gold monocle and crimson scarf"
              className="anim-floaty comic-frame relative z-20 w-44 rounded-3xl sm:w-60 lg:w-72"
              style={{ "--rot": "0deg" } as React.CSSProperties}
            />
            <img
              src={foxCaptain}
              alt="Orange fox captain in a navy uniform with sunglasses"
              className="anim-floaty comic-frame relative z-10 -ml-6 w-32 rotate-[4deg] rounded-3xl sm:w-44 lg:w-56"
              style={{ "--rot": "4deg", animationDelay: "0.5s" } as React.CSSProperties}
            />
            <img
              src={foxFedora}
              alt="Pink fox wearing a fedora and a white flight jacket"
              className="anim-floaty comic-frame relative z-0 -ml-8 hidden w-40 rotate-[8deg] rounded-3xl sm:block lg:w-52"
              style={{ "--rot": "8deg", animationDelay: "1s" } as React.CSSProperties}
            />
          </div>

          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a
              href="#apply"
              className="comic-frame group flex w-full items-center justify-center gap-2 rounded-full bg-[#d9232e] px-7 py-3.5 text-base font-bold text-white transition hover:bg-[#b91c26] sm:w-auto"
            >
              Claim your GTD spot
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </a>
            <a
              href="#foxes"
              className="comic-frame flex w-full items-center justify-center gap-2 rounded-full bg-[#f4ecd8] px-7 py-3.5 text-base font-bold text-[#0d1526] transition hover:bg-white sm:w-auto"
            >
              Meet the foxes
            </a>
            <a
              href="#puzzle"
              className="comic-frame flex w-full items-center justify-center gap-2 rounded-full bg-[#f2b234] px-7 py-3.5 text-base font-bold text-[#0d1526] transition hover:bg-[#ffc94d] sm:w-auto"
            >
              <Brain className="h-5 w-5" aria-hidden="true" />
              Solve puzzles → direct GTD
            </a>
          </div>

          {/* Mint facts */}
          <div className="mx-auto mt-10 grid max-w-3xl grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { label: "Supply", value: "3,333" },
              { label: "Chain", value: "Robinhood" },
              { label: "Mint price", value: "TBA" },
              { label: "Mint date", value: "TBD" },
            ].map((f) => (
              <div
                key={f.label}
                className="comic-frame-sm rounded-2xl bg-[#131f3a] px-4 py-3.5 text-center"
              >
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#a8b2c8]">
                  {f.label}
                </p>
                <p className="font-display mt-1 text-lg text-[#f4ecd8] sm:text-xl">
                  {f.value}
                </p>
              </div>
            ))}
          </div>

          <div className="mx-auto mt-8 max-w-3xl rounded-2xl border-2 border-[#2a3a5f] bg-[#0d1526]/80 px-4 pb-2 pt-4">
            <CandleChart />
            <p className="pb-2 pt-1 text-center text-[11px] font-semibold uppercase tracking-[0.24em] text-[#a8b2c8]">
              The foxes only trade one direction — bullish
            </p>
          </div>
        </div>
      </section>

      <Ticker />

      {/* ---------- GALLERY ---------- */}
      <section id="foxes" className="mx-auto max-w-6xl px-4 py-16 sm:py-20">
        <Reveal>
          <p className="text-sm font-bold uppercase tracking-[0.24em] text-[#f2b234]">
            Sneak peeks
          </p>
          <h2 className="font-display mt-2 text-4xl leading-tight sm:text-5xl">
            MEET THE <span className="text-[#d9232e]">FOXES</span>
          </h2>
          <p className="mt-3 max-w-2xl text-[#a8b2c8]">
            Twelve of the 3,333, straight from the trait lab. 200 hand-drawn
            traits across backgrounds, fur, outfits, headwear, eyes, mouths
            and accessories combine into more than 12.8 billion possible
            foxes — only 3,333 will ever exist.
          </p>
        </Reveal>
        <div className="mt-9 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-3">
          {FOXES.map((fox, i) => (
            <Reveal key={fox.name} delay={(i % 3) * 90}>
              <article
                className={`group ${i % 2 === 1 ? "sm:translate-y-6" : ""}`}
              >
                <div className="comic-frame relative overflow-hidden rounded-3xl">
                  <img
                    src={fox.src}
                    alt={`${fox.name} — ${fox.title}`}
                    loading="lazy"
                    className="aspect-square w-full object-cover transition duration-500 group-hover:rotate-1 group-hover:scale-[1.06]"
                  />
                  {fox.featured ? (
                    <span className="comic-frame-sm absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-[#7c3aed] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white">
                      <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                      Legendary class
                    </span>
                  ) : null}
                </div>
                <h3 className="font-display mt-3.5 text-base sm:text-lg">
                  {fox.name}
                </h3>
                <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#19b8c4]">
                  {fox.title}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[#a8b2c8]">
                  {fox.blurb}
                </p>
              </article>
            </Reveal>
          ))}
          <Reveal delay={180}>
            <div className="comic-frame flex aspect-square flex-col items-center justify-center gap-3 rounded-3xl bg-[#d9232e] p-6 text-center sm:translate-y-6">
              <p className="font-display text-4xl text-white sm:text-5xl">
                +3,321
              </p>
              <p className="max-w-[220px] text-sm font-semibold leading-relaxed text-white/85">
                more foxes are still hiding in the trait lab. Mint to reveal
                yours.
              </p>
              <a
                href="#apply"
                className="comic-frame-sm mt-1 flex items-center gap-1.5 rounded-full bg-[#0d1526] px-5 py-2.5 text-sm font-bold text-[#f4ecd8] transition hover:bg-[#131f3a]"
              >
                Get GTD first <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Marquee strip */}
      <div className="overflow-hidden border-y-[3px] border-[#0a0f1e] bg-[#131f3a] py-4">
        <div className="anim-marquee flex w-max gap-4 pr-4">
          {[...FOXES, ...FOXES].map((fox, i) => (
            <img
              key={i}
              src={fox.src}
              alt=""
              loading="lazy"
              className="comic-frame-sm h-24 w-24 rounded-2xl object-cover sm:h-28 sm:w-28"
            />
          ))}
        </div>
      </div>

      {/* ---------- RARITY ---------- */}
      <section id="rarity" className="mx-auto max-w-6xl px-4 py-16 sm:py-20">
        <Reveal>
          <p className="text-sm font-bold uppercase tracking-[0.24em] text-[#f2b234]">
            Trait system
          </p>
          <h2 className="font-display mt-2 text-4xl leading-tight sm:text-5xl">
            200 TRAITS. <span className="text-[#d9232e]">FIVE TIERS.</span>
          </h2>
          <p className="mt-3 max-w-2xl text-[#a8b2c8]">
            Every fox is assembled from seven hand-drawn trait layers. The
            rarest combinations — like a purple-glow Monarch — sit at the very
            top of the den.
          </p>
        </Reveal>

        <div className="mt-9 grid gap-4 md:grid-cols-2">
          <Reveal>
            <div className="comic-frame h-full rounded-3xl bg-[#131f3a] p-6">
              <h3 className="font-display text-lg">THE SEVEN LAYERS</h3>
              <ul className="mt-4 space-y-2.5">
                {[
                  ["Backgrounds", 30],
                  ["Fur", 20],
                  ["Outfits", 35],
                  ["Headwear", 35],
                  ["Eyes", 25],
                  ["Mouths", 20],
                  ["Accessories", 35],
                ].map(([label, n]) => (
                  <li key={label as string}>
                    <div className="flex items-baseline justify-between text-sm">
                      <span className="font-semibold">{label}</span>
                      <span className="font-bold text-[#f2b234]">
                        {n} traits
                      </span>
                    </div>
                    <div className="mt-1.5 h-2.5 overflow-hidden rounded-full border border-[#0a0f1e] bg-[#0d1526]">
                      <div
                        className="h-full rounded-full bg-[#19b8c4]"
                        style={{ width: `${((n as number) / 35) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-sm leading-relaxed text-[#a8b2c8]">
                200 traits in total — over{" "}
                <strong className="text-[#f4ecd8]">
                  12.8 billion combinations
                </strong>
                , of which only 3,333 will ever be minted.
              </p>
            </div>
          </Reveal>

          <div className="grid gap-4">
            {[
              {
                tier: "Legendary",
                count: "33 foxes",
                pct: "1%",
                color: "#f2b234",
                icon: Crown,
                note: "The grails of the den — one-of-one style combinations.",
              },
              {
                tier: "Epic",
                count: "300 foxes",
                pct: "9%",
                color: "#c084fc",
                icon: Gem,
                note: "Rare trait stacks with unmistakable presence.",
              },
              {
                tier: "Rare",
                count: "667 foxes",
                pct: "20%",
                color: "#19b8c4",
                icon: Sparkles,
                note: "Standout looks the floor will fight over.",
              },
              {
                tier: "Uncommon + Common",
                count: "2,333 foxes",
                pct: "70%",
                color: "#a8b2c8",
                icon: Users,
                note: "The backbone of the den — every fox still 1 of 3,333.",
              },
            ].map((t, i) => (
              <Reveal key={t.tier} delay={i * 80}>
                <div className="comic-frame-sm flex items-center gap-4 rounded-2xl bg-[#131f3a] p-5">
                  <span
                    className="comic-frame-sm flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
                    style={{ backgroundColor: t.color }}
                  >
                    <t.icon className="h-6 w-6 text-[#0d1526]" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-base">
                      {t.tier}
                      <span className="ml-2 text-sm text-[#f2b234]">
                        {t.count}
                      </span>
                    </p>
                    <p className="text-sm text-[#a8b2c8]">{t.note}</p>
                  </div>
                  <span className="font-display text-xl" style={{ color: t.color }}>
                    {t.pct}
                  </span>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <Ticker reverse />

      {/* ---------- UTILITY ---------- */}
      <section id="utility" className="mx-auto max-w-6xl px-4 py-16 sm:py-20">
        <Reveal>
          <p className="text-sm font-bold uppercase tracking-[0.24em] text-[#f2b234]">
            Genesis utility
          </p>
          <h2 className="font-display mt-2 text-4xl leading-tight sm:text-5xl">
            WHY HOLD A <span className="text-[#d9232e]">GENESIS FOX?</span>
          </h2>
          <p className="mt-3 max-w-2xl text-[#a8b2c8]">
            Genesis is the founding collection — and founding holders are
            looked after first, forever. These three utilities are locked in
            for every Genesis fox.
          </p>
        </Reveal>

        <div className="mt-9 grid gap-5 md:grid-cols-3">
          {[
            {
              icon: TrendingUp,
              color: "#19b8c4",
              title: "Kitsune Alpha — for life",
              body: "Every Genesis holder gets lifetime access to the private Kitsune Alpha group run by @platform_360 — trading calls, early Robinhood Chain project intel and market breakdowns, for as long as you hold your fox.",
            },
            {
              icon: KeyRound,
              color: "#f2b234",
              title: "Guaranteed future drops",
              body: "Genesis holders receive GTD / priority mint access for every future Kitsune collection. No raffles, no scrambling — your Genesis fox is a permanent front-of-the-line pass.",
            },
            {
              icon: Coins,
              color: "#d9232e",
              title: "Royalty rewards",
              body: "A share of secondary-market royalties flows back to holders through raffles, buybacks and a community treasury — with holders voting on how the treasury is used.",
            },
          ].map((u, i) => (
            <Reveal key={u.title} delay={i * 110}>
              <article className="comic-frame group h-full rounded-3xl bg-[#f4ecd8] p-6 text-[#0d1526] transition duration-300 hover:-translate-y-1.5">
                <span
                  className="comic-frame-sm inline-flex h-14 w-14 items-center justify-center rounded-2xl transition duration-300 group-hover:rotate-[-6deg] group-hover:scale-110"
                  style={{ backgroundColor: u.color }}
                >
                  <u.icon className="h-7 w-7 text-white" aria-hidden="true" />
                </span>
                <p className="mt-4 text-xs font-bold uppercase tracking-[0.2em] text-[#d9232e]">
                  Utility 0{i + 1}
                </p>
                <h3 className="font-display mt-1.5 text-xl leading-snug">
                  {u.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#3d4763]">
                  {u.body}
                </p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- ROADMAP ---------- */}
      <section id="roadmap" className="mx-auto max-w-6xl px-4 pb-16 sm:pb-20">
        <Reveal>
          <p className="text-sm font-bold uppercase tracking-[0.24em] text-[#f2b234]">
            The road ahead
          </p>
          <h2 className="font-display mt-2 text-4xl leading-tight sm:text-5xl">
            ROADMAP
          </h2>
        </Reveal>
        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              phase: "Phase 01",
              title: "The Den Opens",
              body: "Community launch on X, sneak peeks, and GTD applications — happening right now.",
              live: true,
            },
            {
              phase: "Phase 02",
              title: "Mint Details Drop",
              body: "Mint price and date announced on @Kitsune_Capital. GTD list locked and published.",
              live: false,
            },
            {
              phase: "Phase 03",
              title: "Genesis Mint",
              body: "3,333 foxes mint on Robinhood Chain — GTD first, then public. Reveal follows the mint.",
              live: false,
            },
            {
              phase: "Phase 04",
              title: "Utility Goes Live",
              body: "Kitsune Alpha opens to holders, royalty rewards begin, and future-drop GTD activates.",
              live: false,
            },
          ].map((r, i) => (
            <Reveal key={r.phase} delay={i * 90}>
              <div
                className={`comic-frame-sm h-full rounded-3xl p-5 ${
                  r.live
                    ? "bg-[#d9232e] text-white"
                    : "bg-[#131f3a] text-[#f4ecd8]"
                }`}
              >
                <p
                  className={`flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] ${
                    r.live ? "text-white/85" : "text-[#f2b234]"
                  }`}
                >
                  {r.phase}
                  {r.live ? (
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold tracking-normal text-[#d9232e]">
                      LIVE NOW
                    </span>
                  ) : null}
                </p>
                <h3 className="font-display mt-2 text-lg leading-snug">
                  {r.title}
                </h3>
                <p
                  className={`mt-2 text-sm leading-relaxed ${
                    r.live ? "text-white/85" : "text-[#a8b2c8]"
                  }`}
                >
                  {r.body}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- PUZZLE GTD ---------- */}
      {cfg ? <PuzzleSection config={cfg} /> : null}

      {/* ---------- GTD FORM ---------- */}
      {cfg ? (
        <GtdSection config={cfg} />
      ) : (
        <section id="apply" className="py-16 sm:py-20">
          <p className="text-center text-sm font-semibold text-[#a8b2c8]">
            Loading the GTD forms…
          </p>
        </section>
      )}

      {/* ---------- FOOTER ---------- */}
      <footer className="border-t-[3px] border-[#0a0f1e] bg-[#0a0f1e]">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-5 px-4 py-10 text-center">
          <img
            src={foxGenesis}
            alt="Kitsune Capital Genesis fox"
            className="anim-wiggle comic-frame-sm h-16 w-16 rounded-2xl object-cover"
          />
          <p className="font-display text-lg">
            KITSUNE <span className="text-[#d9232e]">CAPITAL</span>
          </p>
          <p className="max-w-md text-sm leading-relaxed text-[#a8b2c8]">
            3,333 hand-drawn trader foxes · Genesis collection · Robinhood
            Chain · Mint price TBA · Mint date TBD
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href={PROJECT_PROFILE}
              target="_blank"
              rel="noreferrer"
              className="comic-frame-sm flex items-center gap-2 rounded-full bg-[#131f3a] px-5 py-2.5 text-sm font-bold text-[#f4ecd8] transition hover:bg-[#1b2a4d]"
            >
              @Kitsune_Capital <ArrowUpRight className="h-4 w-4" />
            </a>
            <a
              href={OWNER_PROFILE}
              target="_blank"
              rel="noreferrer"
              className="comic-frame-sm flex items-center gap-2 rounded-full bg-[#131f3a] px-5 py-2.5 text-sm font-bold text-[#f4ecd8] transition hover:bg-[#1b2a4d]"
            >
              @platform_360 <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
          <p className="text-xs text-[#5f6c8a]">
            GTD applications are reviewed by the team before spots are
            confirmed. Nothing on this page is financial advice.
          </p>
          <a
            href="#admin"
            className="flex items-center gap-1.5 text-xs font-semibold text-[#5f6c8a] underline decoration-dotted underline-offset-4 transition hover:text-[#a8b2c8]"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            Team admin
          </a>
        </div>
      </footer>
    </div>
  );
}

/* ---------------- Shared claim-form pieces ---------------- */

const REPLY_URL_PATTERN =
  /^https:\/\/(www\.)?(x\.com|twitter\.com)\/[^/]+\/status\/\d+/;

function iconForTask(key: string): typeof Heart {
  if (key.startsWith("followed")) return Users;
  if (key.startsWith("liked")) return Heart;
  if (key.startsWith("commented")) return Sparkles;
  return Check;
}

function TaskChecklist({
  tasks,
  checked,
  onToggle,
}: {
  tasks: PublicTask[];
  checked: Record<string, boolean>;
  onToggle: (key: string, value: boolean) => void;
}) {
  return (
    <ul className="space-y-3">
      {tasks.map((task) => {
        const isChecked = !!checked[task.key];
        const Icon = iconForTask(task.key);
        return (
          <li
            key={task.key}
            className={`flex items-center gap-3 rounded-2xl border-2 p-3 transition ${
              isChecked
                ? "border-[#0a0f1e] bg-[#dff5ec]"
                : "border-[#0a0f1e] bg-white"
            }`}
          >
            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={isChecked}
                onChange={(e) => onToggle(task.key, e.target.checked)}
                aria-label={`Done: ${task.label}`}
                className="h-6 w-6 shrink-0 cursor-pointer accent-[#d9232e]"
              />
              <span className="flex min-w-0 items-center gap-2.5">
                <Icon
                  className={`h-5 w-5 shrink-0 ${isChecked ? "text-[#0f766e]" : "text-[#d9232e]"}`}
                  aria-hidden="true"
                />
                <span
                  className={`text-sm font-semibold leading-snug ${isChecked ? "text-[#3d4763] line-through decoration-2" : ""}`}
                >
                  {task.label}
                </span>
              </span>
            </label>
            <a
              href={task.href}
              target="_blank"
              rel="noreferrer"
              className="comic-frame-sm flex shrink-0 items-center gap-1 rounded-full bg-[#0d1526] px-3.5 py-2 text-xs font-bold text-[#f4ecd8] transition hover:bg-[#131f3a]"
              aria-label={`${task.cta}: ${task.label} (opens X in a new tab)`}
            >
              {task.cta} <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </li>
        );
      })}
      <li className="flex items-start gap-1.5 px-1 text-xs leading-relaxed text-[#5a6480]">
        <Heart
          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#d9232e]"
          aria-hidden="true"
        />
        Tick each box once you've done the task — the team verifies follows,
        likes, retweets and comments before GTD spots are confirmed.
      </li>
    </ul>
  );
}

type ClaimDetails = {
  handle: string;
  wallet: string;
  projectReplyUrl: string;
  ownerReplyUrl: string;
};

function ClaimDetailsFields({
  details,
  onChange,
  idPrefix,
  variant,
}: {
  details: ClaimDetails;
  onChange: (patch: Partial<ClaimDetails>) => void;
  idPrefix: string;
  variant: "gtd" | "puzzle";
}) {
  const isGtd = variant === "gtd";
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${idPrefix}-handle`}
            className="text-sm font-semibold"
          >
            X handle
          </label>
          <input
            id={`${idPrefix}-handle`}
            {...(isGtd
              ? FIELDS.submitApplication.xHandle
              : FIELDS.submitPuzzleClaim.xHandle)}
            value={details.handle}
            onChange={(e) => onChange({ handle: e.target.value })}
            placeholder="@yourhandle"
            autoComplete="off"
            className="mt-1.5 w-full rounded-xl border-2 border-[#0a0f1e] bg-white px-4 py-3 text-base font-medium text-[#0d1526] placeholder:text-[#9aa3ba] focus:outline-none focus:ring-2 focus:ring-[#d9232e]"
          />
        </div>
        <div>
          <label
            htmlFor={`${idPrefix}-wallet`}
            className="flex items-center gap-1.5 text-sm font-semibold"
          >
            <Wallet className="h-4 w-4 text-[#d9232e]" aria-hidden="true" />
            Wallet address (EVM)
          </label>
          <input
            id={`${idPrefix}-wallet`}
            {...(isGtd
              ? FIELDS.submitApplication.walletAddress
              : FIELDS.submitPuzzleClaim.walletAddress)}
            value={details.wallet}
            onChange={(e) => onChange({ wallet: e.target.value })}
            placeholder="0x…"
            autoComplete="off"
            spellCheck={false}
            className="mt-1.5 w-full rounded-xl border-2 border-[#0a0f1e] bg-white px-4 py-3 font-mono text-sm font-medium text-[#0d1526] placeholder:text-[#9aa3ba] focus:outline-none focus:ring-2 focus:ring-[#d9232e]"
          />
        </div>
      </div>

      <p className="mt-6 text-sm font-bold">Link your bullish comments</p>
      <p className="mt-1.5 text-xs leading-relaxed text-[#5a6480]">
        Open each of your comments on X, tap <strong>Share → Copy link</strong>,
        and paste the link here so the team can verify your replies.
      </p>
      <div className="mt-3 grid gap-4">
        <div>
          <label
            htmlFor={`${idPrefix}-project-reply`}
            className="flex items-center gap-1.5 text-sm font-semibold"
          >
            <Link2 className="h-4 w-4 text-[#d9232e]" aria-hidden="true" />
            Reply link — project post (@Kitsune_Capital)
          </label>
          <input
            id={`${idPrefix}-project-reply`}
            {...FIELDS.submitApplication.projectReplyUrl}
            {...FIELDS.submitPuzzleClaim.projectReplyUrl}
            type="url"
            value={details.projectReplyUrl}
            onChange={(e) => onChange({ projectReplyUrl: e.target.value })}
            placeholder="https://x.com/yourhandle/status/…"
            autoComplete="off"
            spellCheck={false}
            className="mt-1.5 w-full rounded-xl border-2 border-[#0a0f1e] bg-white px-4 py-3 text-sm font-medium text-[#0d1526] placeholder:text-[#9aa3ba] focus:outline-none focus:ring-2 focus:ring-[#d9232e]"
          />
        </div>
        <div>
          <label
            htmlFor={`${idPrefix}-owner-reply`}
            className="flex items-center gap-1.5 text-sm font-semibold"
          >
            <Link2 className="h-4 w-4 text-[#d9232e]" aria-hidden="true" />
            Reply link — owner post (@platform_360)
          </label>
          <input
            id={`${idPrefix}-owner-reply`}
            {...FIELDS.submitApplication.ownerReplyUrl}
            {...FIELDS.submitPuzzleClaim.ownerReplyUrl}
            type="url"
            value={details.ownerReplyUrl}
            onChange={(e) => onChange({ ownerReplyUrl: e.target.value })}
            placeholder="https://x.com/yourhandle/status/…"
            autoComplete="off"
            spellCheck={false}
            className="mt-1.5 w-full rounded-xl border-2 border-[#0a0f1e] bg-white px-4 py-3 text-sm font-medium text-[#0d1526] placeholder:text-[#9aa3ba] focus:outline-none focus:ring-2 focus:ring-[#d9232e]"
          />
        </div>
      </div>
    </>
  );
}

function validateClaimDetails(details: ClaimDetails): string | null {
  if (!details.handle.trim()) {
    return "Enter your X handle so the team can verify your tasks.";
  }
  if (!/^0x[a-fA-F0-9]{40}$/.test(details.wallet.trim())) {
    return "That wallet address doesn't look right — enter a valid EVM address starting with 0x (42 characters).";
  }
  if (!REPLY_URL_PATTERN.test(details.projectReplyUrl.trim())) {
    return "Paste the link to your reply on the project post — open your comment on X, tap Share → Copy link, and paste it in the reply-link fields.";
  }
  if (!REPLY_URL_PATTERN.test(details.ownerReplyUrl.trim())) {
    return "Paste the link to your reply on the owner post — open your comment on X, tap Share → Copy link, and paste it in the reply-link fields.";
  }
  return null;
}

function FormError({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="mt-4 rounded-xl border-2 border-[#d9232e] bg-[#fdecec] px-4 py-3 text-sm font-semibold text-[#a1121c]"
    >
      {message}
    </p>
  );
}

function PausedCard({ what }: { what: string }) {
  return (
    <div className="rounded-2xl bg-[#f4ecd8] px-5 py-6 text-center text-[#0d1526]">
      <span className="comic-frame-sm inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#f2b234]">
        <PauseCircle className="h-8 w-8 text-[#0d1526]" aria-hidden="true" />
      </span>
      <h3 className="font-display mt-4 text-2xl">PAUSED FOR NOW</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#3d4763]">
        {what} are paused right now. Follow{" "}
        <a
          href={PROJECT_PROFILE}
          target="_blank"
          rel="noreferrer"
          className="font-bold text-[#d9232e] underline"
        >
          @Kitsune_Capital
        </a>{" "}
        on X — the reopen will be announced there first.
      </p>
    </div>
  );
}

/* ---------------- GTD application form ---------------- */

function GtdSection({ config }: { config: PublicConfig }) {
  const queryClient = useQueryClient();
  const tasks = config.tasks;
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [details, setDetails] = useState<ClaimDetails>({
    handle: "",
    wallet: "",
    projectReplyUrl: "",
    ownerReplyUrl: "",
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState<{ total: number } | null>(null);

  const doneCount = tasks.filter((t) => checked[t.key]).length;
  const allDone = tasks.length > 0 && doneCount === tasks.length;

  const submit = useMutation({
    mutationFn: async () =>
      await api.submitApplication({
        xHandle: details.handle.trim(),
        walletAddress: details.wallet.trim(),
        tasksDone: tasks.filter((t) => checked[t.key]).map((t) => t.key),
        projectReplyUrl: details.projectReplyUrl.trim(),
        ownerReplyUrl: details.ownerReplyUrl.trim(),
      }),
    onSuccess: (res) => {
      setDone({ total: res.totalApplications });
      void queryClient.invalidateQueries({ queryKey: ["public-config"] });
    },
    onError: (err) => {
      setFormError(
        err instanceof Error
          ? err.message
          : "Something went wrong — please try again.",
      );
    },
  });

  function handleSubmit() {
    setFormError(null);
    if (!allDone) {
      setFormError(
        `Almost there — ${tasks.length - doneCount} task${tasks.length - doneCount === 1 ? "" : "s"} still unchecked. Finish every X task, then tick its box.`,
      );
      return;
    }
    const detailError = validateClaimDetails(details);
    if (detailError) {
      setFormError(detailError);
      return;
    }
    submit.mutate();
  }

  return (
    <section id="apply" className="relative overflow-hidden py-16 sm:py-20">
      <div
        aria-hidden="true"
        className="absolute left-1/2 top-1/3 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-[#f2b234] opacity-60 blur-[150px]"
        style={{ animation: "glowPulse 6s ease-in-out infinite" }}
      />
      <div className="relative mx-auto max-w-3xl px-4">
        <Reveal>
          <div className="text-center">
            <p className="text-sm font-bold uppercase tracking-[0.24em] text-[#f2b234]">
              Guaranteed mint spots
            </p>
            <h2 className="font-display mt-2 text-4xl leading-tight sm:text-5xl">
              APPLY FOR <span className="text-[#d9232e]">GTD</span>
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-[#a8b2c8]">
              GTD means your mint is guaranteed — no gas wars, no luck. Do the
              quick X tasks, drop your wallet and the links to your bullish
              comments, and you're in line.
            </p>
            <p className="mt-4 inline-flex items-center gap-2 rounded-full border-2 border-[#2a3a5f] bg-[#131f3a] px-4 py-2 text-sm font-bold text-[#f4ecd8]">
              <Users className="h-4 w-4 text-[#19b8c4]" aria-hidden="true" />
              {config.totalApplications > 0
                ? `${config.totalApplications.toLocaleString()} application${config.totalApplications === 1 ? "" : "s"} submitted so far`
                : "Applications are open — be one of the first in"}
            </p>
          </div>
        </Reveal>

        <Reveal delay={120}>
          <div className="comic-frame mt-9 rounded-3xl bg-[#f4ecd8] p-5 text-[#0d1526] sm:p-8">
            {!config.gtdOpen ? (
              <PausedCard what="GTD applications" />
            ) : done ? (
              <div className="py-6 text-center">
                <span className="comic-frame-sm inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#19b8c4]">
                  <BadgeCheck className="h-8 w-8 text-white" aria-hidden="true" />
                </span>
                <h3 className="font-display mt-4 text-2xl">
                  APPLICATION IN!
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#3d4763]">
                  You're application{" "}
                  <strong>#{done.total.toLocaleString()}</strong> in the GTD
                  queue. The team will verify your X tasks, and confirmed
                  spots will be announced on{" "}
                  <a
                    href={PROJECT_PROFILE}
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold text-[#d9232e] underline"
                  >
                    @Kitsune_Capital
                  </a>
                  . Keep your notifications on — and stay bullish.
                </p>
                <a
                  href="#foxes"
                  className="comic-frame-sm mt-5 inline-flex items-center gap-2 rounded-full bg-[#0d1526] px-6 py-3 text-sm font-bold text-[#f4ecd8] transition hover:bg-[#131f3a]"
                >
                  Browse the foxes while you wait <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between text-sm font-bold">
                  <span>
                    Step 1 — Complete the X tasks ({doneCount}/{tasks.length})
                  </span>
                  <span className="text-[#d9232e]">
                    {tasks.length
                      ? Math.round((doneCount / tasks.length) * 100)
                      : 0}
                    %
                  </span>
                </div>
                <div className="mt-2 h-3.5 overflow-hidden rounded-full border-2 border-[#0a0f1e] bg-white">
                  <div
                    className="h-full bg-[#d9232e] transition-all duration-500"
                    style={{
                      width: `${tasks.length ? (doneCount / tasks.length) * 100 : 0}%`,
                    }}
                  />
                </div>

                <div className="mt-5">
                  <TaskChecklist
                    tasks={tasks}
                    checked={checked}
                    onToggle={(key, value) =>
                      setChecked((prev) => ({ ...prev, [key]: value }))
                    }
                  />
                </div>

                <p className="mt-7 text-sm font-bold">
                  Step 2 — Your details &amp; reply links
                </p>
                <div className="mt-3">
                  <ClaimDetailsFields
                    details={details}
                    onChange={(patch) =>
                      setDetails((prev) => ({ ...prev, ...patch }))
                    }
                    idPrefix="gtd"
                    variant="gtd"
                  />
                </div>

                {formError ? <FormError message={formError} /> : null}

                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={submit.isPending}
                  className="comic-frame mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#d9232e] px-7 py-4 text-base font-bold text-white transition hover:bg-[#b91c26] disabled:cursor-wait disabled:opacity-70"
                >
                  {submit.isPending ? (
                    "Submitting…"
                  ) : (
                    <>
                      <Check className="h-5 w-5" aria-hidden="true" />
                      Submit GTD application
                    </>
                  )}
                </button>
                <p className="mt-3 text-center text-xs text-[#5a6480]">
                  One application per wallet. Submitting a wallet does not
                  connect it or move any funds.
                </p>
              </>
            )}
          </div>
        </Reveal>

        <Reveal delay={150}>
          <div className="mt-10 flex flex-col items-center gap-3 text-center">
            <Rocket className="h-8 w-8 text-[#f2b234]" aria-hidden="true" />
            <p className="max-w-md text-sm leading-relaxed text-[#a8b2c8]">
              Mint price and date drop on X first. Follow{" "}
              <a
                href={PROJECT_PROFILE}
                target="_blank"
                rel="noreferrer"
                className="font-bold text-[#f4ecd8] underline decoration-[#d9232e] decoration-2"
              >
                @Kitsune_Capital
              </a>{" "}
              so you don't miss the announcement.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------------- Puzzle GTD section ---------------- */

type PuzzleState = {
  answer: string;
  status: "idle" | "checking" | "correct" | "wrong";
  showHint: boolean;
};

function PuzzleSection({ config }: { config: PublicConfig }) {
  const queryClient = useQueryClient();
  const puzzles = config.puzzles;
  const tasks = config.tasks;
  const spotsFull = config.puzzleSpotsLeft <= 0;

  const [states, setStates] = useState<Record<number, PuzzleState>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [details, setDetails] = useState<ClaimDetails>({
    handle: "",
    wallet: "",
    projectReplyUrl: "",
    ownerReplyUrl: "",
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [claimed, setClaimed] = useState<{ spotsLeft: number } | null>(null);

  const solvedCount = puzzles.filter(
    (p) => states[p.id]?.status === "correct",
  ).length;
  const allSolved = puzzles.length > 0 && solvedCount === puzzles.length;
  const tasksDoneCount = tasks.filter((t) => checked[t.key]).length;
  const allTasksDone = tasks.length > 0 && tasksDoneCount === tasks.length;

  const check = useMutation({
    mutationFn: async (args: { puzzleId: number; answer: string }) =>
      await api.checkPuzzleAnswer(args),
    onMutate: (args) => {
      setStates((prev) => ({
        ...prev,
        [args.puzzleId]: {
          answer: prev[args.puzzleId]?.answer ?? args.answer,
          status: "checking",
          showHint: prev[args.puzzleId]?.showHint ?? false,
        },
      }));
    },
    onSuccess: (res, args) => {
      setStates((prev) => ({
        ...prev,
        [args.puzzleId]: {
          answer: prev[args.puzzleId]?.answer ?? args.answer,
          status: res.correct ? "correct" : "wrong",
          showHint: prev[args.puzzleId]?.showHint ?? false,
        },
      }));
    },
    onError: (_err, args) => {
      setStates((prev) => ({
        ...prev,
        [args.puzzleId]: {
          answer: prev[args.puzzleId]?.answer ?? args.answer,
          status: "wrong",
          showHint: prev[args.puzzleId]?.showHint ?? false,
        },
      }));
    },
  });

  function stateFor(id: number): PuzzleState {
    return states[id] ?? { answer: "", status: "idle", showHint: false };
  }

  function setAnswer(id: number, value: string) {
    setStates((prev) => ({
      ...prev,
      [id]: {
        answer: value,
        status: prev[id]?.status === "correct" ? "correct" : "idle",
        showHint: prev[id]?.showHint ?? false,
      },
    }));
  }

  const claim = useMutation({
    mutationFn: async () =>
      await api.submitPuzzleClaim({
        xHandle: details.handle.trim(),
        walletAddress: details.wallet.trim(),
        tasksDone: tasks.filter((t) => checked[t.key]).map((t) => t.key),
        projectReplyUrl: details.projectReplyUrl.trim(),
        ownerReplyUrl: details.ownerReplyUrl.trim(),
        answers: puzzles.map((p) => ({
          puzzleId: p.id,
          answer: stateFor(p.id).answer.trim(),
        })),
      }),
    onSuccess: (res) => {
      setClaimed({ spotsLeft: res.spotsLeft });
      void queryClient.invalidateQueries({ queryKey: ["public-config"] });
    },
    onError: (err) => {
      setFormError(
        err instanceof Error
          ? err.message
          : "Something went wrong — please try again.",
      );
    },
  });

  function handleClaim() {
    setFormError(null);
    if (!allSolved) {
      setFormError(
        "Solve every puzzle first — the claim unlocks when all answers check out.",
      );
      return;
    }
    if (!allTasksDone) {
      setFormError(
        `Almost there — ${tasks.length - tasksDoneCount} X task${tasks.length - tasksDoneCount === 1 ? "" : "s"} still unchecked. Puzzle solvers claim their spot with the same tasks as everyone else.`,
      );
      return;
    }
    const detailError = validateClaimDetails(details);
    if (detailError) {
      setFormError(detailError);
      return;
    }
    claim.mutate();
  }

  const claimedPct =
    config.puzzleSpotLimit > 0
      ? Math.min(
          100,
          Math.round((config.puzzleClaims / config.puzzleSpotLimit) * 100),
        )
      : 0;

  return (
    <section id="puzzle" className="relative overflow-hidden py-16 sm:py-20">
      <div
        aria-hidden="true"
        className="absolute right-[-120px] top-16 h-[380px] w-[380px] rounded-full bg-[#19b8c4] opacity-50 blur-[140px]"
        style={{ animation: "glowPulse 7s ease-in-out infinite" }}
      />
      <div className="relative mx-auto max-w-3xl px-4">
        <Reveal>
          <div className="text-center">
            <p className="flex items-center justify-center gap-2 text-sm font-bold uppercase tracking-[0.24em] text-[#f2b234]">
              <Brain className="h-4 w-4" aria-hidden="true" />
              The puzzle vault
            </p>
            <h2 className="font-display mt-2 text-4xl leading-tight sm:text-5xl">
              FIRST {config.puzzleSpotLimit} SOLVERS GO{" "}
              <span className="text-[#f2b234]">STRAIGHT TO GTD</span>
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-[#a8b2c8]">
              No queue, no raffle. Solve every puzzle below — medium-hard, and
              the fox checks answers strictly — then finish the same X tasks
              and claim your spot. The first {config.puzzleSpotLimit} solvers
              to claim are added directly to the GTD mint list.
            </p>

            {/* Spot meter */}
            <div className="mx-auto mt-6 max-w-md rounded-2xl border-2 border-[#2a3a5f] bg-[#131f3a] px-5 py-4">
              <div className="flex items-center justify-between text-sm font-bold">
                <span className="flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-[#f2b234]" aria-hidden="true" />
                  {config.puzzleClaims.toLocaleString()} /{" "}
                  {config.puzzleSpotLimit.toLocaleString()} spots claimed
                </span>
                <span className="text-[#19b8c4]">
                  {spotsFull
                    ? "Sold out"
                    : `${config.puzzleSpotsLeft.toLocaleString()} left`}
                </span>
              </div>
              <div className="mt-2.5 h-3.5 overflow-hidden rounded-full border-2 border-[#0a0f1e] bg-[#0d1526]">
                <div
                  className="h-full bg-[#f2b234] transition-all duration-700"
                  style={{ width: `${claimedPct}%` }}
                />
              </div>
            </div>
          </div>
        </Reveal>

        <Reveal delay={120}>
          <div className="comic-frame mt-9 rounded-3xl bg-[#131f3a] p-5 sm:p-8">
            {!config.puzzleOpen ? (
              <div className="text-[#f4ecd8]">
                <PausedCard what="Puzzle GTD claims" />
              </div>
            ) : claimed ? (
              <div className="py-6 text-center text-[#f4ecd8]">
                <span className="comic-frame-sm inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#f2b234]">
                  <Trophy className="h-8 w-8 text-[#0d1526]" aria-hidden="true" />
                </span>
                <h3 className="font-display mt-4 text-2xl">
                  SPOT CLAIMED — YOU'RE IN!
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#a8b2c8]">
                  Your brain just earned a guaranteed mint. Your wallet is on
                  the direct GTD list — no further application needed.{" "}
                  {claimed.spotsLeft > 0
                    ? `${claimed.spotsLeft.toLocaleString()} puzzle spots remain for the foxes still solving.`
                    : "You grabbed one of the last puzzle spots."}{" "}
                  Watch{" "}
                  <a
                    href={PROJECT_PROFILE}
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold text-[#f2b234] underline"
                  >
                    @Kitsune_Capital
                  </a>{" "}
                  for the mint announcement.
                </p>
              </div>
            ) : spotsFull ? (
              <div className="py-6 text-center text-[#f4ecd8]">
                <span className="comic-frame-sm inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#d9232e]">
                  <Lock className="h-8 w-8 text-white" aria-hidden="true" />
                </span>
                <h3 className="font-display mt-4 text-2xl">
                  ALL {config.puzzleSpotLimit} SPOTS CLAIMED
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#a8b2c8]">
                  The fastest {config.puzzleSpotLimit} foxes filled the puzzle
                  vault. The regular GTD application below is still open —
                  your brain work isn't wasted.
                </p>
                <a
                  href="#apply"
                  className="comic-frame-sm mt-5 inline-flex items-center gap-2 rounded-full bg-[#d9232e] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#b91c26]"
                >
                  Apply for GTD instead <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between text-sm font-bold text-[#f4ecd8]">
                  <span>
                    Step 1 — Solve the puzzles ({solvedCount}/{puzzles.length})
                  </span>
                  <span className="flex items-center gap-1.5 text-[#f2b234]">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    Strict checking
                  </span>
                </div>
                <div className="mt-2 h-3.5 overflow-hidden rounded-full border-2 border-[#0a0f1e] bg-[#0d1526]">
                  <div
                    className="h-full bg-[#f2b234] transition-all duration-500"
                    style={{
                      width: `${puzzles.length ? (solvedCount / puzzles.length) * 100 : 0}%`,
                    }}
                  />
                </div>

                <div className="mt-5 space-y-4">
                  {puzzles.map((puzzle, i) => {
                    const st = stateFor(puzzle.id);
                    const solved = st.status === "correct";
                    return (
                      <div
                        key={puzzle.id}
                        className={`rounded-2xl border-2 p-4 transition ${
                          solved
                            ? "border-[#0a0f1e] bg-[#14532d]"
                            : "border-[#0a0f1e] bg-[#0d1526]"
                        }`}
                      >
                        <p className="flex items-start gap-2.5 text-sm font-semibold leading-relaxed text-[#f4ecd8]">
                          <span
                            className={`comic-frame-sm flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                              solved
                                ? "bg-[#19b8c4] text-[#0d1526]"
                                : "bg-[#f2b234] text-[#0d1526]"
                            }`}
                          >
                            {solved ? (
                              <Check className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              i + 1
                            )}
                          </span>
                          {puzzle.prompt}
                        </p>
                        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                          <label
                            htmlFor={`puzzle-answer-${puzzle.id}`}
                            className="sr-only"
                          >
                            Your answer to puzzle {i + 1}
                          </label>
                          <input
                            id={`puzzle-answer-${puzzle.id}`}
                            {...FIELDS.checkPuzzleAnswer.answer}
                            value={st.answer}
                            disabled={solved}
                            onChange={(e) => setAnswer(puzzle.id, e.target.value)}
                            onKeyDown={(e) => {
                              if (
                                e.key === "Enter" &&
                                !solved &&
                                st.answer.trim()
                              ) {
                                check.mutate({
                                  puzzleId: puzzle.id,
                                  answer: st.answer.trim(),
                                });
                              }
                            }}
                            placeholder={
                              solved ? "Solved!" : "Type your answer…"
                            }
                            autoComplete="off"
                            spellCheck={false}
                            className="w-full flex-1 rounded-xl border-2 border-[#0a0f1e] bg-white px-4 py-2.5 text-sm font-medium text-[#0d1526] placeholder:text-[#9aa3ba] focus:outline-none focus:ring-2 focus:ring-[#f2b234] disabled:bg-[#dff5ec]"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={
                                solved ||
                                st.status === "checking" ||
                                !st.answer.trim()
                              }
                              onClick={() =>
                                check.mutate({
                                  puzzleId: puzzle.id,
                                  answer: st.answer.trim(),
                                })
                              }
                              className="comic-frame-sm flex-1 rounded-full bg-[#f2b234] px-4 py-2.5 text-sm font-bold text-[#0d1526] transition hover:bg-[#ffc94d] disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
                            >
                              {solved
                                ? "Solved"
                                : st.status === "checking"
                                  ? "Checking…"
                                  : "Check answer"}
                            </button>
                            {puzzle.hint ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setStates((prev) => ({
                                    ...prev,
                                    [puzzle.id]: {
                                      ...stateFor(puzzle.id),
                                      showHint: !stateFor(puzzle.id).showHint,
                                    },
                                  }))
                                }
                                aria-expanded={st.showHint}
                                className="comic-frame-sm flex items-center gap-1 rounded-full bg-[#131f3a] px-3.5 py-2.5 text-sm font-bold text-[#f4ecd8] transition hover:bg-[#1b2a4d]"
                              >
                                <Lightbulb className="h-4 w-4 text-[#f2b234]" aria-hidden="true" />
                                Hint
                              </button>
                            ) : null}
                          </div>
                        </div>
                        {st.status === "wrong" ? (
                          <p role="alert" className="mt-2 text-sm font-semibold text-[#fda4af]">
                            Not quite — the fox is strict. Recheck your working
                            and try again.
                          </p>
                        ) : null}
                        {st.showHint && puzzle.hint ? (
                          <p className="mt-2 rounded-xl bg-[#131f3a] px-3.5 py-2.5 text-sm leading-relaxed text-[#a8b2c8]">
                            <span className="font-bold text-[#f2b234]">Hint: </span>
                            {puzzle.hint}
                          </p>
                        ) : null}
                      </div>
                    );
                  })}
                </div>

                {allSolved ? (
                  <div className="mt-7 rounded-2xl border-2 border-[#0a0f1e] bg-[#f4ecd8] p-5 text-[#0d1526] sm:p-6">
                    <p className="flex items-center gap-2 text-base font-bold">
                      <BadgeCheck className="h-5 w-5 text-[#0f766e]" aria-hidden="true" />
                      Every puzzle solved — now claim your spot
                    </p>
                    <p className="mt-4 text-sm font-bold">
                      Step 2 — Complete the X tasks ({tasksDoneCount}/
                      {tasks.length})
                    </p>
                    <div className="mt-3">
                      <TaskChecklist
                        tasks={tasks}
                        checked={checked}
                        onToggle={(key, value) =>
                          setChecked((prev) => ({ ...prev, [key]: value }))
                        }
                      />
                    </div>
                    <p className="mt-6 text-sm font-bold">
                      Step 3 — Your details &amp; reply links
                    </p>
                    <div className="mt-3">
                      <ClaimDetailsFields
                        details={details}
                        onChange={(patch) =>
                          setDetails((prev) => ({ ...prev, ...patch }))
                        }
                        idPrefix="puzzle"
                        variant="puzzle"
                      />
                    </div>
                    {formError ? <FormError message={formError} /> : null}
                    <button
                      type="button"
                      onClick={handleClaim}
                      disabled={claim.isPending}
                      className="comic-frame mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#d9232e] px-7 py-4 text-base font-bold text-white transition hover:bg-[#b91c26] disabled:cursor-wait disabled:opacity-70"
                    >
                      {claim.isPending ? (
                        "Claiming…"
                      ) : (
                        <>
                          <Trophy className="h-5 w-5" aria-hidden="true" />
                          Claim my direct GTD spot
                        </>
                      )}
                    </button>
                    <p className="mt-3 text-center text-xs text-[#5a6480]">
                      One puzzle claim per wallet. Your answers are re-checked
                      by the server when you claim — strictly.
                    </p>
                  </div>
                ) : (
                  <p className="mt-5 flex items-center gap-2 text-sm font-semibold text-[#a8b2c8]">
                    <Lock className="h-4 w-4 text-[#f2b234]" aria-hidden="true" />
                    The claim form unlocks when every puzzle checks out — then
                    finish the X tasks to take your spot.
                  </p>
                )}
              </>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
