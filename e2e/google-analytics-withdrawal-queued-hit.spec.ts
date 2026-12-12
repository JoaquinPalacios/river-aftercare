import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import http from "node:http";

import {
  expect,
  test,
  type Browser,
  type BrowserContext,
  type Page,
} from "@playwright/test";

/**
 * Queued Google hit flushed on withdrawal reload.
 *
 * The page recorder records fetch and sendBeacon, then calls the original.
 * It does not swallow. Measurement requests continue through Playwright's
 * route so the refusing proxy can see them. The proxy never opens an
 * upstream socket. Script GETs of gtm.js and gtag/js are fulfilled locally
 * and reported separately from measurement transmissions.
 *
 * Execution, from the repository root, after a `.next-e2e` production build
 * with the marketing measurement env (see `e2e/withdrawal-flush-server.mjs`):
 *
 *   PATH="/usr/local/bin:$PATH" \
 *   RIVER_WITHDRAWAL_GTAG_PATH=/tmp/withdrawal-flush/gtag.js \
 *   pnpm exec playwright test -c playwright.withdrawal-flush.config.ts
 *
 * The Google tag library is not in the repository. `beforeAll` reads
 * `RIVER_WITHDRAWAL_GTAG_PATH` or `/tmp/withdrawal-flush/gtag.js` and fails
 * the run when that file is missing or empty. A missing fixture does not
 * skip the spec. The accepted validation fingerprint is SHA-256
 * 150c4fef708144d8cefaeed3eec52ed8dabb55969e1f05c26c189b607e4e6333
 * (491760 bytes). The run prints the fingerprint of the file it actually
 * read. That fingerprint is not an assertion: a different library stays
 * visible in the log instead of being swapped in silently.
 */

const BASE = "https://riveraftercare.com.au";
const PROXY_PORT = Number(process.env.RA_REFUSE_PROXY_PORT ?? 18899);
const LIBRARY_PATH =
  process.env.RIVER_WITHDRAWAL_GTAG_PATH ?? "/tmp/withdrawal-flush/gtag.js";
const MEASUREMENT_ID = "G-K1KZ2H8Y84";
const CONSENT_KEY = "river-aftercare:analytics-consent";
const DELAYS_MS = [0, 315, 500, 1120, 1500, 4000];
const QUEUED_DELAYS = new Set([500, 1120, 1500, 4000]);
const INTERVAL_TOLERANCE_MS = 800;

const MEASUREMENT_HOST =
  /(^|\.)(google-analytics\.com|analytics\.google\.com|doubleclick\.net|googleadservices\.com|googlesyndication\.com)$/i;
const GOOGLE_COM_HOST = /^(www\.)?google\.com(\.au)?$/i;
const GTM_HOST = /(^|\.)googletagmanager\.com$/i;
const SCRIPT_GET = /^\/(gtm\.js|gtag\/js)$/;

const STAND_IN = [
  "(function(){",
  "var w=window,d=document;",
  "w.dataLayer=w.dataLayer||[];",
  "function g(){w.dataLayer.push(arguments)}",
  "w.gtag=g;",
  "var s=d.createElement('script');",
  "s.async=true;",
  "s.src='https://www.googletagmanager.com/gtag/js?id=",
  MEASUREMENT_ID,
  "';",
  "d.head.appendChild(s);",
  "g('js',new Date());",
  "g('config','",
  MEASUREMENT_ID,
  "',{send_page_view:false,cookie_domain:'none',allow_google_signals:false,allow_ad_personalization_signals:false});",
  "function pv(){var part=location.pathname==='/'?'home':(location.pathname.split('/')[1]||'home');",
  "g('event','page_view',{page_category:part,practice_specialty:'none'});}",
  "pv();",
  "var h=history.pushState;",
  "history.pushState=function(){var r=h.apply(this,arguments);setTimeout(pv,0);return r;};",
  "})();",
].join("");

