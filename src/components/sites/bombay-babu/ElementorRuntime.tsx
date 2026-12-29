"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { stripBase } from "@/lib/bombay-babu/base-path";
import { sendFormToWhatsApp } from "./whatsapp-form";

interface Props {
  route: string;
  lang: string;
  bodyClass: string;
}

type Settings = Record<string, unknown>;

function settingsOf(el: Element, attr = "data-settings"): Settings {
  try {
    return JSON.parse(el.getAttribute(attr) ?? "{}") as Settings;
  } catch {
    return {};
  }
}

function device(): "mobile" | "tablet" | "desktop" {
  const w = window.innerWidth;
  if (w <= 767) return "mobile";
  if (w <= 1024) return "tablet";
  return "desktop";
}

/* ---------- entrance animations ---------- */
function setupAnimations(root: HTMLElement) {
  const els = Array.from(root.querySelectorAll<HTMLElement>(".elementor-invisible"));
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        io.unobserve(el);
        const s = settingsOf(el);
        const d = device();
        const suffix = d === "desktop" ? "" : `_${d}`;
        const name = (s[`_animation${suffix}`] ?? s[`animation${suffix}`] ?? s._animation ?? s.animation) as string | undefined;
        const delay = Number(s._animation_delay ?? s.animation_delay ?? 0);
        setTimeout(() => {
          el.classList.remove("elementor-invisible");
          if (name && name !== "none") el.classList.add("animated", name);
        }, delay);
      }
    },
    { rootMargin: "0px 0px -10% 0px" },
  );
  els.forEach((el) => io.observe(el));
  return () => io.disconnect();
}

/* ---------- accordions: Elementor opens the first item on load ---------- */
function setupAccordions(root: HTMLElement) {
  root.querySelectorAll<HTMLElement>(".elementor-accordion").forEach((acc) => {
    if (acc.querySelector(".elementor-tab-title.elementor-active")) return;
    const first = acc.querySelector<HTMLElement>(".elementor-tab-title");
    const content = first?.nextElementSibling as HTMLElement | null;
    if (!first || !content) return;
    first.classList.add("elementor-active");
    first.setAttribute("aria-expanded", "true");
    content.classList.add("elementor-active");
    content.style.display = "block";
  });
  return () => {};
}

/* ---------- stretched sections ---------- */
function setupStretch(root: HTMLElement) {
  const run = () => {
    const vw = document.documentElement.clientWidth;
    root.querySelectorAll<HTMLElement>(".elementor-section-stretched").forEach((el) => {
      el.style.width = "";
      el.style.left = "";
      const left = el.getBoundingClientRect().left;
      el.style.width = `${vw}px`;
      el.style.left = `${-left}px`;
    });
  };
  run();
  window.addEventListener("resize", run);
  return () => window.removeEventListener("resize", run);
}

/* ---------- background video (YouTube) ---------- */
function youtubeId(url: string) {
  return url.match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/)?.[1];
}

