import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

function yearsSince(isoDate) {
  const start = new Date(isoDate);
  const now = new Date();
  const years = now.getFullYear() - start.getFullYear();
  const beforeAnniversary =
    now.getMonth() < start.getMonth() ||
    (now.getMonth() === start.getMonth() && now.getDate() < start.getDate());

  return beforeAnniversary ? years - 1 : years;
}

test('the production site builds without contact-form credentials', () => {
  const result = spawnSync('npm', ['run', 'build'], {
    cwd: process.cwd(),
    encoding: 'utf8',
    env: {
      ...process.env,
      WEB3FORMS_ACCESS_KEY: '',
    },
  });

  assert.equal(
    result.status,
    0,
    `Expected a successful build.\n${result.stdout}\n${result.stderr}`,
  );
});

test('the professional routes are available in the production output', () => {
  const routes = ['/proyectos/', '/servicios/', '/sobre-mi/', '/contacto/'];
  const missingRoutes = routes.filter(
    (route) => !existsSync(path.join(process.cwd(), 'dist', route, 'index.html')),
  );

  assert.deepEqual(missingRoutes, []);
});

test('the home leads with a value proposition without the retired portfolio', () => {
  const home = readFileSync(path.join(process.cwd(), 'dist', 'index.html'), 'utf8');

  assert.match(home.replace(/<\/?em[^>]*>/g, ''), /<h1[^>]*>Full-Stack para la parte del producto que no puede fallar ni filtrarse\.<\/h1>/);
  assert.match(home, /Barcelona · Abierto a remoto/);
  assert.doesNotMatch(home, /Disponible para colaboraciones|Stack principal/);
  assert.doesNotMatch(home, /jordi-sanchez-portafolio\.vercel\.app/);
});

test('display typography keeps names legible without whimsical letter alternates', () => {
  const cssDirectory = path.join(process.cwd(), 'dist', '_astro');
  const compiledCss = readdirSync(cssDirectory)
    .filter((file) => file.endsWith('.css'))
    .map((file) => readFileSync(path.join(cssDirectory, file), 'utf8'))
    .join('\n');

  assert.match(compiledCss, /font-variation-settings:\s*"SOFT"\s+0,\s*"WONK"\s+0/);
  assert.doesNotMatch(compiledCss, /font-variation-settings:\s*"SOFT"\s+\d+,\s*"WONK"\s+1/);
});

test('the hero headline is sans with a single serif italic word', () => {
  const cssDirectory = path.join(process.cwd(), 'dist', '_astro');
  const compiledCss = readdirSync(cssDirectory)
    .filter((file) => file.endsWith('.css'))
    .map((file) => readFileSync(path.join(cssDirectory, file), 'utf8'))
    .join('\n');

  assert.match(compiledCss, /\.hero-title\[[^\]]+\]\{[^}]*font-family:var\(--sans\)/);
  assert.match(compiledCss, /\.hero-title\[[^\]]+\]\{[^}]*font-size:clamp\(2\.5rem,5\.6vw,5\.5rem\)/);
  assert.match(compiledCss, /\.hero-title\[[^\]]+\] em\[[^\]]+\]\{[^}]*font-family:var\(--serif\)[^}]*font-style:italic/);

  // One emphasised word per locale, set in a real italic file rather than a synthesised slant.
  const pages = [['index.html', 'fallar'], [path.join('ca', 'index.html'), 'fallar'], [path.join('en', 'index.html'), 'fail']];
  for (const [page, word] of pages) {
    const html = readFileSync(path.join(process.cwd(), 'dist', page), 'utf8');
    const title = html.match(/<h1 class="hero-title[^>]*>([\s\S]*?)<\/h1>/)[1];
    assert.equal([...title.matchAll(/<em/g)].length, 1, `Expected one <em> in the ${page} headline.`);
    assert.match(title, new RegExp(`<em[^>]*>${word}</em>`));
  }
  const home = readFileSync(path.join(process.cwd(), 'dist', 'index.html'), 'utf8');
  assert.match(compiledCss + home, /font-family:"?Fraunces[^;}]*;[^}]*font-style:italic|font-style:italic[^}]*font-family:"?Fraunces/);
});

test('web fonts are self-hosted with metric-adjusted fallbacks and a preloaded display face', () => {
  const home = readFileSync(path.join(process.cwd(), 'dist', 'index.html'), 'utf8');

  assert.match(home, /font-family:"Fraunces-[0-9a-f]+ fallback: [^"]+";[^}]*size-adjust:/);
  assert.match(home, /font-family:"Inter-[0-9a-f]+ fallback: [^"]+";[^}]*size-adjust:/);
  assert.match(home, /font-display:swap/);
  assert.equal((home.match(/<link rel="preload"[^>]+as="font"/g) ?? []).length, 2);
});

test('personal brand typography stays neutral in the header and footer', () => {
  const cssDirectory = path.join(process.cwd(), 'dist', '_astro');
  const compiledCss = readdirSync(cssDirectory)
    .filter((file) => file.endsWith('.css'))
    .map((file) => readFileSync(path.join(cssDirectory, file), 'utf8'))
    .join('\n');

  assert.match(compiledCss, /\.footer-name\[[^\]]+\]\{[^}]*font-family:var\(--sans\)/);
  assert.match(compiledCss, /\.footer-name\[[^\]]+\]\{[^}]*font-weight:560/);
  assert.match(compiledCss, /\.brand-mark\[[^\]]+\]\{[^}]*font-family:var\(--sans\)/);
});