const RECORDER = [
  "(function(){",
  "var KEY='__ra_tx';",
  "var G=/(^|\\.)(google-analytics\\.com|analytics\\.google\\.com|googletagmanager\\.com|doubleclick\\.net|googleadservices\\.com|googlesyndication\\.com)$/i;",
  "var GC=/^(www\\.)?google\\.com(\\.au)?$/i;",
  "var GP=/^\\/(g|ccm|pagead|ads)\\//;",
  "function classify(u){",
  "if(G.test(u.hostname)){return (u.pathname==='/gtm.js'||u.pathname==='/gtag/js')?'script':'measurement';}",
  "if(GC.test(u.hostname)&&GP.test(u.pathname))return 'measurement';",
  "return '';",
  "}",
  "function bodyText(body){",
  "if(typeof body==='string')return body;",
  "if(typeof URLSearchParams!=='undefined'&&body instanceof URLSearchParams)return body.toString();",
  "return '';",
  "}",
  "function rec(kind,url,body){",
  "try{",
  "var raw=typeof url==='string'?url:(url&&typeof url.href==='string'?url.href:(url&&typeof url.url==='string'?url.url:''));",
  "if(!raw)return;",
  "var u=new URL(String(raw),location.href);",
  "var cls=classify(u);",
  "if(!cls)return;",
  "var ens=[],cats=[],paths=[],titles=[];",
  "var s=bodyText(body)+'&'+u.search.slice(1);",
  "s.replace(/(?:^|&|\\n)en=([A-Za-z0-9_]+)/g,function(_,e){ens.push(e);return '';});",
  "s.replace(/(?:^|&|\\n)ep\\.page_category=([A-Za-z0-9_-]+)/g,function(_,e){cats.push(e);return '';});",
  "s.replace(/(?:^|&|\\n)dt=([^&\\n]+)/g,function(_,e){try{titles.push(decodeURIComponent(e).slice(0,80));}catch(err){}return '';});",
  "s.replace(/(?:^|&|\\n)dl=([^&\\n]+)/g,function(_,v){try{paths.push(new URL(decodeURIComponent(v)).pathname);}catch(err){}return '';});",
  "var a=JSON.parse(sessionStorage.getItem(KEY)||'[]');",
  "a.push({t:Date.now(),kind:kind,host:u.hostname,path:u.pathname,cls:cls,en:ens,cat:cats,paths:paths,title:titles,vis:document.visibilityState});",
  "sessionStorage.setItem(KEY,JSON.stringify(a));",
  "}catch(err){}",
  "}",
  "var of=window.fetch;",
  "window.fetch=function(){",
  "var init=arguments[1];",
  "rec('fetch'+(init&&init.keepalive?'-keepalive':''),arguments[0],init&&init.body);",
  "return of.apply(this,arguments);",
  "};",
  "var ob=navigator.sendBeacon;",
  "if(typeof ob==='function'){",
  "navigator.sendBeacon=function(){",
  "rec('beacon',arguments[0],arguments[1]);",
  "return ob.apply(this,arguments);",
  "};",
  "}",
  "})();",
].join("");

type TxEntry = {
  t: number;
  kind: string;
  host: string;
  path: string;
  cls: "measurement" | "script";
  en: string[];
  cat: string[];
  paths: string[];
  title: string[];
  vis: string;
};

type PageState = {
  tx: TxEntry[];
  tSpa: number;
  tDecline: number;
  tNav: number;
  tEvent: number;
  nav: string;
  gtmEl: boolean;
  analytics: string;
  googleCookieNames: string[];
  gaDisableStored: boolean;
  gaDisableFlag: boolean;
};

type Routed = {
  t: number;
  host: string;
  path: string;
  action: "script" | "continue";
};

type ProxyHit = {
  t: number;
  host: string;
  kind: "connect" | "http";
};

type Opened = {
  context: BrowserContext;
  page: Page;
  routed: Routed[];
};

let librarySha256 = "";
let libraryBytes = 0;
let gtagBody: Buffer;
let proxy: {
  hits: ProxyHit[];
  forwarded: number;
  close: () => Promise<void>;
};

function isMeasurementHost(host: string): boolean {
  return MEASUREMENT_HOST.test(host) || GOOGLE_COM_HOST.test(host);
}

function isPricing(entry: TxEntry): boolean {
  return (
    entry.cls === "measurement" &&
    entry.en.includes("page_view") &&
    (entry.cat.includes("pricing") || entry.paths.includes("/pricing"))
  );
}

function isHome(entry: TxEntry): boolean {
  return (
    entry.cls === "measurement" &&
    entry.en.includes("page_view") &&
    (entry.cat.includes("home") || entry.paths.includes("/"))
  );
}

function isEvent(entry: TxEntry, name: string): boolean {
  return entry.cls === "measurement" && entry.en.includes(name);
}

function safeHit(entry: TxEntry, origin: number) {
  return {
    dt: entry.t - origin,
    kind: entry.kind,
    host: entry.host,
    path: entry.path,
    cls: entry.cls,
    en: entry.en,
    cat: entry.cat,
    paths: entry.paths,
    title: entry.title,
    vis: entry.vis,
  };
}

function printCase(payload: Record<string, unknown>) {
  console.log(
    `WITHDRAWAL_FLUSH ${JSON.stringify({ librarySha256, ...payload })}`
  );
}

const ACCEPTED_LIBRARY_SHA256 =
  "150c4fef708144d8cefaeed3eec52ed8dabb55969e1f05c26c189b607e4e6333";
const ACCEPTED_LIBRARY_BYTES = 491760;

function readLibrary(): Buffer {
  let bytes: Buffer;
  try {
    bytes = readFileSync(LIBRARY_PATH);
  } catch (error) {
    const code =
      error instanceof Error && "code" in error
        ? String((error as { code?: unknown }).code)
        : "unknown";
    throw new Error(
      `Withdrawal-flush Google library fixture is unavailable at ${LIBRARY_PATH} (${code}). The run fails closed. Set RIVER_WITHDRAWAL_GTAG_PATH or place the library at that path. Accepted validation fingerprint sha256 ${ACCEPTED_LIBRARY_SHA256} (${ACCEPTED_LIBRARY_BYTES} bytes).`
    );
  }
  if (bytes.length === 0) {
    throw new Error(
      `Withdrawal-flush Google library fixture at ${LIBRARY_PATH} is empty. The run fails closed.`
    );
  }
  librarySha256 = createHash("sha256").update(bytes).digest("hex");
  libraryBytes = bytes.length;
  console.log(
    `gtag library sha256 ${librarySha256} bytes ${libraryBytes} path ${LIBRARY_PATH} accepted fingerprint ${ACCEPTED_LIBRARY_SHA256} ${librarySha256 === ACCEPTED_LIBRARY_SHA256 ? "match" : "different"}`
  );
  return bytes;
}

