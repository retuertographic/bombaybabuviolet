"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import consent from "@/content/bombay-babu/cookie-consent.json";
import { applyConsent, type Consent, readConsent, saveConsent, subscribeConsent } from "./consent";

const TEXT = {
  en: {
    message:
      "We use cookies on our website to give you the most relevant experience by remembering your preferences and repeat visits. By clicking “Accept All”, you consent to the use of ALL the cookies. However, you may visit \"Settings\" to provide a controlled consent.",
    settings: "Cookie Settings",
    accept: "Accept All",
    reject: "Reject All",
    label: "Cookie consent",
  },
  es: {
    message:
      "Usamos cookies en nuestra web para ofrecerte la experiencia más relevante recordando tus preferencias y visitas. Al pulsar «Aceptar todo» consientes el uso de TODAS las cookies. También puedes entrar en «Configurar» para dar un consentimiento controlado.",
    settings: "Configurar",
    accept: "Aceptar todo",
    reject: "Rechazar todo",
    label: "Consentimiento de cookies",
  },
};

/** Lets an anchor styled as a button work with Enter and Space, as a real button does. */
const pressable = (action: () => void) => ({
  role: "button" as const,
  tabIndex: 0,
  onClick: (e: React.MouseEvent) => {
    e.preventDefault();
    action();
  },
  onKeyDown: (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      action();
    }
  },
});

/** GDPR Cookie Consent ("cookie-law-info") bar and settings modal from the source site. */
export function CookieBanner({ lang = "en" }: { lang?: string }) {
  // undefined = no decision stored yet; "ssr" while rendering on the server.
  const stored = useSyncExternalStore<Consent | undefined | "ssr">(subscribeConsent, readConsent, () => "ssr");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const t = lang.startsWith("es") ? TEXT.es : TEXT.en;
  const visible = stored === undefined;

  // Third-party scripts only ever load from here, after an explicit opt-in.
  useEffect(() => {
    if (stored && stored !== "ssr") applyConsent(stored);
  }, [stored]);

  // "Cookie settings" links in the footer / policy pages reopen the choice.
  useEffect(() => {
    const open = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest('a[href*="cookie-settings"], .cli_settings_button, .wt-cli-manage-consent-link');
      if (a && !a.closest("#cookie-law-info-bar")) {
        e.preventDefault();
        setSettingsOpen(true);
      }
    };
    document.addEventListener("click", open);
    return () => document.removeEventListener("click", open);
  }, []);

  const decide = (value: Consent) => {
    saveConsent(value);
    setSettingsOpen(false);
  };
  const all = (on: boolean): Consent => ({ functional: on, analytics: on, advertisement: on });

  const onModalClick = (e: React.MouseEvent) => {
    const el = e.target as HTMLElement;
    const modal = e.currentTarget as HTMLElement;
    if (el.closest(".cli-modal-close")) setSettingsOpen(false);
    else if (el.closest("#wt-cli-privacy-save-btn, .cli_setting_save_button")) {
      const on = (id: string) => modal.querySelector<HTMLInputElement>(`#wt-cli-checkbox-${id}`)?.checked ?? false;
      decide({ functional: on("functional"), analytics: on("analytics") || on("performance"), advertisement: on("advertisement") });
    } else if (el.closest(".cli-privacy-readmore")) el.closest(".cli-privacy-content")?.classList.toggle("cli-collapsible");
    else {
      const header = el.closest<HTMLElement>(".cli-tab-header");
      if (header && !el.closest(".cli-switch, input, label")) {
        const section = header.closest(".cli-tab-section");
        const content = section?.querySelector<HTMLElement>(".cli-tab-content");
        if (content) {
          const open = content.style.display === "block";
          content.style.display = open ? "none" : "block";
          header.classList.toggle("cli-tab-active", !open);
        }
      }
    }
  };

  // Settings modal: reflect the stored choice (unchecked by default: nothing optional before consent).
  const modalRef = (node: HTMLDivElement | null) => {
    if (!node) return;
    const c = stored && stored !== "ssr" ? stored : all(false);
    const set = (id: string, v: boolean) => {
      const box = node.querySelector<HTMLInputElement>(`#wt-cli-checkbox-${id}`);
      if (box) box.checked = v;
    };
    set("functional", c.functional);
    set("performance", c.analytics);
    set("analytics", c.analytics);
    set("advertisement", c.advertisement);
    set("others", false);
    node.querySelector<HTMLElement>(".cli-modal-close")?.focus();
  };

  if (!visible && !settingsOpen) return null;

  return (
    <>
      {visible && (
      <div id="cookie-law-info-bar" className="bb-cookie-bar" data-nosnippet="true" role="region" aria-label={t.label}>
        <span>
          <div className="cli-bar-container cli-style-v2">
            <div className="cli-bar-message">{t.message}</div>
            <div className="cli-bar-btn_container">
              <a
                href="#cookie-settings"
                {...pressable(() => setSettingsOpen(true))}
                className="medium cli-plugin-button cli-plugin-main-button cli_settings_button"
                style={{ margin: "0px 5px 0px 0px", color: "#000", backgroundColor: "#fff" }}
              >
                {t.settings}
              </a>
              <a
                href="#accept-cookies"
                id="wt-cli-accept-all-btn"
                {...pressable(() => decide(all(true)))}
                className="wt-cli-element medium cli-plugin-button wt-cli-accept-all-btn cookie_action_close_header cli_action_button"
                style={{ color: "#fff", backgroundColor: "#2e6b25" }}
              >
                {t.accept}
              </a>{" "}
              <a
                href="#reject-cookies"
                id="cookie_action_close_header_reject"
                {...pressable(() => decide(all(false)))}
                className="medium cli-plugin-button cli-plugin-main-button cookie_action_close_header_reject cli_action_button wt-cli-reject-btn"
                style={{ color: "#fff", backgroundColor: "#b52222" }}
              >
                {t.reject}
              </a>
            </div>
          </div>
        </span>
      </div>
      )}
      {settingsOpen && (
        <>
          <div
            className="cli-modal cli-show"
            id="cliSettingsPopup"
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-label={t.settings}
            onKeyDown={(e) => e.key === "Escape" && setSettingsOpen(false)}
            style={{ display: "block" }}
            onClick={onModalClick}
            dangerouslySetInnerHTML={{ __html: consent.modalHtml }}
          />
          <div className="cli-modal-backdrop cli-fade cli-settings-overlay cli-show" onClick={() => setSettingsOpen(false)} />
        </>
      )}
    </>
  );
}
