"use client";

import { useState, useSyncExternalStore } from "react";
import consent from "@/content/bombay-babu/cookie-consent.json";

const KEY = "bb-cookie-consent";

function readConsent(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

/** GDPR Cookie Consent ("cookie-law-info") bar and settings modal from the source site. */
export function CookieBanner() {
  // null = no decision stored yet; "ssr" while rendering on the server.
  const stored = useSyncExternalStore(subscribe, readConsent, () => "ssr");
  const [dismissed, setDismissed] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const visible = stored === null && !dismissed;

  const decide = (value: "accepted" | "rejected") => {
    try {
      localStorage.setItem(KEY, value);
    } catch {
      /* storage unavailable: just hide for this visit */
    }
    setDismissed(true);
    setSettingsOpen(false);
  };

  const onModalClick = (e: React.MouseEvent) => {
    const t = e.target as HTMLElement;
    if (t.closest(".cli-modal-close")) setSettingsOpen(false);
    else if (t.closest("#wt-cli-privacy-save-btn, .cli_setting_save_button")) decide("accepted");
    else if (t.closest(".cli-privacy-readmore")) t.closest(".cli-privacy-content")?.classList.toggle("cli-collapsible");
    else {
      const header = t.closest<HTMLElement>(".cli-tab-header");
      if (header && !t.closest(".cli-switch, input, label")) {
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

  if (!visible) return null;

  return (
    <>
      <div id="cookie-law-info-bar" className="bb-cookie-bar" data-nosnippet="true">
        <span>
          <div className="cli-bar-container cli-style-v2">
            <div className="cli-bar-message">
              We use cookies on our website to give you the most relevant experience by remembering your preferences
              and repeat visits. By clicking “Accept All”, you consent to the use of ALL the cookies. However, you may
              visit &quot;Settings&quot; to provide a controlled consent.
            </div>
            <div className="cli-bar-btn_container">
              <a
                role="button"
                tabIndex={0}
                className="medium cli-plugin-button cli-plugin-main-button cli_settings_button"
                style={{ margin: "0px 5px 0px 0px", color: "#000", backgroundColor: "#fff" }}
                onClick={() => setSettingsOpen(true)}
              >
                Cookie Settings
              </a>
              <a
                id="wt-cli-accept-all-btn"
                tabIndex={0}
                role="button"
                className="wt-cli-element medium cli-plugin-button wt-cli-accept-all-btn cookie_action_close_header cli_action_button"
                style={{ color: "#fff", backgroundColor: "rgb(82, 154, 71)" }}
                onClick={() => decide("accepted")}
              >
                Accept All
              </a>{" "}
              <a
                role="button"
                tabIndex={0}
                id="cookie_action_close_header_reject"
                className="medium cli-plugin-button cli-plugin-main-button cookie_action_close_header_reject cli_action_button wt-cli-reject-btn"
                style={{ color: "#fff", backgroundColor: "rgb(221, 51, 51)" }}
                onClick={() => decide("rejected")}
              >
                Reject All
              </a>
            </div>
          </div>
        </span>
      </div>
      {settingsOpen && (
        <>
          <div
            className="cli-modal cli-show"
            id="cliSettingsPopup"
            role="dialog"
            aria-labelledby="cliSettingsPopup"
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