function startRefusingProxy(port: number) {
  const hits: ProxyHit[] = [];
  const state = { forwarded: 0 };
  const server = http.createServer((request, response) => {
    const host = String(request.headers.host ?? "").split(":")[0];
    hits.push({ t: Date.now(), host, kind: "http" });
    response.writeHead(502, { "content-type": "text/plain" });
    response.end("refused");
  });
  server.on("connect", (request, socket) => {
    const host = String(request.url ?? "").split(":")[0];
    hits.push({ t: Date.now(), host, kind: "connect" });
    socket.end("HTTP/1.1 403 Forbidden\r\n\r\n");
  });
  return new Promise<typeof proxy>((resolve) => {
    server.listen(port, "127.0.0.1", () => {
      resolve({
        hits,
        get forwarded() {
          return state.forwarded;
        },
        close: () =>
          new Promise<void>((done) => {
            server.close(() => done());
          }),
      });
    });
  });
}

async function openContext(browser: Browser): Promise<Opened> {
  const routed: Routed[] = [];
  const context = await browser.newContext({
    ignoreHTTPSErrors: true,
    serviceWorkers: "block",
    proxy: {
      server: `http://127.0.0.1:${PROXY_PORT}`,
      bypass:
        "riveraftercare.com.au,app.riveraftercare.com.au,demo.riveraftercare.com.au,127.0.0.1,localhost",
    },
  });
  await context.addInitScript(RECORDER);
  // Match only Google hosts. A catch-all continue() re-enters this handler.
  // fallback() lets the browser send the request, so the refusing proxy can see it.
  await context.route(
    /google-analytics\.com|analytics\.google\.com|googletagmanager\.com|doubleclick\.net|googleadservices\.com|googlesyndication\.com|google\.com/,
    async (route) => {
      const url = new URL(route.request().url());
      if (
        url.hostname === "www.googletagmanager.com" &&
        SCRIPT_GET.test(url.pathname)
      ) {
        routed.push({
          t: Date.now(),
          host: url.hostname,
          path: url.pathname,
          action: "script",
        });
        await route.fulfill({
          status: 200,
          contentType: "application/javascript",
          body: url.pathname === "/gtm.js" ? STAND_IN : gtagBody,
        });
        return;
      }
      routed.push({
        t: Date.now(),
        host: url.hostname,
        path: url.pathname,
        action: "continue",
      });
      await route.fallback();
    }
  );
  const page = await context.newPage();
  return { context, page, routed };
}

async function openCase(browser: Browser): Promise<Opened> {
  const opened = await openContext(browser);
  const { page } = opened;
  console.log("openCase: navigating");
  await page.goto(`${BASE}/`, {
    waitUntil: "domcontentloaded",
    timeout: 30_000,
  });
  console.log("openCase: document loaded");
  const locationFacts = await page.evaluate(() => ({
    hostname: location.hostname,
    port: location.port,
    protocol: location.protocol,
  }));
  expect(locationFacts).toEqual({
    hostname: "riveraftercare.com.au",
    port: "",
    protocol: "https:",
  });
  await page.getByRole("button", { name: "Accept analytics" }).click();
  await page.waitForFunction(
    () => !!document.querySelector('script[src*="googletagmanager.com/gtm.js"]')
  );
  await page.waitForFunction(
    () =>
      typeof (window as Window & { google_tag_data?: unknown })
        .google_tag_data === "object",
    undefined,
    { timeout: 15_000 }
  );
  await page.waitForTimeout(1500);
  return opened;
}

async function readState(page: Page): Promise<PageState> {
  return page.evaluate((consentKey) => {
    const tx = JSON.parse(
      sessionStorage.getItem("__ra_tx") || "[]"
    ) as PageState["tx"];
    const navigation = performance.getEntriesByType("navigation")[0] as
      PerformanceNavigationTiming | undefined;
    let analytics = "";
    try {
      const parsed = JSON.parse(localStorage.getItem(consentKey) || "null") as {
        analytics?: unknown;
      } | null;
      analytics = typeof parsed?.analytics === "string" ? parsed.analytics : "";
    } catch {
      analytics = "";
    }
    const names = document.cookie
      .split(";")
      .map((part) => part.split("=")[0]?.trim() ?? "")
      .filter(Boolean);
    const storedKeys = [
      ...Object.keys(localStorage),
      ...Object.keys(sessionStorage),
    ];
    return {
      tx,
      tSpa: Number(sessionStorage.getItem("__ra_tspa") || "0"),
      tDecline: Number(sessionStorage.getItem("__ra_tdecline") || "0"),
      tNav: Number(sessionStorage.getItem("__ra_tnav") || "0"),
      tEvent: Number(sessionStorage.getItem("__ra_tevent") || "0"),
      nav: navigation?.type ?? "",
      gtmEl: !!document.querySelector(
        'script[src*="googletagmanager.com/gtm.js"],script#river-aftercare-gtm'
      ),
      analytics,
      googleCookieNames: names.filter((name) =>
        /^(_ga|_gid|_gat|_gcl)/.test(name)
      ),
      gaDisableStored: storedKeys.some((key) => key.includes("ga-disable")),
      gaDisableFlag:
        (window as unknown as Record<string, unknown>)[
          "ga-disable-G-K1KZ2H8Y84"
        ] === true,
    };
  }, CONSENT_KEY);
}

