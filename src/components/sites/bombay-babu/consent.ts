/**
 * Cookie consent (GDPR): the choice is stored per category, and the source site's third-party
 * scripts load only for the categories the visitor accepted. Nothing optional runs before that.
 *
 * - analytics:     Google Tag Manager GTM-MBHBXJ72 and Google tag GT-5TPP42V2 (Site Kit)
 * - advertisement: Meta Pixel 1131397657711092
 * - functional:    Insighto AI chat widget
 */

export interface Consent {
  functional: boolean;
  analytics: boolean;
  advertisement: boolean;
}

const KEY = "bb-cookie-consent";
const EVENT = "bb-consent-change";
const GTM_ID = "GTM-MBHBXJ72";
const GTAG_ID = "GT-5TPP42V2";
const PIXEL_ID = "1131397657711092";
const INSIGHTO_WIDGET = "0191d49f-0d52-7734-98c2-8ee663a6ced4";

let cachedRaw: string | null | undefined;
let cached: Consent | undefined;

/** The stored choice, or undefined when the visitor has not decided yet. Stable between calls. */
export function readConsent(): Consent | undefined {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    /* storage blocked */
  }
  if (raw === cachedRaw) return cached;
  cachedRaw = raw;
  cached = undefined;
  if (raw) {
    try {
      const v = JSON.parse(raw) as Partial<Consent>;
      cached = { functional: !!v.functional, analytics: !!v.analytics, advertisement: !!v.advertisement };
    } catch {
      // older builds stored "accepted" / "rejected"
      const on = raw === "accepted";
      if (raw === "accepted" || raw === "rejected") cached = { functional: on, analytics: on, advertisement: on };
    }
  }
  return cached;
}

export function saveConsent(c: Consent) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...c, date: new Date().toISOString() }));
  } catch {
    /* storage blocked: the choice lasts for this page view */
    cachedRaw = JSON.stringify(c);
    cached = c;
  }
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeConsent(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

type W = Window & { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void; fbq?: unknown; insighto_ai_widget_id?: string };

function addScript(id: string, src: string) {
  if (document.getElementById(id)) return;
  const s = document.createElement("script");
  s.id = id;
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}

function addStylesheet(id: string, href: string) {
  if (document.getElementById(id)) return;
  const l = document.createElement("link");
  l.id = id;
  l.rel = "stylesheet";
  l.href = href;
  document.head.appendChild(l);
}

/** Loads what the visitor accepted. Withdrawing consent stops future loads (and clears GA cookies). */
export function applyConsent(c: Consent) {
  const w = window as W;
  w.dataLayer = w.dataLayer || [];
  if (!w.gtag) {
    w.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      w.dataLayer!.push(arguments);
    };
  }
  const state = (on: boolean) => (on ? "granted" : "denied");
  w.gtag("consent", document.getElementById("bb-gtm") ? "update" : "default", {
    analytics_storage: state(c.analytics),
    ad_storage: state(c.advertisement),
    ad_user_data: state(c.advertisement),
    ad_personalization: state(c.advertisement),
    functionality_storage: state(c.functional),
  });

  if (c.analytics) {
    w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    addScript("bb-gtm", `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`);
    addScript("bb-gtag", `https://www.googletagmanager.com/gtag/js?id=${GTAG_ID}`);
    w.gtag("js", new Date());
    w.gtag("config", GTAG_ID);
  } else {
    // remove Google Analytics cookies set under an earlier consent
    for (const name of document.cookie.split(";").map((p) => p.split("=")[0].trim())) {
      if (/^_ga|^_gid$|^_gat/.test(name)) document.cookie = `${name}=; Max-Age=0; path=/; domain=.${location.hostname}`;
    }
  }

  if (c.advertisement && !w.fbq) {
    const fbq = function (...args: unknown[]) {
      const f = fbq as unknown as { callMethod?: (...a: unknown[]) => void; queue: unknown[] };
      if (f.callMethod) f.callMethod(...args);
      else f.queue.push(args);
    } as unknown as { queue: unknown[]; loaded: boolean; version: string; push: unknown };
    fbq.queue = [];
    fbq.loaded = true;
    fbq.version = "2.0";
    fbq.push = fbq;
    w.fbq = fbq;
    addScript("bb-fbq", "https://connect.facebook.net/en_US/fbevents.js");
    (w.fbq as (...a: unknown[]) => void)("init", PIXEL_ID);
    (w.fbq as (...a: unknown[]) => void)("track", "PageView");
  }

  if (c.functional) {
    document.body.classList.add("bb-chat-on");
    w.insighto_ai_widget_id = INSIGHTO_WIDGET;
    addStylesheet("bb-insighto-css", "https://cdn.insighto.ai/assets/insighto.min.css");
    addScript("bb-insighto", "https://cdn.insighto.ai/assets/insighto.min.js");
  }
}
