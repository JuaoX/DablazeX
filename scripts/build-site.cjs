/* Builds the single-page J. DablazeX site (index.html): hero + catalog + footer.
   Run from the repository root: node scripts/build-site.cjs */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

// Next game goes here: [slug, name, category, description, accentColor]
const GAMES = [];

const lum = hex => { const c = hex.replace('#', ''); return (0.299 * parseInt(c.slice(0, 2), 16) + 0.587 * parseInt(c.slice(2, 4), 16) + 0.114 * parseInt(c.slice(4, 6), 16)) > 140; };
const moonIco = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide-moon h-4 w-4" aria-hidden="true"><path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/></svg>';
const menuIco = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide-menu h-5 w-5" aria-hidden="true"><path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/></svg>';
const gridIco = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4" aria-hidden="true"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>';

function nameHtml(g) {
  if (g.slug === 'live-anything') return `<span class="font-display text-3xl font-medium tracking-[-0.03em]" style="color:var(--app-ink,var(--accent-ink))">Live Anything</span>`;
  return `<span class="font-display text-3xl font-medium tracking-[-0.03em] text-ink-strong">${g.name.slice(0, -1)}<span class="text-(--app-ink,var(--accent-ink))">X</span></span>`;
}
function card(g, i) {
  return `<article data-reveal="true" style="--rd:${(i % 4) * 70}ms" class="group relative flex h-full flex-col bg-bg app-${g.slug}">
    <span aria-hidden="true" class="absolute inset-x-0 top-0 z-10 h-0.5 origin-left scale-x-0 transition-transform duration-300 group-hover:scale-x-100" style="background:var(--app)"></span>
    <div class="flex items-center justify-between gap-4 border-b border-line px-6 py-3">
      <span class="hud-label px-2 py-1 font-bold" style="background:var(--app);color:${lum(g.color) ? '#101014' : '#fff'}">${g.num}</span>
      <p class="hud-label truncate text-faint">${g.cat}</p>
    </div>
    <div class="relative aspect-[16/10] overflow-hidden border-b border-line bg-bg-sunken">
      <img src="/assets/images/apps/${g.slug}/hero.png" alt="${g.name}, ${g.cat}" loading="lazy" decoding="async" class="jd-lineup-img h-full w-full object-cover"/>
    </div>
    <div class="flex flex-1 flex-col px-6 pb-6 md:px-8 md:pb-8">
      <img src="/assets/images/apps/${g.slug}/icon.png" alt="" width="256" height="256" loading="lazy" decoding="async" class="relative -mt-9 h-18 w-18 shrink-0 drop-shadow-[0_6px_14px_rgba(0,0,0,0.28)] transition-transform duration-300 ease-out group-hover:-translate-y-1"/>
      <h3 class="mt-4 leading-none">${nameHtml(g)}</h3>
      <p class="mt-3 leading-relaxed text-muted">${g.desc}</p>
      <div class="mt-6 flex flex-wrap gap-1.5"><span class="jd-badge jd-badge-status">TikTok LIVE</span></div>
    </div>
  </article>`;
}


const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<meta name="theme-color" content="#f2f1ee" media="(prefers-color-scheme: light)"/>
<meta name="theme-color" content="#0b0b0c" media="(prefers-color-scheme: dark)"/>
<title>J. DablazeX</title>
<meta name="description" content="Jogos interativos para o TikTok. Seu público comenta, curte e presenteia. Uma oportunidade de gerar renda sem sair de casa."/>
<link rel="canonical" href="https://jdablazex.pages.dev/"/>
<meta property="og:type" content="website"/>
<meta property="og:site_name" content="J. DablazeX"/>
<meta property="og:title" content="J. DablazeX: Uma nova forma de viver de lives"/>
<meta property="og:description" content="Jogos interativos para o TikTok. Seu público comenta, curte e presenteia. Uma oportunidade de gerar renda sem sair de casa."/>
<meta property="og:url" content="https://jdablazex.pages.dev/"/>
<meta property="og:image" content="https://jdablazex.pages.dev/assets/logo/og-tile.png"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="J. DablazeX: Uma nova forma de viver de lives"/>
<meta name="twitter:description" content="Jogos interativos para o TikTok. Seu público comenta, curte e presenteia. Uma oportunidade de gerar renda sem sair de casa."/>
<meta name="twitter:image" content="https://jdablazex.pages.dev/assets/logo/og-tile.png"/>
<link rel="icon" type="image/png" href="/assets/logo/favicon-64.png"/>
<link rel="apple-touch-icon" href="/assets/logo/apple-touch-icon.png"/>
<link rel="manifest" href="/site.webmanifest"/>
<link rel="stylesheet" href="/assets/css/design-system.css"/>
<link rel="stylesheet" href="/assets/css/jdablazex.css?v=14"/>
<script>document.documentElement.classList.add('js');try{var t=localStorage.getItem('jd-theme');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t);if(matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.setAttribute('data-rm','');}catch(e){}</script>
</head>
<body>
<div class="site-snow-module__MW5R5W__snow" aria-hidden="true" style="--snow-top: 3rem">
  <div class="site-snow-module__MW5R5W__gutter" data-snow-gutter></div>
  <div class="site-snow-module__MW5R5W__gutter" data-snow-gutter></div>