async function armDeclineAfterSpa(page: Page, delay: number) {
  await page.getByRole("button", { name: "Privacy preferences" }).click();
  const decline = page.getByRole("button", {
    name: "Decline optional analytics",
  });
  await decline.waitFor({ state: "visible" });
  await decline.evaluate((button, scheduled) => {
    const original = history.pushState.bind(history);
    history.pushState = function (this: History, ...args) {
      const result = Reflect.apply(original, this, args);
      history.pushState = original;
      sessionStorage.setItem("__ra_tspa", String(Date.now()));
      window.setTimeout(() => {
        sessionStorage.setItem("__ra_tdecline", String(Date.now()));
        if (button instanceof HTMLElement) {
          button.click();
        }
      }, scheduled);
      return result;
    } as History["pushState"];
    document.querySelectorAll("[inert]").forEach((node) => {
      node.removeAttribute("inert");
    });
    const link = document.querySelector('a[href="/pricing"]');
    if (!(link instanceof HTMLAnchorElement)) {
      throw new Error("pricing link missing");
    }
    link.click();
  }, delay);
}

async function spaToPricing(page: Page) {
  await page.evaluate(() => {
    const original = history.pushState.bind(history);
    history.pushState = function (this: History, ...args) {
      const result = Reflect.apply(original, this, args);
      history.pushState = original;
      sessionStorage.setItem("__ra_tspa", String(Date.now()));
      return result;
    } as History["pushState"];
    const link = document.querySelector('a[href="/pricing"]');
    if (!(link instanceof HTMLAnchorElement)) {
      throw new Error("pricing link missing");
    }
    link.click();
  });
  await page.waitForFunction(
    () => Number(sessionStorage.getItem("__ra_tspa") || "0") > 0,
    undefined,
    { timeout: 10_000 }
  );
  await page.waitForTimeout(300);
}

function observersAfter(state: PageState, routed: Routed[]) {
  const origin = state.tDecline;
  const recorded = state.tx.filter(
    (entry) => entry.t >= origin && entry.cls === "measurement"
  );
  const scripts = [
    ...state.tx.filter((entry) => entry.t >= origin && entry.cls === "script"),
    ...routed.filter((entry) => entry.t >= origin && entry.action === "script"),
  ];
  const continued = routed.filter(
    (entry) => entry.t >= origin && entry.action === "continue"
  );
  const proxyMeasurement = proxy.hits.filter(
    (hit) => hit.t >= origin && isMeasurementHost(hit.host)
  );
  const proxyGtm = proxy.hits.filter(
    (hit) => hit.t >= origin && GTM_HOST.test(hit.host)
  );
  return { recorded, scripts, continued, proxyMeasurement, proxyGtm };
}

test.beforeAll(async () => {
  new Function(STAND_IN);
  new Function(RECORDER);
  gtagBody = readLibrary();
  proxy = await startRefusingProxy(PROXY_PORT);
});

test.afterAll(async () => {
  await proxy?.close();
});

test("independent proxy observes pass-through measurement and refuses external network", async ({
  browser,
}) => {
  const opened = await openCase(browser);
  try {
    proxy.hits.length = 0;
    await opened.page.evaluate(() => {
      sessionStorage.setItem("__ra_tx", "[]");
    });
    const probe = await opened.page.evaluate(async () => {
      const measurement =
        "https://www.google-analytics.com/g/collect?en=page_view";
      let fetchFailed = false;
      try {
        await fetch(measurement, {
          method: "POST",
          mode: "no-cors",
          keepalive: true,
        });
      } catch {
        fetchFailed = true;
      }
      let beaconQueued = false;
      try {
        beaconQueued = navigator.sendBeacon(measurement, "");
      } catch {
        beaconQueued = false;
      }
      let externalFailed = false;
      try {
        await fetch("https://example.com/withdrawal-flush-isolation", {
          method: "GET",
          mode: "no-cors",
        });
      } catch {
        externalFailed = true;
      }
      return { fetchFailed, beaconQueued, externalFailed };
    });
    await opened.page.waitForTimeout(500);
    const state = await readState(opened.page);
    const recordedMeasurement = state.tx.filter(
      (entry) => entry.cls === "measurement"
    );
    const proxyMeasurement = proxy.hits.filter((hit) =>
      isMeasurementHost(hit.host)
    );
    const proxyExternal = proxy.hits.filter(
      (hit) => hit.host === "example.com"
    );
    printCase({
      case: "independent-proxy",
      fetchFailed: probe.fetchFailed,
      beaconQueued: probe.beaconQueued,
      externalFailed: probe.externalFailed,
      recorded: recordedMeasurement.map((entry) => safeHit(entry, entry.t)),
      proxyMeasurement: proxyMeasurement.map((hit) => hit.host),
      proxyExternal: proxyExternal.map((hit) => hit.host),
      forwarded: proxy.forwarded,
    });
    expect(
      recordedMeasurement.length,
      "pass-through recorder must see the measurement call"
    ).toBeGreaterThan(0);
    expect(
      proxyMeasurement.length,
      "refusing proxy must see the same measurement attempt"
    ).toBeGreaterThan(0);
    expect(probe.externalFailed, "external network must fail closed").toBe(
      true
    );
    expect(proxyExternal.length).toBeGreaterThan(0);
    expect(proxy.forwarded, "proxy must not open an upstream connection").toBe(
      0
    );
  } finally {
    await opened.context.close();
  }
});