test('professional page introductions give long headings enough desktop width', () => {
  const cssDirectory = path.join(process.cwd(), 'dist', '_astro');
  const compiledCss = readdirSync(cssDirectory)
    .filter((file) => file.endsWith('.css'))
    .map((file) => readFileSync(path.join(cssDirectory, file), 'utf8'))
    .join('\n');

  assert.match(compiledCss, /\.page-intro h1\{[^}]*max-width:18ch/);
});

test('footer navigation links keep a comfortable touch target', () => {
  const cssDirectory = path.join(process.cwd(), 'dist', '_astro');
  const compiledCss = readdirSync(cssDirectory)
    .filter((file) => file.endsWith('.css'))
    .map((file) => readFileSync(path.join(cssDirectory, file), 'utf8'))
    .join('\n');

  assert.match(compiledCss, /nav\[[^\]]+\] a\[[^\]]+\]\{[^}]*min-height:2\.75rem/);
});

test('the header stays reachable while scrolling, with contact always visible', () => {
  const home = readFileSync(path.join(process.cwd(), 'dist', 'index.html'), 'utf8');
  const cssDirectory = path.join(process.cwd(), 'dist', '_astro');
  const compiledCss = readdirSync(cssDirectory)
    .filter((file) => file.endsWith('.css'))
    .map((file) => readFileSync(path.join(cssDirectory, file), 'utf8'))
    .join('\n');

  assert.match(compiledCss, /\.site-header\[[^\]]+\]\{[^}]*position:sticky/);
  const mobileActions = home.match(/<div class="mobile-actions[^"]*"[^>]*>([\s\S]*?)<details/)[1];
  assert.match(mobileActions, /<a class="nav-cta[^"]*" href="\/contacto\/"/);
});

test('compact links get a 44px hit area and dark-block labels stay legible', () => {
  const cssDirectory = path.join(process.cwd(), 'dist', '_astro');
  const compiledCss = readdirSync(cssDirectory)
    .filter((file) => file.endsWith('.css'))
    .map((file) => readFileSync(path.join(cssDirectory, file), 'utf8'))
    .join('\n');

  assert.match(compiledCss, /\.text-link:before,\.tap-target:before\{[^}]*height:max\(100%,2\.75rem\)/);
  // Dark surfaces carry their own light accent instead of the page one.
  assert.match(compiledCss, /\.ink-panel\{[^}]*--diagram-accent:var\(--panel-accent\)/);
});