</div>
<nav id="site-nav" class="sticky top-0 left-0 z-50 w-full border-b border-line bg-bg/95 backdrop-blur-sm" aria-label="Principal">
  <div class="flex min-h-12 items-stretch justify-between">
    <div class="flex min-w-0 items-stretch">
      <a class="jd-navlogo flex items-center gap-2.5 border-r border-line px-4 hover:opacity-70 sm:px-5" href="#inicio" aria-label="J. DablazeX: Início"><span class="jd-navlogo-stack" aria-hidden="true"><img class="jd-navbar-mark" src="/assets/logo/jd-navbar-mark.png" alt=""/><img class="themed-logo" src="/assets/logo/jd-navbar-word.png" alt=""/></span></a>
      <nav aria-label="Menu principal" class="hidden min-w-0 items-stretch lg:flex">
        <ul class="flex h-full flex-wrap items-stretch">
          <li class="flex items-stretch"><a href="#inicio" data-spy-link class="jd-navlink group flex h-full items-center px-3 hud-label whitespace-nowrap text-muted hover:text-ink"><span class="flex items-center gap-1.5 px-2 py-1 group-hover:bg-invert-bg group-hover:text-invert-fg">Início</span></a></li>
          <li class="flex items-stretch"><a href="#catalogo" data-spy-link class="jd-navlink group flex h-full items-center px-3 hud-label whitespace-nowrap text-muted hover:text-ink"><span class="flex items-center gap-1.5 px-2 py-1 group-hover:bg-invert-bg group-hover:text-invert-fg">Catálogo de Jogos</span></a></li>
        </ul>
      </nav>
    </div>
    <div class="flex shrink-0 items-stretch">
      <div class="hidden items-stretch md:flex">
        <button type="button" data-theme-toggle aria-label="Alternar tema" class="invert-block flex items-center justify-center text-muted hover:text-invert-fg w-12 border-l border-line"><span data-theme-icon>${moonIco}</span></button>
        <a href="#catalogo" data-cta class="jd-nav-cta inline-flex w-fit items-center justify-center gap-2 rounded-none font-mono font-bold uppercase tracking-[0.12em] whitespace-nowrap duration-150 bg-invert-bg text-invert-fg transition-opacity hover:opacity-80 py-2 h-full border-l border-line px-5">Ver Jogos</a>
      </div>
      <div class="flex items-stretch md:hidden">
        <button type="button" data-theme-toggle aria-label="Alternar tema" class="invert-block flex items-center justify-center text-muted hover:text-invert-fg w-12 border-l border-line"><span data-theme-icon>${moonIco}</span></button>
      </div>
      <div class="flex items-stretch lg:hidden">
        <button type="button" data-mobile-toggle aria-expanded="false" aria-controls="mobile-nav" class="flex w-12 items-center justify-center border-l border-line text-muted hover:bg-invert-bg hover:text-invert-fg"><span class="sr-only">Abrir menu principal</span><span data-menu-icon>${menuIco}</span></button>
      </div>
    </div>
  </div>
  <div id="mobile-nav" hidden>
    <div class="mnav-inner">
      <a class="mnav-row" data-spy-link href="#inicio"><span>Início</span></a>
      <a class="mnav-row" data-spy-link href="#catalogo"><span>Catálogo de Jogos</span></a>
      <a class="mnav-launch" href="#catalogo">Ver Jogos</a>
    </div>
  </div>