for (const delay of [...DELAYS_MS, 5600]) {
  test(`Decline ${delay} ms after SPA navigation sends no measurement`, async ({
    browser,
  }) => {
    proxy.hits.length = 0;
    const opened = await openCase(browser);
    try {
      await armDeclineAfterSpa(opened.page, delay);
      await opened.page.waitForFunction(
        () =>
          (
            performance.getEntriesByType(
              "navigation"
            )[0] as PerformanceNavigationTiming
          ).type === "reload",
        undefined,
        { timeout: 20_000 }
      );
      await opened.page.waitForLoadState("load");
      await opened.page.waitForTimeout(6500);
      const state = await readState(opened.page);
      const measured = state.tDecline - state.tSpa;
      const before = state.tx.filter((entry) => entry.t < state.tDecline);
      const pricingBefore = before.filter(isPricing);
      const homeBefore = before.filter(isHome);
      const seen = observersAfter(state, opened.routed);
      printCase({
        case: "decline",
        delay,
        measuredIntervalMs: measured,
        reload: state.nav,
        analytics: state.analytics,
        gtm: state.gtmEl,
        googleCookieNames: state.googleCookieNames,
        gaDisableStored: state.gaDisableStored,
        gaDisableFlag: state.gaDisableFlag,
        pricingBefore: pricingBefore.length,
        homeBefore: homeBefore.length,
        recordedAfter: seen.recorded.map((entry) =>
          safeHit(entry, state.tDecline)
        ),
        proxyAfter: seen.proxyMeasurement.map((hit) => ({
          dt: hit.t - state.tDecline,
          host: hit.host,
          kind: hit.kind,
        })),
        routeAfter: seen.continued.map((entry) => ({
          dt: entry.t - state.tDecline,
          host: entry.host,
          path: entry.path,
        })),
        scriptsAfter: seen.scripts,
        gtmHostAfter: seen.proxyGtm.map((hit) => ({
          dt: hit.t - state.tDecline,
          host: hit.host,
        })),
      });
      if (seen.scripts.length > 0 || seen.proxyGtm.length > 0) {
        console.log(
          "OPEN_QUESTION script or tag-host activity after withdrawal is recorded separately and is not treated as resolved"
        );
      }
      expect(state.nav, "Decline must reload the document").toBe("reload");
      expect(state.analytics).toBe("denied");
      expect(state.gtmEl, "no container after the reload").toBe(false);
      expect(state.googleCookieNames).toEqual([]);
      expect(state.gaDisableStored).toBe(false);
      expect(state.gaDisableFlag).toBe(false);
      expect(
        Math.abs(measured - delay),
        "withdrawal interval must be the measured delay"
      ).toBeLessThan(INTERVAL_TOLERANCE_MS);
      if (QUEUED_DELAYS.has(delay)) {
        expect(
          pricingBefore,
          "Pricing page_view must still be queued at the measured withdrawal"
        ).toEqual([]);
      }
      if (delay === 5600) {
        expect(
          homeBefore.length,
          "Home page_view flushed before Decline"
        ).toBeGreaterThan(0);
        expect(
          pricingBefore.length,
          "Pricing page_view flushed by the timer before Decline"
        ).toBeGreaterThan(0);
      }
      expect(seen.recorded, "recorder measurement after Decline").toEqual([]);
      expect(seen.proxyMeasurement, "proxy measurement after Decline").toEqual(
        []
      );
      expect(
        seen.continued,
        "route-observed measurement after Decline"
      ).toEqual([]);
    } finally {
      await opened.context.close();
    }
  });
}