function setupBackgroundVideo(root: HTMLElement) {
  const cleanups: (() => void)[] = [];
  root.querySelectorAll<HTMLElement>("[data-settings]").forEach((el) => {
    const s = settingsOf(el);
    if (s.background_background !== "video" || typeof s.background_video_link !== "string") return;
    const embed = el.querySelector<HTMLElement>(":scope > .elementor-background-video-container .elementor-background-video-embed");
    const id = youtubeId(s.background_video_link);
    if (!embed || !id) return;
    // Elementor hides the container on some devices (elementor-hidden-mobile): load nothing there.
    if (getComputedStyle(embed.parentElement!).display === "none") return;
    let iframe: HTMLIFrameElement | null = null;
    const size = () => {
      if (!iframe) return;
      const container = iframe.parentElement!;
      const w = container.offsetWidth;
      const h = container.offsetHeight;
      const ratio = 16 / 9;
      const width = Math.max(w, h * ratio);
      iframe.style.width = `${width}px`;
      iframe.style.height = `${width / ratio}px`;
    };
    // The YouTube player is ~1 MB of script: start it only after the page has loaded
    // and once the section is near the viewport.
    const start = () => {
      if (iframe) return;
      iframe = document.createElement("iframe");
      iframe.className = "elementor-background-video-embed";
      iframe.allow = "autoplay; encrypted-media";
      iframe.title = "background video";
      iframe.tabIndex = -1;
      iframe.setAttribute("aria-hidden", "true");
      iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&controls=0&loop=1&playlist=${id}&playsinline=1&rel=0&modestbranding=1`;
      embed.replaceWith(iframe);
      size();
    };
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        const go = () => setTimeout(start, 1500);
        if (document.readyState === "complete") go();
        else window.addEventListener("load", go, { once: true });
      },
      { rootMargin: "200px 0px" },
    );
    io.observe(el);
    window.addEventListener("resize", size);
    cleanups.push(() => {
      io.disconnect();
      window.removeEventListener("resize", size);
    });
  });
  return () => cleanups.forEach((c) => c());
}

/* ---------- background slideshow (slides are server-rendered by ElementorTree) ---------- */
function setupSlideshows(root: HTMLElement) {
  const timers: number[] = [];
  root.querySelectorAll<HTMLElement>("[data-settings]").forEach((el) => {
    const wrap = el.querySelector<HTMLElement>(":scope > .bb-slideshow");
    if (!wrap) return;
    const slides = Array.from(wrap.querySelectorAll<HTMLElement>(".bb-slideshow__slide"));
    if (slides.length < 2) return;
    const s = settingsOf(el);
    const load = (slide: HTMLElement) => {
      if (slide.dataset.bg) {
        slide.style.backgroundImage = `url("${slide.dataset.bg}")`;
        delete slide.dataset.bg;
      }
    };
    let current = 0;
    const duration = Number(s.background_slideshow_slide_duration ?? 5000);
    // fetch the next image ahead of its turn, never during the initial load
    window.setTimeout(() => load(slides[1]), Math.min(duration / 2, 2500));
    const timer = window.setInterval(() => {
      slides[current].style.opacity = "0";
      current = (current + 1) % slides.length;
      load(slides[current]);
      slides[current].style.opacity = "1";
      load(slides[(current + 1) % slides.length]);
    }, duration);
    timers.push(timer);
  });
  return () => timers.forEach((t) => clearInterval(t));
}

/* ---------- popups ---------- */
function popupModal(id: string) {
  return document.getElementById(`elementor-popup-modal-${id}`);
}

function openPopup(id: string) {
  const modal = popupModal(id);
  if (!modal) return false;
  modal.style.display = "flex";
  const content = modal.querySelector<HTMLElement>(".dialog-widget-content");
  const anim = modal.dataset.animation;
  if (content && anim) {
    content.classList.remove("animated", anim);
    void content.offsetWidth;
    content.classList.add("animated", anim);
  }
  modal.querySelectorAll<HTMLIFrameElement>("iframe[data-bb-src]").forEach((f) => {
    if (!f.src || f.src.startsWith("data:") || f.src === "about:blank") f.src = f.dataset.bbSrc!;
  });
  return true;
}

function closePopups() {
  document.querySelectorAll<HTMLElement>(".elementor-popup-modal").forEach((m) => (m.style.display = "none"));
}

function decodeAction(hash: string): { action: string; settings: Settings } | null {
  const m = decodeURIComponent(hash).match(/#elementor-action:action=([^&]+)&settings=([^&]+)/);
  if (!m) return null;
  try {
    return { action: m[1], settings: JSON.parse(atob(m[2])) as Settings };
  } catch {
    return { action: m[1], settings: {} };
  }
}

/* ---------- lightbox ---------- */
function openLightbox(images: { src: string; title: string }[], start: number) {
  let index = start;
  const box = document.createElement("div");
  box.className = "bb-lightbox";
  box.innerHTML = `<button class="bb-lightbox__close" aria-label="Close"><i class="eicon-close"></i></button>
    <button class="bb-lightbox__nav bb-lightbox__prev" aria-label="Previous"><i class="eicon-chevron-left"></i></button>
    <figure><img alt=""/><figcaption></figcaption></figure>
    <button class="bb-lightbox__nav bb-lightbox__next" aria-label="Next"><i class="eicon-chevron-right"></i></button>`;
  const img = box.querySelector("img")!;
  const cap = box.querySelector("figcaption")!;
  const show = () => {
    img.src = images[index].src;
    cap.textContent = images[index].title;
    box.querySelectorAll<HTMLElement>(".bb-lightbox__nav").forEach((b) => (b.hidden = images.length < 2));
  };
  const close = () => {
    box.remove();
    window.removeEventListener("keydown", onKey);
  };
  const step = (d: number) => {
    index = (index + d + images.length) % images.length;
    show();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") close();
    if (e.key === "ArrowRight") step(1);
    if (e.key === "ArrowLeft") step(-1);
  };
  box.addEventListener("click", (e) => {
    const t = e.target as HTMLElement;
    if (t.closest(".bb-lightbox__close") || t === box) close();
    else if (t.closest(".bb-lightbox__prev")) step(-1);
    else if (t.closest(".bb-lightbox__next")) step(1);
  });
  window.addEventListener("keydown", onKey);
  show();
  document.body.appendChild(box);
}

const IMAGE_RE = /\.(jpe?g|png|gif|webp|avif)$/i;

/**
 * Client behaviour the Elementor frontend scripts provided on the source:
 * entrance animations, stretched sections, background video/slideshow,
 * popups (action links + open selectors), image lightbox, accordions,
 * forms, and client-side navigation for links inside extracted HTML.
 */
export function ElementorRuntime({ route, lang, bodyClass }: Props) {
  const router = useRouter();

  useEffect(() => {
    document.documentElement.lang = lang;
    const added = bodyClass.split(/\s+/).filter((c) => c && !document.body.classList.contains(c));
    document.body.classList.add(...added);
    window.scrollTo(0, 0);
    return () => document.body.classList.remove(...added);
  }, [route, lang, bodyClass]);

  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".bb-site");
    if (!root) return;
    const cleanups = [setupAccordions(root), setupAnimations(root), setupStretch(root), setupBackgroundVideo(root), setupSlideshows(root)];

    // popups opened by CSS selector (e.g. a[href="#map-torviscas"])
    const selectorPopups: { selector: string; id: string }[] = [];
    document.querySelectorAll<HTMLElement>(".elementor-popup-modal").forEach((modal) => {
      const doc = modal.querySelector("[data-elementor-settings]");
      const s = doc ? settingsOf(doc, "data-elementor-settings") : {};
      if (typeof s.open_selector === "string") selectorPopups.push({ selector: s.open_selector, id: modal.dataset.popupId! });
    });

    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;

      // popup close button / overlay
      const modal = target.closest<HTMLElement>(".elementor-popup-modal");
      if (modal && (target.closest(".dialog-close-button") || target === modal)) {
        if (target === modal && modal.dataset.preventOverlayClose === "yes") return;
        e.preventDefault();
        modal.style.display = "none";
        return;
      }

      // accordion
      const tab = target.closest<HTMLElement>(".elementor-accordion .elementor-tab-title");
      if (tab) {
        e.preventDefault();
        const content = tab.nextElementSibling as HTMLElement | null;
        const active = tab.classList.toggle("elementor-active");
        tab.setAttribute("aria-expanded", String(active));
        if (content) {
          content.classList.toggle("elementor-active", active);
          content.style.display = active ? "block" : "none";
        }
        return;
      }

      const a = target.closest<HTMLAnchorElement>("a");
      if (!a) return;
      const href = a.getAttribute("href") ?? "";
      const actionHash = a.getAttribute("data-e-action-hash") ?? (href.startsWith("#elementor-action") ? href : "");

      // lightbox
      const lightboxAction = actionHash ? decodeAction(actionHash) : null;
      if ((a.dataset.elementorOpenLightbox === "yes" || lightboxAction?.action === "lightbox") && IMAGE_RE.test(href.split("?")[0])) {
        e.preventDefault();
        const group = a.dataset.elementorLightboxSlideshow;
        const links = group
          ? Array.from(document.querySelectorAll<HTMLAnchorElement>(`a[data-elementor-lightbox-slideshow="${group}"]`))
          : [a];
        openLightbox(
          links.map((l) => ({ src: l.getAttribute("href")!, title: l.dataset.elementorLightboxTitle ?? l.querySelector("img")?.alt ?? "" })),
          Math.max(0, links.indexOf(a)),
        );
        return;
      }

      // popup action links
      if (lightboxAction?.action === "popup:open" || lightboxAction?.action === "popup:close") {
        e.preventDefault();
        if (lightboxAction.action === "popup:close") closePopups();
        else openPopup(String(lightboxAction.settings.id));
        return;
      }
      for (const p of selectorPopups) {
        if (a.matches(p.selector)) {
          e.preventDefault();
          openPopup(p.id);
          return;
        }
      }

      // client-side navigation for internal links rendered from HTML strings
      if (
        href.startsWith("/") &&
        !stripBase(href).startsWith("/sites/") &&
        !a.target &&
        !e.defaultPrevented &&
        e.button === 0 &&
        !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) &&
        !a.hasAttribute("download") &&
        !a.dataset.nextLink
      ) {
        e.preventDefault();
        closePopups();
        router.push(stripBase(href));
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      document.querySelectorAll<HTMLElement>(".elementor-popup-modal").forEach((m) => {
        if (m.style.display !== "none" && m.dataset.preventEsc !== "yes") m.style.display = "none";
      });
    };

    // Elementor forms post to WordPress' admin-ajax; here they are sent to WhatsApp instead.
    const onSubmit = (e: SubmitEvent) => {
      const form = e.target as HTMLFormElement;
      if (!form.classList.contains("elementor-form")) return;
      e.preventDefault();
      form.querySelector(".elementor-message")?.remove();
      const result = sendFormToWhatsApp(form, lang);
      const msg = document.createElement("div");
      msg.className = `elementor-message ${result.ok ? "elementor-message-success" : "elementor-message-danger"}`;
      msg.setAttribute("role", "alert");
      msg.textContent = result.message;
      form.appendChild(msg);
    };

    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    document.addEventListener("submit", onSubmit);
    return () => {
      cleanups.forEach((c) => c());
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("submit", onSubmit);
      closePopups();
    };
  }, [route, lang, router]);

  return null;
}