</nav>
<main id="main">
  <section id="inicio" class="relative">
    <div class="relative flex flex-col" style="min-height:calc(100svh - 3rem)">
      <div class="jd-hero-stage" data-hero-stage aria-hidden="true">
        <canvas class="jd-hero-canvas" data-hero-canvas></canvas>
        <p data-hero-label class="hud-label pointer-events-none absolute top-1/2 left-1/2 z-10 bg-invert-bg px-2 py-1 font-bold whitespace-nowrap text-invert-fg opacity-0">EM BREVE</p>
      </div>
      <div class="jd-hero pointer-events-none relative z-40 mx-auto flex w-full max-w-[1280px] flex-1 flex-col items-center justify-center px-6 py-36 md:px-10 md:py-10">
        <div data-reveal-group class="relative flex w-full max-w-2xl flex-col items-center text-center">
          <div aria-hidden="true" data-hero-scrim class="absolute" style="inset:-88px -128px;background:radial-gradient(closest-side, color-mix(in srgb, var(--bg) 78%, transparent), transparent);opacity:0"></div>
          <h1 data-reveal="true" class="jd-hero-title relative font-display font-medium text-ink-strong" style="max-width:40rem;margin-inline:auto;text-wrap:balance;--rd:0ms">Uma nova forma<br>de <span class="jd-hl">viver de lives</span></h1>
          <p data-reveal="true" class="jd-hero-desc relative text-lg leading-relaxed text-muted" style="margin-top:20px;max-width:36rem;--rd:80ms">Jogos interativos para o <span class="jd-tiktok-logo" role="img" aria-label="TikTok"><svg viewBox="0 0 1000 291.379" aria-hidden="true" focusable="false"><path fill="#FF004F" d="M191.102,105.182c18.814,13.442,41.862,21.351,66.755,21.351V78.656c-4.711,0.001-9.41-0.49-14.019-1.466 v37.686c-24.891,0-47.936-7.909-66.755-21.35v97.703c0,48.876-39.642,88.495-88.54,88.495c-18.245,0-35.203-5.513-49.29-14.968 c16.078,16.431,38.5,26.624,63.306,26.624c48.901,0,88.545-39.619,88.545-88.497v-97.701H191.102z M208.396,56.88 c-9.615-10.499-15.928-24.067-17.294-39.067v-6.158h-13.285C181.161,30.72,192.567,47.008,208.396,56.88L208.396,56.88z M70.181,227.25c-5.372-7.04-8.275-15.652-8.262-24.507c0-22.354,18.132-40.479,40.502-40.479 c4.169-0.001,8.313,0.637,12.286,1.897v-48.947c-4.643-0.636-9.329-0.906-14.013-0.807v38.098c-3.976-1.26-8.122-1.9-12.292-1.896 c-22.37,0-40.501,18.123-40.501,40.48C47.901,206.897,56.964,220.583,70.181,227.25z"/><path fill="currentColor" d="M177.083,93.525c18.819,13.441,41.864,21.35,66.755,21.35V77.189c-13.894-2.958-26.194-10.215-35.442-20.309 c-15.83-9.873-27.235-26.161-30.579-45.225h-34.896v191.226c-0.079,22.293-18.18,40.344-40.502,40.344 c-13.154,0-24.84-6.267-32.241-15.975c-13.216-6.667-22.279-20.354-22.279-36.16c0-22.355,18.131-40.48,40.501-40.48 c4.286,0,8.417,0.667,12.292,1.896v-38.098c-48.039,0.992-86.674,40.224-86.674,88.474c0,24.086,9.621,45.921,25.236,61.875 c14.087,9.454,31.045,14.968,49.29,14.968c48.899,0,88.54-39.621,88.54-88.496V93.525L177.083,93.525z"/><path fill="#00F2EA" d="M243.838,77.189V66.999c-12.529,0.019-24.812-3.488-35.442-10.12 C217.806,67.176,230.197,74.276,243.838,77.189z M177.817,11.655c-0.319-1.822-0.564-3.656-0.734-5.497V0h-48.182v191.228 c-0.077,22.29-18.177,40.341-40.501,40.341c-6.554,0-12.742-1.555-18.222-4.318c7.401,9.707,19.087,15.973,32.241,15.973 c22.32,0,40.424-18.049,40.502-40.342V11.655H177.817z M100.694,114.408V103.56c-4.026-0.55-8.085-0.826-12.149-0.824 C39.642,102.735,0,142.356,0,191.228c0,30.64,15.58,57.643,39.255,73.527c-15.615-15.953-25.236-37.789-25.236-61.874 C14.019,154.632,52.653,115.4,100.694,114.408z"/><path fill="#FF004F" d="M802.126,239.659c34.989,0,63.354-28.136,63.354-62.84c0-34.703-28.365-62.844-63.354-62.844h-9.545 c34.99,0,63.355,28.14,63.355,62.844s-28.365,62.84-63.355,62.84H802.126z"/><path fill="#00F2EA" d="M791.716,113.975h-9.544c-34.988,0-63.358,28.14-63.358,62.844s28.37,62.84,63.358,62.84h9.544 c-34.993,0-63.358-28.136-63.358-62.84C728.357,142.116,756.723,113.975,791.716,113.975z"/><path fill="currentColor" d="M310.062,85.572v31.853h37.311v121.374h37.326V118.285h30.372l10.414-32.712H310.062z M615.544,85.572v31.853h37.311 v121.374h37.326V118.285h30.371l10.413-32.712H615.544z M432.434,103.648c0-9.981,8.146-18.076,18.21-18.076 c10.073,0,18.228,8.095,18.228,18.076c0,9.982-8.15,18.077-18.228,18.077C440.58,121.72,432.434,113.63,432.434,103.648z M432.434,134.641h36.438v104.158h-36.438V134.641z M484.496,85.572v153.226h36.452v-39.594l11.283-10.339l35.577,50.793h39.05 l-51.207-74.03l45.997-44.768h-44.258l-36.442,36.153V85.572H484.496z M877.623,85.572v153.226h36.457v-39.594l11.278-10.339 l35.587,50.793H1000l-51.207-74.03l45.995-44.768h-44.256l-36.452,36.153V85.572H877.623z"/><path fill="currentColor" d="M792.578,239.659c34.988,0,63.358-28.136,63.358-62.84c0-34.703-28.37-62.844-63.358-62.844h-0.865 c-34.99,0-63.355,28.14-63.355,62.844s28.365,62.84,63.355,62.84H792.578z M761.336,176.819c0-16.881,13.8-30.555,30.817-30.555 c17.005,0,30.804,13.674,30.804,30.555s-13.799,30.563-30.804,30.563C775.136,207.379,761.336,193.7,761.336,176.819z"/></svg></span>. Seu público comenta, curte e presenteia. Uma oportunidade de gerar renda sem sair de casa.</p>
          <div data-reveal="true" class="jd-hero-cta-row pointer-events-auto relative flex w-full justify-center" style="margin-top:32px;--rd:160ms">
            <a href="#catalogo" data-cta class="jd-btn jd-btn-primary jd-hero-cta">${gridIco}Ver Catálogo</a>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section id="catalogo" class="relative">
    <span aria-hidden="true" data-draw-rule="true" class="absolute inset-x-0 top-0 h-px origin-left bg-line"></span>
    <div class="relative mx-auto max-w-[1280px] border-x border-line">
      <span aria-hidden="true" data-draw-tick="true" class="tick tick-half z-[31] -top-[5px] -left-[6px]"></span>
      <span aria-hidden="true" data-draw-tick="true" class="tick tick-half z-[31] -top-[5px] -right-[5px]"></span>
      <div class="jd-eyebrow">
        <div class="jd-eyebrow-inner">
          <p class="hud-label text-muted"><span class="text-faint">01</span><span aria-hidden="true" class="mx-2 text-faint">/</span>Catálogo</p>
          <p class="hud-label hidden text-faint sm:block">1 jogo</p>
        </div>
      </div>
      <div class="jd-game-wrap">
        <div class="jd-game-grid">
          <article class="jd-game-card plan-basic" data-reveal="true">
            <div class="jd-game-media"><img src="/assets/images/games/seca-mar.png" alt="Seca Mar" width="512" height="512" loading="lazy" decoding="async"/></div>
            <div class="jd-game-body">
              <h3 class="jd-game-title">Seca Mar</h3>
              <p class="jd-game-desc">Diversão ao vivo para suas lives.</p>
              <p class="jd-game-price">
                <s class="jd-price-old">R$ 119,90</s>
                <span class="jd-price-now">R$ 98,90</span>
              </p>
              <button type="button" class="jd-btn jd-btn-primary jd-btn-plan jd-buy-btn" disabled aria-disabled="true">Comprar</button>
            </div>
          </article>
        </div>
      </div>
    </div>
  </section>