test("no withdrawal flushes the queued Pricing page_view at unload", async ({
  browser,
}) => {
  proxy.hits.length = 0;
  const opened = await openCase(browser);
  try {
    await spaToPricing(opened.page);
    const queued = await readState(opened.page);
    const pricingQueued = queued.tx.filter(isPricing);
    await opened.page.evaluate(() => {
      sessionStorage.setItem("__ra_tnav", String(Date.now()));
    });
    await opened.page.goto(`${BASE}/contact`, { waitUntil: "load" });
    await opened.page.waitForTimeout(1500);
    const state = await readState(opened.page);
    const pricingFlush = state.tx.filter(
      (entry) => entry.t >= state.tNav && isPricing(entry)
    );
    const homeFlush = state.tx.filter(
      (entry) => entry.t >= state.tNav && isHome(entry)
    );
    const contactFlush = state.tx.filter(
      (entry) =>
        entry.t >= state.tNav &&
        entry.cls === "measurement" &&
        entry.en.includes("page_view") &&
        (entry.cat.includes("contact") || entry.paths.includes("/contact"))
    );
    printCase({
      case: "no-withdrawal",
      pricingQueuedBeforeNavigation: pricingQueued.length,
      pricingFlushedAtUnload: pricingFlush.map((entry) =>
        safeHit(entry, state.tNav)
      ),
      homeAtUnload: homeFlush.length,
      contactAfterLoad: contactFlush.length,
      analytics: state.analytics,
    });
    expect(state.analytics).toBe("granted");
    expect(
      pricingQueued,
      "Pricing page_view must still be queued before unload"
    ).toEqual([]);
    expect(
      pricingFlush.length,
      "queued Pricing page_view flushed at unload"
    ).toBeGreaterThan(0);
    expect(
      pricingFlush.every(
        (entry) =>
          entry.cat.includes("pricing") || entry.paths.includes("/pricing")
      ),
      "only a Pricing page_view satisfies this check"
    ).toBe(true);
    expect(
      contactFlush.some((entry) => pricingFlush.includes(entry)),
      "Contact page_view does not satisfy this check"
    ).toBe(false);
  } finally {
    await opened.context.close();
  }
});

test("withdrawal suppresses a queued pricing_cta_click", async ({
  browser,
}) => {
  proxy.hits.length = 0;
  const opened = await openCase(browser);
  try {
    await opened.page
      .getByRole("button", { name: "Privacy preferences" })
      .click();
    const decline = opened.page.getByRole("button", {
      name: "Decline optional analytics",
    });
    await decline.waitFor({ state: "visible" });
    await decline.evaluate((button) => {
      const gtag = (window as Window & { gtag?: (...args: unknown[]) => void })
        .gtag;
      if (typeof gtag !== "function") {
        throw new Error("gtag missing");
      }
      sessionStorage.setItem("__ra_tevent", String(Date.now()));
      gtag("event", "pricing_cta_click", {
        page_category: "pricing",
        practice_specialty: "none",
      });
      window.setTimeout(() => {
        sessionStorage.setItem("__ra_tdecline", String(Date.now()));
        if (button instanceof HTMLElement) {
          button.click();
        }
      }, 1120);
    });
    await opened.page.waitForFunction(
      () =>
        (
          performance.getEntriesByType(
            "navigation"
          )[0] as PerformanceNavigationTiming
        ).type === "reload",
      undefined,
      { timeout: 20_000 }
    );
    await opened.page.waitForLoadState("load");
    await opened.page.waitForTimeout(6500);
    const state = await readState(opened.page);
    const measured = state.tDecline - state.tEvent;
    const leadBefore = state.tx.filter(
      (entry) => entry.t < state.tDecline && isEvent(entry, "pricing_cta_click")
    );
    const seen = observersAfter(state, opened.routed);
    printCase({
      case: "pricing-cta",
      measuredIntervalMs: measured,
      leadBefore: leadBefore.length,
      recordedAfter: seen.recorded.map((entry) =>
        safeHit(entry, state.tDecline)
      ),
      proxyAfter: seen.proxyMeasurement.map((hit) => hit.host),
      scriptsAfter: seen.scripts,
      analytics: state.analytics,
      reload: state.nav,
    });
    if (seen.scripts.length > 0 || seen.proxyGtm.length > 0) {
      console.log(
        "OPEN_QUESTION script or tag-host activity after withdrawal is recorded separately and is not treated as resolved"
      );
    }
    expect(Math.abs(measured - 1120)).toBeLessThan(INTERVAL_TOLERANCE_MS);
    expect(
      leadBefore,
      "pricing_cta_click must still be queued at the measured withdrawal"
    ).toEqual([]);
    expect(state.nav).toBe("reload");
    expect(state.analytics).toBe("denied");
    expect(seen.recorded).toEqual([]);
    expect(seen.proxyMeasurement).toEqual([]);
    expect(seen.continued).toEqual([]);
  } finally {
    await opened.context.close();
  }
});

