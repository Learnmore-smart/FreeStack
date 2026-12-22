import React, { useMemo, useState } from 'react';
import { Award, Check, Copy, Home, Layers, Send } from 'lucide-react';
import { BADGE_OPTIONS } from '../lib/seo/seoHubs';
import { SEO_COLLECTIONS } from '../lib/seo/collections';
import { buildDynamicBadgeUrl } from '../lib/seo/badgeIndex';

interface BadgePageProps {
  onNavigate: (path: string) => void;
}

const ORIGIN = 'https://thefreestack.com';

export function BadgePage({ onNavigate }: BadgePageProps) {
  const [selectedId, setSelectedId] = useState<'listed' | 'verified' | 'no-card'>('listed');
  const [offerSlug, setOfferSlug] = useState('');
  const [copiedKey, setCopiedKey] = useState<'md' | 'html' | null>(null);

  const selectedBadge = useMemo(
    () => BADGE_OPTIONS.find((b) => b.id === selectedId) ?? BADGE_OPTIONS[0],
    [selectedId]
  );

  const cleanSlug = offerSlug
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\/[^/]+\/offer\//, '')
    .replace(/^\/?offer\//, '')
    .replace(/[^a-z0-9-]/g, '');

  const targetUrl = cleanSlug ? `${ORIGIN}/offer/${cleanSlug}` : `${ORIGIN}/`;
  const badgeUrl = cleanSlug ? `${ORIGIN}/badge/${cleanSlug}.svg` : `${ORIGIN}${selectedBadge.svgPath}`;
  const activeAlt = cleanSlug ? `${cleanSlug} — FreeStack status` : selectedBadge.alt;

  const markdownSnippet = `[![${activeAlt}](${badgeUrl})](${targetUrl})`;
  const htmlSnippet = cleanSlug
    ? `<a href="${targetUrl}" target="_blank" rel="noopener noreferrer"><img src="${badgeUrl}" alt="${activeAlt}" /></a>`
    : `<a href="${targetUrl}" target="_blank" rel="noopener noreferrer"><img src="${badgeUrl}" alt="${selectedBadge.alt}" width="${selectedBadge.width}" height="${selectedBadge.height}" /></a>`;

  const copySnippet = async (kind: 'md' | 'html', value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(kind);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  const go = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="max-w-[1360px] mx-auto px-3 sm:px-6 lg:px-8 pt-2 sm:pt-5 pb-8 sm:pb-12 flex flex-col gap-4 sm:gap-8">
      <section className="bg-sunshine-yellow rounded-[16px] sm:rounded-[26px] p-3.5 sm:p-7 md:p-9">
        <div className="flex flex-col gap-2 sm:gap-3 max-w-3xl">
          <a
            href="/"
            onClick={(e) => go(e, '/')}
            className="inline-flex items-center gap-1.5 self-start bg-paper text-midnight-mouth font-[var(--font-wallop)] font-semibold text-[11.5px] sm:text-[13px] rounded-full px-2.5 sm:px-3.5 py-1 sm:py-1.5 min-h-[28px] sm:min-h-[32px] spring-pill"
          >
            <Home className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
            <span>Home</span>
          </a>
          <h1 className="font-[var(--font-wallop)] font-extrabold text-[22px] sm:text-[38px] lg:text-[46px] leading-[1.06] sm:leading-[1.04] tracking-[-0.03em] text-midnight-mouth">
            Embed a FreeStack badge
          </h1>
          <p className="font-[var(--font-inter)] text-[12.5px] sm:text-[15.5px] leading-[1.45] sm:leading-[1.5] text-ink max-w-2xl">
            Add a lightweight, fast-loading FreeStack SVG badge to your GitHub README, documentation site, or landing page to show developers your free tier is transparent and source-cited.
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
        <div className="lg:col-span-5 flex flex-col gap-3">
          <h2 className="font-[var(--font-wallop)] font-extrabold text-[17px] sm:text-[22px] text-midnight-mouth">
            1. Choose a badge style
          </h2>
          {BADGE_OPTIONS.map((option) => {
            const active = option.id === selectedId;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setSelectedId(option.id)}
                className={`text-left rounded-[16px] sm:rounded-[20px] p-3.5 sm:p-5 flex flex-col gap-2.5 cursor-pointer transition-all border-2 ${
                  active
                    ? 'bg-paper border-midnight-mouth shadow-sm'
                    : 'bg-daylight border-transparent hover:border-midnight-mouth/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-[var(--font-wallop)] font-bold text-[14px] sm:text-[16px] text-midnight-mouth">
                    {option.label}
                  </span>
                  <Award className="w-4 h-4 text-midnight-mouth/70 shrink-0" aria-hidden="true" />
                </div>
                <img
                  src={option.svgPath}
                  alt={option.alt}
                  width={option.width}
                  height={option.height}
                  className="h-6 w-auto self-start"
                />
                <p className="font-[var(--font-inter)] text-[12px] sm:text-[13px] leading-[1.45] text-ink/80">
                  {option.description}
                </p>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-7 bg-daylight rounded-[16px] sm:rounded-[24px] p-4 sm:p-6 md:p-7 flex flex-col gap-4 sm:gap-5">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="badge-offer-slug"
              className="font-[var(--font-wallop)] font-extrabold text-[17px] sm:text-[22px] text-midnight-mouth"
            >
              2. Link to your listing (enables live status SVG)
            </label>
            <p className="font-[var(--font-inter)] text-[12.5px] sm:text-[13.5px] text-ink/80">
              Enter your FreeStack offer slug (for example <code className="font-mono bg-paper px-1.5 py-0.5 rounded">supabase-free-plan</code>) to switch to a live <code className="font-mono bg-paper px-1.5 py-0.5 rounded">/badge/&lt;slug&gt;.svg</code> badge showing your verified month and card rule.
            </p>
            <input
              id="badge-offer-slug"
              type="text"
              value={offerSlug}
              onChange={(e) => setOfferSlug(e.target.value)}
              placeholder="e.g. supabase-free-plan"
              className="mt-1 w-full bg-paper text-midnight-mouth placeholder:text-ink/50 font-[var(--font-inter)] text-[13.5px] sm:text-[14.5px] rounded-[12px] px-3.5 py-2.5 border border-midnight-mouth/20 focus-visible:outline-2 focus-visible:outline-midnight-mouth"
            />
          </div>

          <div className="bg-paper rounded-[14px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-col gap-1">
              <span className="font-[var(--font-wallop)] font-bold text-[12px] uppercase tracking-wide text-ink/70">
                {cleanSlug ? 'Live dynamic badge URL' : 'Static preview'}
              </span>
              <img
                src={cleanSlug ? `/badge/${cleanSlug}.svg` : selectedBadge.svgPath}
                alt={activeAlt}
                className="h-6 w-auto self-start"
              />
            </div>
            <span className="font-mono text-[11.5px] sm:text-[12px] text-ink/75 break-all">
              Links to: {targetUrl}
            </span>
          </div>

          <div className="flex flex-col gap-3">
            <div className="bg-paper rounded-[14px] p-3.5 sm:p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-[var(--font-wallop)] font-bold text-[13px] text-midnight-mouth">
                  Markdown (GitHub README)
                </span>
                <button
                  type="button"
                  onClick={() => copySnippet('md', markdownSnippet)}
                  className="inline-flex items-center gap-1.5 bg-midnight-mouth text-daylight font-[var(--font-wallop)] font-semibold text-[12px] rounded-full px-3 py-1.5 cursor-pointer spring-pill"
                >
                  {copiedKey === 'md' ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy Markdown</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="font-mono text-[11.5px] sm:text-[12px] text-ink bg-daylight/70 rounded-[10px] p-3 overflow-x-auto whitespace-pre-wrap break-all">
                {markdownSnippet}
              </pre>
            </div>

            <div className="bg-paper rounded-[14px] p-3.5 sm:p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-[var(--font-wallop)] font-bold text-[13px] text-midnight-mouth">
                  HTML (Websites &amp; Docs)
                </span>
                <button
                  type="button"
                  onClick={() => copySnippet('html', htmlSnippet)}
                  className="inline-flex items-center gap-1.5 bg-midnight-mouth text-daylight font-[var(--font-wallop)] font-semibold text-[12px] rounded-full px-3 py-1.5 cursor-pointer spring-pill"
                >
                  {copiedKey === 'html' ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy HTML</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="font-mono text-[11.5px] sm:text-[12px] text-ink bg-daylight/70 rounded-[10px] p-3 overflow-x-auto whitespace-pre-wrap break-all">
                {htmlSnippet}
              </pre>
            </div>
          </div>

          <div className="pt-1 flex flex-wrap items-center gap-2.5">
            <a
              href="/submit"
              onClick={(e) => go(e, '/submit')}
              className="inline-flex items-center gap-1.5 bg-midnight-mouth text-daylight font-[var(--font-wallop)] font-semibold text-[13px] rounded-full px-4 py-2 spring-pill"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Not listed yet? Submit your tool</span>
            </a>
          </div>
        </div>
      </section>

      {/* Collection badge picker */}
      <section className="bg-daylight rounded-[16px] sm:rounded-[24px] p-3.5 sm:p-7 border border-midnight-mouth/8 flex flex-col gap-3 sm:gap-4">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 sm:w-5 sm:h-5 text-midnight-mouth shrink-0" aria-hidden="true" />
          <h2 className="font-[var(--font-wallop)] font-extrabold text-[17px] sm:text-[22px] text-midnight-mouth">
            3. Pick a collection badge
          </h2>
        </div>
        <p className="font-[var(--font-inter)] text-[12.5px] sm:text-[13.5px] text-ink/80">
          Embed a live badge for a whole curated collection. The badge shows how many of its
          listings are verified and updates from the build-time index.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
          {SEO_COLLECTIONS.map((col) => {
            const badgeUrl = buildDynamicBadgeUrl(`collection/${col.slug}`, ORIGIN);
            const targetUrl = `${ORIGIN}/collections/${encodeURIComponent(col.slug)}`;
            return (
              <a
                key={col.slug}
                href={targetUrl}
                onClick={(e) => go(e, targetUrl)}
                className="bg-paper rounded-[14px] p-3 sm:p-4 flex flex-col gap-2 border border-midnight-mouth/12 hover:border-midnight-mouth/25 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-[var(--font-wallop)] font-bold text-[12.5px] sm:text-[13.5px] text-midnight-mouth">
                    {col.shortLabel}
                  </span>
                  <img
                    src={badgeUrl}
                    alt={`${col.name} collection badge`}
                    className="h-6 w-auto self-start"
                  />
                </div>
                <p className="font-[var(--font-inter)] text-[11px] sm:text-[11.5px] text-ink/65 leading-[1.4] line-clamp-2">
                  {col.description}
                </p>
              </a>
            );
          })}
        </div>
      </section>

      {/* Cite FreeStack */}
      <section className="bg-midnight-mouth rounded-[16px] sm:rounded-[24px] p-3.5 sm:p-7 text-daylight">
        <div className="flex items-center gap-2">
          <Send className="w-4 h-4 sm:w-5 sm:h-5 text-sunshine-yellow shrink-0" aria-hidden="true" />
          <h2 className="font-[var(--font-wallop)] font-extrabold text-[17px] sm:text-[22px] text-daylight">
            Cite FreeStack
          </h2>
        </div>
        <p className="font-[var(--font-inter)] text-[12.5px] sm:text-[13.5px] text-daylight/90 max-w-2xl">
          If you use FreeStack in research, a README, a report, or an article, please cite us so
          other developers can find verified free tiers too.
        </p>
        <div className="mt-3 sm:mt-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="bg-daylight/10 rounded-[12px] p-3 sm:p-4 flex-1 min-w-0">
            <span className="font-[var(--font-wallop)] font-bold text-[11px] sm:text-[11.5px] text-sunshine-yellow uppercase tracking-wider block mb-1">
              Markdown citation
            </span>
            <pre className="font-mono text-[11px] sm:text-[11.5px] text-daylight/80 bg-daylight/20 rounded-[8px] p-2 sm:p-2.5 overflow-x-auto whitespace-pre-wrap break-all">
              {'[The FreeStack](https://thefreestack.com) — a verified, account-free directory of free developer tools, AI APIs, MCP servers, and public APIs with limits and card rules cited to official HTTPS sources.'}
            </pre>
          </div>
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(
                  '[The FreeStack](https://thefreestack.com) — a verified, account-free directory of free developer tools, AI APIs, MCP servers, and public APIs with limits and card rules cited to official HTTPS sources.'
                );
              } catch {
                // Clipboard API unavailable
              }
            }}
            className="bg-sunshine-yellow text-[#101014] font-[var(--font-wallop)] font-semibold text-[12px] sm:text-[12.5px] rounded-full px-4 py-2 sm:px-5 sm:py-2.5 shrink-0 cursor-pointer spring-pill"
          >
            Copy citation
          </button>
        </div>
      </section>
    </div>
  );
}