test('the primary navigation reaches every professional area', () => {
  const home = readFileSync(path.join(process.cwd(), 'dist', 'index.html'), 'utf8');
  const primaryNav = home.match(/<nav class="desktop-navigation[^"]*"[^>]*>([\s\S]*?)<\/nav>/)[1];
  const footer = home.match(/<footer[\s\S]*<\/footer>/)[0];

  for (const destination of ['/proyectos/', '/sobre-mi/', '/contacto/']) {
    assert.match(primaryNav, new RegExp(`href="${destination}"`));
  }

  // The services page still exists, but nothing on the home navigates to it.
  assert.doesNotMatch(home, /href="\/servicios\//);
  assert.ok(existsSync(path.join(process.cwd(), 'dist', 'servicios', 'index.html')));

  // The local-business vertical is no longer linked from the portfolio at all.
  assert.doesNotMatch(primaryNav, /href="\/negocios-locales/);
  assert.doesNotMatch(footer, /href="\/negocios-locales/);
});

test('the home exposes the verified professional experience', () => {
  const home = readFileSync(path.join(process.cwd(), 'dist', 'index.html'), 'utf8');

  assert.match(home, /Eunoia Digital/);
  assert.match(home, /Abril 2022/);
  assert.match(home, /Ogilvy/);
  assert.match(home, /Septiembre 2020/);
});

test('only personal projects are published; employer work is never presented as a case', () => {
  const dist = path.join(process.cwd(), 'dist');
  const removed = ['pagos-3d-secure', 'integraciones-empresariales', 'plataforma-reservas', 'aplicaciones-moviles', 'cms-headless'];

  for (const slug of removed) {
    for (const base of [['proyectos'], ['ca', 'projectes'], ['en', 'projects']]) {
      assert.ok(!existsSync(path.join(dist, ...base, slug)), `${base.join('/')}/${slug} must not be built.`);
    }
  }

  for (const page of ['index.html', 'proyectos/index.html', 'sobre-mi/index.html', 'en/index.html', 'ca/index.html']) {
    const main = readFileSync(path.join(dist, page), 'utf8').match(/<main[\s\S]*<\/main>/)[0];
    assert.doesNotMatch(main, /3DS|3D Secure|\bSAP\b|anonimi|anonymi|anonimit/, page);
  }

  // Old case URLs keep working: they land on the projects list.
  const { redirects } = JSON.parse(readFileSync(path.join(process.cwd(), 'vercel.json'), 'utf8'));
  for (const slug of removed) {
    const rule = redirects.find((entry) => entry.source === `/proyectos/${slug}/`);
    assert.equal(rule?.destination, '/proyectos/');
  }
});

test('the home lists each project as one row without unpublished placeholders', () => {
  const home = readFileSync(path.join(process.cwd(), 'dist', 'index.html'), 'utf8');

  assert.match(home, /class="case-ledger/);
  assert.doesNotMatch(home, /\[?TODO|PENDIENTE/);
});

test('Primer Down appears as a public project on the home and projects pages', () => {
  const home = readFileSync(path.join(process.cwd(), 'dist', 'index.html'), 'utf8');
  const projects = readFileSync(
    path.join(process.cwd(), 'dist', 'proyectos', 'index.html'),
    'utf8',
  );

  for (const page of [home, projects]) {
    assert.match(page, /Primer Down/);
    assert.match(page, /Next\.js/);
  }

  assert.match(
    projects,
    /href="https:\/\/github\.com\/jordisanchezcarbonell\/Gridiron-Spain"/,
  );
  const primerDown = readFileSync(
    path.join(process.cwd(), 'dist', 'proyectos', 'primer-down', 'index.html'),
    'utf8',
  );
  assert.match(primerDown, /archivo editorial bilingüe/i);

  // Demo link and screenshot live on the projects page; the home row links to the case.
  assert.match(home, /href="\/proyectos\/primer-down\/"/);
  assert.match(projects, /href="https:\/\/primerdown\.jordisanchezweb\.es\/es"[^>]*>\s*Ver demo en vivo/);
  assert.match(projects, /<img[^>]+alt="Portada de Primer Down[^"]+"[^>]+width="\d+"[^>]+height="\d+"|<img[^>]+width="\d+"[^>]+height="\d+"[^>]+alt="Portada de Primer Down/);
});

test('the projects page links to the selected public Vercel deployments', () => {
  const projects = readFileSync(
    path.join(process.cwd(), 'dist', 'proyectos', 'index.html'),
    'utf8',
  );

  for (const [name, url] of [
    ['Damascus’s Nice Guide', 'https://damascus-nice-guide.vercel.app'],
  ]) {
    assert.match(projects, new RegExp(name));
    assert.match(projects, new RegExp(`href="${url}"`));
  }
});

test('the services page describes concrete technical collaborations', () => {
  const services = readFileSync(path.join(process.cwd(), 'dist', 'servicios', 'index.html'), 'utf8');

  assert.match(services, /Desarrollo React y Next\.js/);
  assert.match(services, /Integraciones API/);
  assert.match(services, /Strapi y CMS headless/);
  assert.match(services, /React Native/);
  assert.match(services, /Colaboración con agencias/);
});

test('the about page includes experience, education, and verified skills', () => {
  const about = readFileSync(path.join(process.cwd(), 'dist', 'sobre-mi', 'index.html'), 'utf8');

  assert.match(about, /Eunoia Digital/);
  assert.match(about, /Ogilvy/);
  assert.match(about, /Desarrollo de Aplicaciones Web/);
  assert.match(about, /Desarrollo de Aplicaciones Multiplataforma/);
  assert.match(about, /Ethical Hacking/);
  assert.match(about, /<h1[^>]*>Me dedico a la parte del producto donde un fallo cuesta dinero\.<\/h1>/);
  assert.match(about, new RegExp(`Llevo ${yearsSince('2020-09-01')} años como Full-Stack Developer`));
  assert.match(about, /href="\/cv\/"/);
  assert.match(about, /href="https:\/\/statex\.jordisanchezweb\.es\/"/);
  assert.match(about, /href="https:\/\/primerdown\.jordisanchezweb\.es\/es"/);
  assert.doesNotMatch(about, /más de cuatro años|Frontend y móvil/);
});

test('the contact page accepts professional and commercial enquiries', () => {
  const result = spawnSync('npm', ['run', 'build'], {
    cwd: process.cwd(),
    encoding: 'utf8',
    env: {
      ...process.env,
      WEB3FORMS_ACCESS_KEY: 'test-only-key',
    },
  });

  assert.equal(result.status, 0, `Expected a successful configured build.\n${result.stderr}`);

  const contact = readFileSync(path.join(process.cwd(), 'dist', 'contacto', 'index.html'), 'utf8');

  assert.match(contact, /action="https:\/\/api\.web3forms\.com\/submit"/);
  assert.match(contact, /name="nombre"/);
  assert.match(contact, /name="email"/);
  assert.match(contact, /name="tipo"/);
  assert.match(contact, /name="mensaje"/);
  assert.doesNotMatch(contact, /Nombre del negocio/);
});

test('the home combines professional positioning, work, and services', () => {
  const home = readFileSync(path.join(process.cwd(), 'dist', 'index.html'), 'utf8');

  assert.match(home, /<title>Jordi Sánchez — Full-Stack Developer<\/title>/);
  assert.match(home, new RegExp(`${yearsSince('2020-09-01')} años en React, Next\\.js y NestJS`));
  assert.match(home, /href="\/proyectos\/"[^>]*>\s*Ver proyectos/);
  assert.match(home, /href="\/contacto\/"[^>]*>\s*Contactar/);
  assert.match(home, /<h2[^>]*>¿Hablamos\?<\/h2>/);
  // The structured data still names the services; the visible page no longer does.
  assert.doesNotMatch(home.match(/<main[\s\S]*<\/main>/)[0], /Trabajar conmigo|Desarrollo React y Next\.js/);

  // Projects: the own product leads.
  const titles = [...home.matchAll(/class="project-title-link"[^>]*>([^<]+)</g)].map((match) => match[1].trim());
  assert.equal(titles[0], 'Primer Down');
  assert.equal(titles.length, 4);
  assert.match(home, /Producto propio/);
  assert.doesNotMatch(home, /barberías|peluquerías|centros de estética/i);
});

test('metadata and sitemap expose the professional brand and routes', () => {
  const home = readFileSync(path.join(process.cwd(), 'dist', 'index.html'), 'utf8');
  const manifest = readFileSync(path.join(process.cwd(), 'dist', 'site.webmanifest'), 'utf8');
  const sitemap = readFileSync(path.join(process.cwd(), 'dist', 'sitemap-0.xml'), 'utf8');

  assert.match(home, /property="og:site_name" content="Jordi Sánchez — Full-Stack Developer"/);
  assert.match(home, /name="twitter:image:alt" content="Jordi Sánchez — Full-Stack Developer en Barcelona"/);
  assert.match(manifest, /Full-Stack Developer/);

  for (const route of ['proyectos', 'servicios', 'negocios-locales/clubes', 'sobre-mi', 'contacto']) {
    assert.match(sitemap, new RegExp(`jordisanchezweb\\.es/${route}/`));
  }
});

test('the clubs landing addresses the full sports-business audience', () => {
  const clubs = readFileSync(
    path.join(process.cwd(), 'dist', 'negocios-locales', 'clubes', 'index.html'),
    'utf8',
  );

  for (const audience of ['clubes', 'academias', 'gimnasios', 'pádel', 'tenis']) {
    assert.match(clubs, new RegExp(audience, 'i'));
  }

  for (const need of ['inscripciones', 'reservas', 'patrocinadores', 'merchandising', 'eventos', 'automatización']) {
    assert.match(clubs, new RegExp(need, 'i'));
  }

  assert.match(clubs, /href="\/contacto\/"/);
});

test('professional profiles appear in the footer, contact page and Person sameAs', () => {
  const home = readFileSync(path.join(process.cwd(), 'dist', 'index.html'), 'utf8');
  const contact = readFileSync(path.join(process.cwd(), 'dist', 'contacto', 'index.html'), 'utf8');
  const profiles = [
    'https://github.com/jordisanchezcarbonell',
    'https://www.linkedin.com/in/jordi-s%C3%A1nchez-carbonell-baa83797',
    'https://www.malt.es/profile/jordisanchez1',
  ];

  for (const url of profiles) {
    assert.match(home, new RegExp(`<footer[\\s\\S]*href="${url}"`));
    assert.match(contact, new RegExp(`href="${url}"`));
  }

  const jsonLd = JSON.parse(home.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
  const person = jsonLd['@graph'].find((node) => node['@type'] === 'Person');
  assert.deepEqual(person.sameAs, profiles);
});

test('the privacy page describes every field collected by the contact form', () => {
  const privacy = readFileSync(path.join(process.cwd(), 'dist', 'privacidad', 'index.html'), 'utf8');

  assert.match(privacy, /nombre/);
  assert.match(privacy, /dirección de correo electrónico/);
  assert.match(privacy, /organización.*opcional/i);
  assert.match(privacy, /motivo de contacto/);
  assert.match(privacy, /mensaje/);
});

test('the English version mirrors the professional pages under /en/', () => {
  const pages = {
    '/en/': /<h1[^>]*>Full-stack for the part of the product that cannot fail or leak\.<\/h1>/,
    '/en/projects/': /Own product and public projects/,
    '/en/services/': /React and Next\.js development/,
    '/en/about/': /I work on the part of the product where a failure costs money/,
    '/en/contact/': /Let(?:'|&#39;|’)s talk about what you need to build or improve/,
    '/en/thanks/': /Thank you\. Your message is in\./,
  };

  for (const [route, heading] of Object.entries(pages)) {
    const html = readFileSync(path.join(process.cwd(), 'dist', route, 'index.html'), 'utf8');
    assert.match(html, /<html lang="en">/, route);
    // Inline emphasis (the hero's <em>) does not change the heading text.
    assert.match(html.replace(/<\/?em[^>]*>/g, ''), heading, route);
    assert.match(html, /property="og:locale" content="en_GB"/, route);
    assert.match(html, /property="og:image" content="https:\/\/www\.jordisanchezweb\.es\/og-image-en\.png"/, route);
  }
});

test('the Catalan version mirrors the professional pages under /ca/', () => {
  const pages = {
    '/ca/': /<h1[^>]*>Full-Stack per a la part del producte que no pot fallar ni filtrar-se\.<\/h1>/,
    '/ca/projectes/': /Producte propi i projectes públics/,
    '/ca/projectes/primer-down/': /Primer Down/,
    '/ca/serveis/': /<html lang="ca">/,
    '/ca/sobre-mi/': /Em dedico a la part del producte on un error costa diners/,
    '/ca/contacte/': /<form|<html lang="ca">/,
    '/ca/cv/': /Eunoia Digital/,
    '/ca/gracies/': /<html lang="ca">/,
  };

  for (const [route, heading] of Object.entries(pages)) {
    const html = readFileSync(path.join(process.cwd(), 'dist', route, 'index.html'), 'utf8');
    const main = html.match(/<main[\s\S]*<\/main>/)[0];
    assert.match(html, /<html lang="ca">/, route);
    // Inline emphasis (the hero's <em>) does not change the heading text.
    assert.match(html.replace(/<\/?em[^>]*>/g, ''), heading, route);
    assert.match(html, /property="og:locale" content="ca_ES"/, route);
    assert.doesNotMatch(main, /href="\/(proyectos|servicios|sobre-mi|contacto|cv)\//, route);
    assert.doesNotMatch(main, /href="\/en\//, route);
  }

  const home = readFileSync(path.join(process.cwd(), 'dist', 'index.html'), 'utf8');
  const caProjects = readFileSync(path.join(process.cwd(), 'dist', 'ca', 'projectes', 'index.html'), 'utf8');
  const site = 'https://www\\.jordisanchezweb\\.es';
  assert.match(home, /<a class="language-switch[^"]*" href="\/ca\/" hreflang="ca" lang="ca"/);
  assert.match(caProjects, /<a class="language-switch[^"]*" href="\/proyectos\/" hreflang="es" lang="es"/);
  assert.match(caProjects, new RegExp(`<link rel="alternate" hreflang="ca" href="${site}/ca/projectes/"`));
  assert.match(home, new RegExp(`<link rel="alternate" hreflang="ca" href="${site}/ca/"`));

  const sitemap = readFileSync(path.join(process.cwd(), 'dist', 'sitemap-0.xml'), 'utf8');
  assert.match(sitemap, /jordisanchezweb\.es\/ca\/projectes\//);
  assert.doesNotMatch(sitemap, /\/ca\/gracies\//);
});

test('translated pages declare reciprocal hreflang alternates', () => {
  const pairs = [
    ['/', '/en/'],
    ['/proyectos/', '/en/projects/'],
    ['/servicios/', '/en/services/'],
    ['/sobre-mi/', '/en/about/'],
    ['/contacto/', '/en/contact/'],
    ['/proyectos/primer-down/', '/en/projects/primer-down/'],
  ];
  const site = 'https://www\\.jordisanchezweb\\.es';

  for (const [es, en] of pairs) {
    for (const route of [es, en]) {
      const html = readFileSync(path.join(process.cwd(), 'dist', route, 'index.html'), 'utf8');
      assert.match(html, new RegExp(`<link rel="alternate" hreflang="es" href="${site}${es}"`), route);
      assert.match(html, new RegExp(`<link rel="alternate" hreflang="en" href="${site}${en}"`), route);
      assert.match(html, new RegExp(`<link rel="alternate" hreflang="x-default" href="${site}${es}"`), route);
    }
  }

  // Spanish-only pages do not advertise a translation.
  const clubs = readFileSync(
    path.join(process.cwd(), 'dist', 'negocios-locales', 'clubes', 'index.html'),
    'utf8',
  );
  assert.doesNotMatch(clubs, /hreflang="en"[^>]*rel="alternate"|rel="alternate" hreflang="en"/);
});

test('the language switch links each page to its translation', () => {
  const home = readFileSync(path.join(process.cwd(), 'dist', 'index.html'), 'utf8');
  const enProjects = readFileSync(path.join(process.cwd(), 'dist', 'en', 'projects', 'index.html'), 'utf8');

  assert.match(home, /<a class="language-switch[^"]*" href="\/en\/" hreflang="en" lang="en"/);
  assert.match(enProjects, /<a class="language-switch[^"]*" href="\/proyectos\/" hreflang="es" lang="es"/);
});

test('English pages stay in English and link to English routes', () => {
  for (const route of ['/en/', '/en/projects/', '/en/services/', '/en/about/', '/en/contact/']) {
    const html = readFileSync(path.join(process.cwd(), 'dist', route, 'index.html'), 'utf8');
    const main = html.match(/<main[\s\S]*<\/main>/)[0];

    assert.doesNotMatch(main, /href="\/(proyectos|servicios|sobre-mi|contacto)\//, route);
    assert.doesNotMatch(main, /Qué hice|Ver proyectos|Trabajar conmigo|Problema/, route);
    assert.doesNotMatch(main, /\[?TODO/, route);
  }

  const home = readFileSync(path.join(process.cwd(), 'dist', 'en', 'index.html'), 'utf8');
  assert.doesNotMatch(home, /href="\/clubes\/"/);
  assert.match(home, new RegExp(`${yearsSince('2020-09-01')} years in React, Next\\.js and NestJS`));
});

test('the English contact form redirects to the English thank-you page', () => {
  const result = spawnSync('npm', ['run', 'build'], {
    cwd: process.cwd(),
    encoding: 'utf8',
    env: { ...process.env, WEB3FORMS_ACCESS_KEY: 'test-only-key' },
  });
  assert.equal(result.status, 0, result.stderr);

  const contact = readFileSync(path.join(process.cwd(), 'dist', 'en', 'contact', 'index.html'), 'utf8');
  assert.match(contact, /name="redirect" value="https:\/\/www\.jordisanchezweb\.es\/en\/thanks\/"/);
  assert.match(contact, /<option value="Proyecto freelance"[^>]*>Freelance project<\/option>/);

  const sitemap = readFileSync(path.join(process.cwd(), 'dist', 'sitemap-0.xml'), 'utf8');
  assert.match(sitemap, /jordisanchezweb\.es\/en\/projects\//);
  assert.doesNotMatch(sitemap, /\/en\/thanks\//);
});

test('every project has a case study page in both languages', () => {
  const dist = path.join(process.cwd(), 'dist');
  const slugs = readdirSync(path.join(dist, 'proyectos'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);

  assert.equal(slugs.length, 4, `Expected a page per personal project, found ${slugs.length}.`);

  for (const slug of slugs) {
    for (const route of [['proyectos', slug], ['en', 'projects', slug]]) {
      assert.ok(
        existsSync(path.join(dist, ...route, 'index.html')),
        `Missing case page for ${route.join('/')}.`,
      );
    }
  }
});

test('the projects list links to every case page instead of repeating it', () => {
  const dist = path.join(process.cwd(), 'dist');
  const list = readFileSync(path.join(dist, 'proyectos', 'index.html'), 'utf8');
  const slugs = readdirSync(path.join(dist, 'proyectos'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);

  for (const slug of slugs) {
    assert.match(list, new RegExp(`href="/proyectos/${slug}/"`));
  }

  // The full breakdown belongs to the case page, so the list must not duplicate it.
  assert.doesNotMatch(list, /Mi contribución/);
  assert.match(list, /Ver la ficha/);
});

test('case pages carry breadcrumbs and their own structured data', () => {
  const casePage = readFileSync(
    path.join(process.cwd(), 'dist', 'proyectos', 'primer-down', 'index.html'),
    'utf8',
  );

  assert.match(casePage, /href="\/proyectos\/"/);
  assert.match(
    casePage,
    /<link rel="canonical" href="https:\/\/www\.jordisanchezweb\.es\/proyectos\/primer-down\/"/,
  );

  const blocks = [...casePage.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(
    (match) => JSON.parse(match[1]),
  );
  const graph = blocks.flat();
  const work = graph.find((node) => node['@type'] === 'CreativeWork');
  const breadcrumb = graph.find((node) => node['@type'] === 'BreadcrumbList');

  assert.ok(work, 'Expected a CreativeWork node.');
  assert.equal(work.name, 'Primer Down');
  assert.ok(breadcrumb, 'Expected a BreadcrumbList node.');
  assert.deepEqual(
    breadcrumb.itemListElement.map((item) => item.position),
    [1, 2, 3],
  );
});

test('the local-business vertical keeps its own navigation and entry point', () => {
  const dist = path.join(process.cwd(), 'dist');
  const hub = readFileSync(path.join(dist, 'negocios-locales', 'index.html'), 'utf8');
  const examples = readFileSync(
    path.join(dist, 'negocios-locales', 'ejemplos', 'index.html'),
    'utf8',
  );

  for (const page of [hub, examples]) {
    const primaryNav = page.match(/<nav class="desktop-navigation[^"]*"[^>]*>([\s\S]*?)<\/nav>/)[1];

    for (const destination of ['/negocios-locales/ejemplos/', '/negocios-locales/clubes/', '/negocios-locales/blog/']) {
      assert.match(primaryNav, new RegExp(`href="${destination}"`));
    }

    // The technical portfolio is not part of the vertical's navigation.
    assert.doesNotMatch(primaryNav, /href="\/proyectos\/"/);
    assert.doesNotMatch(primaryNav, /href="\/sobre-mi\/"/);
    // Spanish-only vertical: no language switch.
    assert.doesNotMatch(primaryNav, /class="language-switch"/);
  }

  assert.match(hub, /Negocios locales/);
});

test('the vertical stays out of the index while the demo remains unindexed', () => {
  const dist = path.join(process.cwd(), 'dist');
  const sitemap = readFileSync(path.join(dist, 'sitemap-0.xml'), 'utf8');
  const demo = readFileSync(
    path.join(dist, 'negocios-locales', 'demos', 'taller-33', 'index.html'),
    'utf8',
  );

  for (const route of ['negocios-locales/', 'negocios-locales/ejemplos/', 'negocios-locales/blog/']) {
    assert.match(sitemap, new RegExp(`jordisanchezweb\\.es/${route}`));
  }

  assert.doesNotMatch(sitemap, /negocios-locales\/demos/);
  assert.match(demo, /name="robots" content="noindex, nofollow"/);
});

test('every moved route keeps a permanent redirect', () => {
  const config = JSON.parse(readFileSync(path.join(process.cwd(), 'vercel.json'), 'utf8'));
  const bySource = new Map(config.redirects.map((entry) => [entry.source, entry]));

  const moved = [
    ['/clubes/', '/negocios-locales/clubes/'],
    ['/ejemplos/', '/negocios-locales/ejemplos/'],
    ['/blog/', '/negocios-locales/blog/'],
    ['/blog/:slug/', '/negocios-locales/blog/:slug/'],
    ['/demos/', '/negocios-locales/demos/'],
    ['/demos/:slug/', '/negocios-locales/demos/:slug/'],
  ];

  for (const [source, destination] of moved) {
    const redirect = bySource.get(source);
    assert.ok(redirect, `Missing redirect for ${source}.`);
    assert.equal(redirect.destination, destination);
    assert.equal(redirect.permanent, true);
  }

  // Every retired URL was indexed with a trailing slash, and Vercel's `:path*` does not match
  // one. Each prefix must therefore declare the slashed form explicitly, not just the bare one.
  for (const prefix of ['/clubes', '/ejemplos', '/blog', '/demos']) {
    assert.ok(bySource.has(prefix), `Missing redirect for ${prefix}.`);
    assert.ok(bySource.has(`${prefix}/`), `Missing trailing-slash redirect for ${prefix}/.`);
  }

  // The old wildcard form silently failed to match; it must not come back.
  for (const source of bySource.keys()) {
    assert.doesNotMatch(source, /:\w+\*/, `Wildcard redirect ${source} will not match trailing slashes.`);
  }
});

test('pages ship a hash-based content security policy', () => {
  const pages = ['index.html', path.join('proyectos', 'primer-down', 'index.html')];

  for (const page of pages) {
    const html = readFileSync(path.join(process.cwd(), 'dist', page), 'utf8');
    const csp = html.match(/<meta http-equiv="content-security-policy" content="([^"]*)"/)?.[1];

    assert.ok(csp, `Expected a CSP meta tag on ${page}.`);
    assert.match(csp, /default-src 'self'/);
    assert.match(csp, /form-action 'self' https:\/\/api\.web3forms\.com/);
    assert.match(csp, /object-src 'none'/);

    // Astro inlines its scripts, so they must be allowed by hash and never by 'unsafe-inline'.
    const scriptSrc = csp.match(/script-src ([^;]*)/)[1];
    assert.match(scriptSrc, /'sha256-/);
    assert.doesNotMatch(scriptSrc, /'unsafe-inline'/);
    assert.doesNotMatch(scriptSrc, /'unsafe-eval'/);

    // Browsers ignore a CSP meta tag once the parser has left <head>. A custom element such as
    // <vercel-analytics> closes <head> implicitly, so nothing but head content may precede the policy.
    const head = html.slice(0, html.indexOf('</head>'));
    const beforeCsp = head.slice(0, head.indexOf('http-equiv="content-security-policy"'));
    assert.ok(head.includes('http-equiv="content-security-policy"'), `The CSP must sit inside <head> on ${page}.`);
    const bodyOnly = beforeCsp.match(/<(?!\/)(?!(?:html|head|meta|title|link|script|style|base|noscript)\b)[a-z][\w-]*/i);
    assert.equal(bodyOnly, null, `"${bodyOnly?.[0]}" ends <head> before the CSP on ${page}.`);

    // style-src has no 'unsafe-inline', so the markup must not carry style attributes.
    assert.doesNotMatch(html, /<[^>]+\sstyle="/, `Inline style attribute on ${page} would be blocked by the CSP.`);
  }
});

test('the response headers cover framing, transport and referrers', () => {
  const config = JSON.parse(readFileSync(path.join(process.cwd(), 'vercel.json'), 'utf8'));
  const rule = config.headers.find((entry) => entry.source === '/(.*)');
  const byKey = new Map(rule.headers.map((header) => [header.key, header.value]));

  assert.equal(byKey.get('X-Content-Type-Options'), 'nosniff');
  assert.equal(byKey.get('X-Frame-Options'), 'DENY');
  assert.equal(byKey.get('Referrer-Policy'), 'strict-origin-when-cross-origin');
  assert.match(byKey.get('Strict-Transport-Security'), /max-age=\d+/);
  // frame-ancestors is ignored inside a meta tag, so it has to travel as a header.
  assert.match(byKey.get('Content-Security-Policy'), /frame-ancestors 'none'/);
});

test('the blog publishes a feed and advertises it for autodiscovery', () => {
  const dist = path.join(process.cwd(), 'dist');
  const feed = readFileSync(path.join(dist, 'negocios-locales', 'blog', 'rss.xml'), 'utf8');
  const index = readFileSync(path.join(dist, 'negocios-locales', 'blog', 'index.html'), 'utf8');
  const post = readFileSync(
    path.join(dist, 'negocios-locales', 'blog', 'cuanto-cuesta-web-barberia-barcelona', 'index.html'),
    'utf8',
  );

  assert.match(feed, /<rss version="2\.0"/);
  assert.match(feed, /<link>https:\/\/www\.jordisanchezweb\.es\/negocios-locales\/blog\/<\/link>/);

  const items = [...feed.matchAll(/<item>/g)];
  assert.equal(items.length, 2);

  // Every entry must point at the vertical's own prefix, never the retired /blog/ route.
  for (const link of [...feed.matchAll(/<link>([^<]+)<\/link>/g)].map((match) => match[1])) {
    assert.match(link, /^https:\/\/www\.jordisanchezweb\.es\/negocios-locales\/blog\//);
  }

  for (const page of [index, post]) {
    assert.match(
      page,
      /<link rel="alternate" type="application\/rss\+xml"[^>]*href="\/negocios-locales\/blog\/rss\.xml"/,
    );
  }
});

test('blog posts declare their place in the site hierarchy', () => {
  const post = readFileSync(
    path.join(
      process.cwd(),
      'dist',
      'negocios-locales',
      'blog',
      'cuanto-cuesta-web-barberia-barcelona',
      'index.html',
    ),
    'utf8',
  );

  const blocks = [...post.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(
    (match) => JSON.parse(match[1]),
  );
  const graph = blocks.flat();
  const breadcrumb = graph.find((node) => node['@type'] === 'BreadcrumbList');
  const article = graph.find((node) => node['@type'] === 'Article');

  assert.ok(article, 'Expected an Article node.');
  assert.ok(breadcrumb, 'Expected a BreadcrumbList node.');
  assert.deepEqual(
    breadcrumb.itemListElement.map((item) => item.name),
    ['Negocios locales', 'Blog', '¿Cuánto cuesta una web para una barbería en Barcelona?'],
  );
  assert.match(article.mainEntityOfPage, /\/negocios-locales\/blog\//);
});

test('continuous integration runs the full verification suite', () => {
  const workflow = readFileSync(
    path.join(process.cwd(), '.github', 'workflows', 'ci.yml'),
    'utf8',
  );

  assert.match(workflow, /node-version-file: \.nvmrc/);
  for (const step of ['npm ci', 'npm run check', 'npm test']) {
    assert.match(workflow, new RegExp(step.replace(/ /g, '\\s')));
  }
});

test('demo pages stay out of the search index', () => {
  const dist = path.join(process.cwd(), 'dist');
  const demos = [
    path.join(dist, 'negocios-locales', 'demos', 'taller-33', 'index.html'),
    path.join(dist, 'demo-club', 'index.html'),
  ];

  for (const demo of demos) {
    const html = readFileSync(demo, 'utf8');
    assert.match(html, /name="robots" content="noindex, nofollow"/, demo);
  }
});

test('the CV is published in both languages from the same data as the site', () => {
  const dist = path.join(process.cwd(), 'dist');
  const es = readFileSync(path.join(dist, 'cv', 'index.html'), 'utf8');
  const en = readFileSync(path.join(dist, 'en', 'cv', 'index.html'), 'utf8');
  const about = readFileSync(path.join(dist, 'sobre-mi', 'index.html'), 'utf8');

  for (const page of [es, en]) {
    // Experience, education and stack all come from src/data/.
    assert.match(page, /Eunoia Digital/);
    assert.match(page, /Ogilvy/);
    assert.match(page, /Ethical Hacking/i);
    assert.match(page, /React Native/);
    assert.match(page, /jordigw@gmail\.com/);
  }

  assert.match(es, /Experiencia/);
  assert.match(en, /Experience/);

  // The about page and the CV must never drift apart on shared facts.
  for (const fact of ['Eunoia Digital', 'Ogilvy']) {
    assert.match(about, new RegExp(fact));
    assert.match(es, new RegExp(fact));
  }
});

test('the CV prints without the site chrome around it', () => {
  const css = readdirSync(path.join(process.cwd(), 'dist', '_astro'))
    .filter((file) => file.endsWith('.css'))
    .map((file) => readFileSync(path.join(process.cwd(), 'dist', '_astro', file), 'utf8'))
    .join('\n');

  // The PDF is produced by printing the page, so header, footer and the button must be hidden.
  assert.match(css, /@media print/);
  assert.match(css, /@page\{margin:14mm\}|@page\s*{\s*margin:\s*14mm/);

  const cv = readFileSync(path.join(process.cwd(), 'dist', 'cv', 'index.html'), 'utf8');
  assert.match(cv, /class="[^"]*no-print[^"]*"/);
});

test('the CV is reachable from the footer in both languages', () => {
  const dist = path.join(process.cwd(), 'dist');
  const home = readFileSync(path.join(dist, 'index.html'), 'utf8');
  const enHome = readFileSync(path.join(dist, 'en', 'index.html'), 'utf8');

  assert.match(home.match(/<footer[\s\S]*<\/footer>/)[0], /href="\/cv\/"/);
  assert.match(enHome.match(/<footer[\s\S]*<\/footer>/)[0], /href="\/en\/cv\/"/);
});

test('the hero leads with real work, not an ornament', () => {
  const home = readFileSync(path.join(process.cwd(), 'dist', 'index.html'), 'utf8');
  const hero = home.match(/<section class="hero"[\s\S]*?<\/section>/)[0];

  // The preview is the own product's screenshot, linked to its page and described for screen readers.
  assert.match(hero, /href="\/proyectos\/primer-down\/"/);
  assert.match(hero, /<img[^>]+alt="Portada de Primer Down[^"]+"/);
});

test('the home never shows the same screenshot twice', () => {
  const home = readFileSync(path.join(process.cwd(), 'dist', 'index.html'), 'utf8');
  const alts = [...home.matchAll(/<img[^>]+alt="([^"]+)"/g)].map((match) => match[1]);

  assert.equal(new Set(alts).size, alts.length, `Duplicate images on the home: ${alts.join(' | ')}`);
});

test('the English hero mirrors the Spanish one', () => {
  const en = readFileSync(path.join(process.cwd(), 'dist', 'en', 'index.html'), 'utf8');
  const hero = en.match(/<section class="hero"[\s\S]*?<\/section>/)[0];

  assert.match(hero, /href="\/en\/projects\/primer-down\/"/);
  assert.match(hero, /<img[^>]+alt="Primer Down home page[^"]+"/);
});

test('the Reservas demo stays unlinked while its database is paused', () => {
  const dist = path.join(process.cwd(), 'dist');
  const pages = ['index.html', path.join('proyectos', 'index.html'), path.join('proyectos', 'reservas', 'index.html')];

  // Its public entry point (/r/casa-brava) answers 404 while Supabase is paused, so linking
  // it would send visitors to a broken page. Restore the link together with the database.
  for (const page of pages) {
    const html = readFileSync(path.join(dist, page), 'utf8');
    assert.doesNotMatch(html, /reservas-b\.vercel\.app/, page);
  }

  // The project itself keeps its case page; only the outbound link is gone.
  const reservas = readFileSync(path.join(dist, 'proyectos', 'reservas', 'index.html'), 'utf8');
  assert.match(reservas, /Reservas/);
  assert.match(reservas, /Supabase/);
});

test('a personal project without an outbound link is still labelled public', () => {
  const own = readFileSync(path.join(process.cwd(), 'dist', 'proyectos', 'reservas', 'index.html'), 'utf8');
  assert.match(own, /Proyecto público/);
});