test("cross-tab storage withdrawal suppresses the queued Pricing page_view", async ({
  browser,
}) => {
  proxy.hits.length = 0;
  const opened = await openCase(browser);
  try {
    await spaToPricing(opened.page);
    const queued = await readState(opened.page);
    expect(queued.tx.filter(isPricing)).toEqual([]);
    await opened.page.evaluate((key) => {
      window.addEventListener(
        "storage",
        (event) => {
          if (event.key === key) {
            sessionStorage.setItem("__ra_tdecline", String(Date.now()));
          }
        },
        true
      );
    }, CONSENT_KEY);
    const other = await opened.context.newPage();
    await other.goto(`${BASE}/privacy`, { waitUntil: "domcontentloaded" });
    await other.evaluate((key) => {
      const now = Date.now();
      localStorage.setItem(
        key,
        JSON.stringify({
          v: 1,
          analytics: "denied",
          updatedAt: new Date(now).toISOString(),
          expiresAt: new Date(now + 180 * 24 * 60 * 60 * 1000).toISOString(),
        })
      );
    }, CONSENT_KEY);
    await opened.page.waitForFunction(
      () =>
        (
          performance.getEntriesByType(
            "navigation"
          )[0] as PerformanceNavigationTiming
        ).type === "reload",
      undefined,
      { timeout: 15_000 }
    );
    await opened.page.waitForLoadState("load");
    await opened.page.waitForTimeout(2000);
    const state = await readState(opened.page);
    const seen = observersAfter(state, opened.routed);
    printCase({
      case: "storage",
      analytics: state.analytics,
      reload: state.nav,
      recordedAfter: seen.recorded.map((entry) =>
        safeHit(entry, state.tDecline)
      ),
      proxyAfter: seen.proxyMeasurement.map((hit) => hit.host),
    });
    expect(state.nav).toBe("reload");
    expect(state.analytics).toBe("denied");
    expect(state.gtmEl).toBe(false);
    expect(seen.recorded).toEqual([]);
    expect(seen.proxyMeasurement).toEqual([]);
    await other.close();
  } finally {
    await opened.context.close();
  }
});

test("bfcache pageshow withdrawal suppresses the queued Pricing page_view", async ({
  browser,
}) => {
  proxy.hits.length = 0;
  const opened = await openCase(browser);
  try {
    await spaToPricing(opened.page);
    const queued = await readState(opened.page);
    expect(queued.tx.filter(isPricing)).toEqual([]);
    await opened.page.evaluate((key) => {
      const now = Date.now();
      localStorage.setItem(
        key,
        JSON.stringify({
          v: 1,
          analytics: "denied",
          updatedAt: new Date(now).toISOString(),
          expiresAt: new Date(now + 180 * 24 * 60 * 60 * 1000).toISOString(),
        })
      );
      sessionStorage.setItem("__ra_tdecline", String(Date.now()));
      window.dispatchEvent(
        new PageTransitionEvent("pageshow", { persisted: true })
      );
    }, CONSENT_KEY);
    await opened.page.waitForFunction(
      () =>
        (
          performance.getEntriesByType(
            "navigation"
          )[0] as PerformanceNavigationTiming
        ).type === "reload",
      undefined,
      { timeout: 15_000 }
    );
    await opened.page.waitForLoadState("load");
    await opened.page.waitForTimeout(2000);
    const state = await readState(opened.page);
    const seen = observersAfter(state, opened.routed);
    printCase({
      case: "bfcache",
      analytics: state.analytics,
      reload: state.nav,
      recordedAfter: seen.recorded.map((entry) =>
        safeHit(entry, state.tDecline)
      ),
      proxyAfter: seen.proxyMeasurement.map((hit) => hit.host),
    });
    expect(state.nav).toBe("reload");
    expect(state.analytics).toBe("denied");
    expect(seen.recorded).toEqual([]);
    expect(seen.proxyMeasurement).toEqual([]);
  } finally {
    await opened.context.close();
  }
});

test("hidden visibility and pagehide withdrawal suppress a queued hit", async ({
  browser,
}) => {
  proxy.hits.length = 0;
  const opened = await openCase(browser);
  try {
    await spaToPricing(opened.page);
    const queued = await readState(opened.page);
    expect(queued.tx.filter(isPricing)).toEqual([]);
    const probe = await opened.page.evaluate(async (key) => {
      const now = Date.now();
      localStorage.setItem(
        key,
        JSON.stringify({
          v: 1,
          analytics: "denied",
          updatedAt: new Date(now).toISOString(),
          expiresAt: new Date(now + 180 * 24 * 60 * 60 * 1000).toISOString(),
        })
      );
      sessionStorage.setItem("__ra_tdecline", String(Date.now()));
      Object.defineProperty(document, "visibilityState", {
        configurable: true,
        get: () => "hidden",
      });
      document.dispatchEvent(new Event("visibilitychange"));
      window.dispatchEvent(new Event("pagehide"));
      try {
        const response = await fetch(
          "https://www.google-analytics.com/g/collect?en=page_view",
          { method: "POST", keepalive: true }
        );
        return { failed: false, status: response.status };
      } catch {
        return { failed: true, status: 0 };
      }
    }, CONSENT_KEY);
    await opened.page.waitForTimeout(1500);
    const state = await readState(opened.page);
    const seen = observersAfter(state, opened.routed);
    printCase({
      case: "visibility-pagehide",
      probe,
      recordedAfter: seen.recorded.map((entry) =>
        safeHit(entry, state.tDecline)
      ),
      proxyAfter: seen.proxyMeasurement.map((hit) => hit.host),
    });
    expect(probe).toEqual({ failed: false, status: 204 });
    expect(seen.recorded).toEqual([]);
    expect(seen.proxyMeasurement).toEqual([]);
  } finally {
    await opened.context.close();
  }
});