</main>
<footer class="border-t border-line" style="background:var(--bg)">
  <div style="max-width:1280px;margin-inline:auto;border-inline:1px solid var(--line)" class="relative">
    <div class="jd-foot-grid">
      <div>
        <div class="jd-foot-lock"><span class="jd-foot-stack" aria-hidden="true"><img class="jd-navbar-mark" src="/assets/logo/jd-navbar-mark.png" alt=""/><img class="themed-logo" src="/assets/logo/jd-navbar-word.png" alt=""/></span><span class="sr-only">J. DablazeX</span></div>
        <p style="margin-top:16px;max-width:320px;color:var(--muted);line-height:1.6">Jogos interativos para o TikTok. Seu público comenta, curte e presenteia.</p>
      </div>
      <nav aria-label="Navegação">
        <p class="hud-label" style="color:var(--faint)">Navegação</p>
        <a href="#inicio">Início</a>
        <a href="#catalogo">Catálogo</a>
      </nav>
    </div>
    <div class="jd-foot-base">
      <p class="hud-label" style="color:var(--faint)">© 2026 J. DablazeX</p>
      <p class="hud-label" style="color:var(--faint)">Feito para lives no TikTok</p>
    </div>
  </div>
</footer>
<script src="/assets/js/site.js?v=3" defer></script>
<script type="module" src="/assets/js/hero-galaxy.js?v=4"></script>
</body>
</html>
`;
fs.writeFileSync(path.join(ROOT, 'index.html'), html);
console.log('index.html built with', GAMES.length, 'games');