test("granted consent keeps analytics through lifecycle and storage events", async ({
  browser,
}) => {
  proxy.hits.length = 0;
  const opened = await openCase(browser);
  try {
    await spaToPricing(opened.page);
    const queued = await readState(opened.page);
    expect(
      queued.tx.filter(isPricing),
      "Pricing page_view still queued"
    ).toEqual([]);
    const other = await opened.context.newPage();
    await other.goto(`${BASE}/privacy`, { waitUntil: "domcontentloaded" });
    await other.evaluate((key) => {
      const now = Date.now();
      const current = localStorage.getItem(key);
      localStorage.setItem(key, current ?? "");
      localStorage.setItem(
        key,
        JSON.stringify({
          v: 1,
          analytics: "granted",
          updatedAt: new Date(now).toISOString(),
          expiresAt: new Date(now + 180 * 24 * 60 * 60 * 1000).toISOString(),
        })
      );
    }, CONSENT_KEY);
    await opened.page.waitForTimeout(300);
    const flushed = await opened.page.evaluate(async () => {
      sessionStorage.setItem("__ra_tflush", String(Date.now()));
      document.dispatchEvent(new Event("visibilitychange"));
      window.dispatchEvent(
        new PageTransitionEvent("pageshow", { persisted: true })
      );
      window.dispatchEvent(new Event("pagehide"));
      let failed = false;
      let status = 0;
      try {
        const response = await fetch(
          "https://www.google-analytics.com/g/collect?en=page_view",
          { method: "POST", mode: "no-cors", keepalive: true }
        );
        status = response.status;
      } catch {
        failed = true;
      }
      return {
        failed,
        status,
        tFlush: Number(sessionStorage.getItem("__ra_tflush") || "0"),
        analytics: (() => {
          try {
            return (
              (
                JSON.parse(
                  localStorage.getItem("river-aftercare:analytics-consent") ||
                    "null"
                ) as {
                  analytics?: string;
                } | null
              )?.analytics ?? ""
            );
          } catch {
            return "";
          }
        })(),
      };
    });
    await opened.page.waitForTimeout(1000);
    const state = await readState(opened.page);
    const pricingFlush = state.tx.filter(
      (entry) => entry.t >= flushed.tFlush && isPricing(entry)
    );
    const proxyFlush = proxy.hits.filter(
      (hit) => hit.t >= flushed.tFlush && isMeasurementHost(hit.host)
    );
    printCase({
      case: "granted-lifecycle",
      analytics: flushed.analytics,
      probeFailed: flushed.failed,
      probeStatus: flushed.status,
      pricingFlushed: pricingFlush.map((entry) =>
        safeHit(entry, flushed.tFlush)
      ),
      proxyHosts: proxyFlush.map((hit) => hit.host),
      nav: state.nav,
    });
    expect(flushed.analytics).toBe("granted");
    expect(state.nav).not.toBe("reload");
    expect(
      flushed.failed,
      "guard must not swallow while consent stays granted"
    ).toBe(true);
    expect(
      pricingFlush.length,
      "queued Pricing page_view still flushes"
    ).toBeGreaterThan(0);
    expect(proxyFlush.length).toBeGreaterThan(0);
    await other.close();
  } finally {
    await opened.context.close();
  }
});

test("restricted surfaces load no Google tag", async ({ browser }) => {
  const targets = [
    `${BASE}/privacy`,
    `${BASE}/terms`,
    "https://app.riveraftercare.com.au/",
    "https://demo.riveraftercare.com.au/",
  ];
  for (const target of targets) {
    proxy.hits.length = 0;
    const opened = await openContext(browser);
    try {
      const response = await opened.page.goto(target, {
        waitUntil: "domcontentloaded",
        timeout: 30_000,
      });
      await opened.page.waitForTimeout(500);
      const facts = await opened.page.evaluate(() => ({
        gtm: !!document.querySelector(
          'script[src*="googletagmanager.com/gtm.js"],script#river-aftercare-gtm'
        ),
        tx: JSON.parse(sessionStorage.getItem("__ra_tx") || "[]") as TxEntry[],
      }));
      const measurement = proxy.hits.filter((hit) =>
        isMeasurementHost(hit.host)
      );
      const scripts = opened.routed.filter(
        (entry) => entry.action === "script"
      );
      printCase({
        case: "restricted",
        targetHost: new URL(target).hostname,
        targetPath: new URL(target).pathname,
        status: response?.status() ?? 0,
        gtm: facts.gtm,
        recorded: facts.tx.length,
        proxyMeasurement: measurement.length,
        scripts: scripts.length,
      });
      expect(facts.gtm).toBe(false);
      expect(facts.tx.filter((entry) => entry.cls === "measurement")).toEqual(
        []
      );
      expect(measurement).toEqual([]);
      expect(scripts).toEqual([]);
    } finally {
      await opened.context.close();
    }
  }
});
