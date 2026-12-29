"use client";

import { useEffect, useRef, useState } from "react";
import { withBase } from "@/lib/bombay-babu/base-path";
import { RESTAURANTS } from "@/lib/bombay-babu/site";

const WaIcon = ({ size = 26 }: { size?: number }) => (
  <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" focusable="false">
    <path
      fill="currentColor"
      d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3Zm0 23.7c-2 0-3.9-.5-5.6-1.5l-.4-.2-3.9 1 1-3.8-.3-.4A10.7 10.7 0 1 1 16 26.7Zm5.9-8c-.3-.2-1.9-1-2.2-1-.3-.1-.5-.2-.7.1l-1 1.2c-.2.2-.4.3-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6.3-.5c.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.4c.2.2 2.4 3.7 5.8 5.2 2.9 1.1 3.4.9 4 .8.7-.1 2-.8 2.3-1.6.3-.8.3-1.4.2-1.6l-.6-.3Z"
    />
  </svg>
);

const PhoneIcon = ({ size = 20 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
    <path
      fill="currentColor"
      d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2Z"
    />
  </svg>
);

const CalendarIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
    <path
      fill="currentColor"
      d="M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Zm0 16H5V10h14v10ZM7 12h5v5H7v-5Z"
    />
  </svg>
);

const TEXT = {
  en: {
    head: "Hi! Which restaurant would you like to contact?",
    callHead: "Which restaurant would you like to call?",
    message: (name: string) => `Hi! I'd like to book a table at Bombay Babu ${name}.`,
    book: "Book",
    call: "Call",
    open: "Contact us on WhatsApp",
    close: "Close",
    bar: "Quick actions",
    reservations: "/reservations/",
  },
  es: {
    head: "¡Hola! ¿Con qué restaurante quieres hablar?",
    callHead: "¿A qué restaurante quieres llamar?",
    message: (name: string) => `¡Hola! Me gustaría reservar mesa en Bombay Babu ${name}.`,
    book: "Reservar",
    call: "Llamar",
    open: "Escríbenos por WhatsApp",
    close: "Cerrar",
    bar: "Acciones rápidas",
    reservations: "/es/reservas/",
  },
};

const withWhatsApp = RESTAURANTS.filter((r) => r.whatsapp);
const pretty = (tel: string) => tel.replace(/^\+34(\d{3})(\d{3})(\d{3})$/, "+34 $1 $2 $3");

/**
 * Contact shortcuts added to every page:
 * - desktop: floating WhatsApp button opening the list of restaurants, each with its message ready;
 * - mobile: fixed bottom bar with Book · Call · WhatsApp (call and WhatsApp open the same list).
 */
export function FloatingActions({ lang }: { lang: string }) {
  const t = lang.startsWith("es") ? TEXT.es : TEXT.en;
  const [mode, setMode] = useState<null | "wa" | "call">(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mode) return;
    boxRef.current?.querySelector<HTMLElement>("a, button")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMode(null);
    const onDown = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest(".bb-wa-box, .bb-wa-btn, .bb-mbar")) setMode(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [mode]);

  const list = mode === "call" ? RESTAURANTS : withWhatsApp;

  return (
    <>
      {mode && (
        <div ref={boxRef} className="bb-wa-box" role="dialog" aria-label={mode === "call" ? t.callHead : t.head}>
          <div className="bb-wa-head">
            <p>{mode === "call" ? t.callHead : t.head}</p>
            <button type="button" className="bb-wa-close" aria-label={t.close} onClick={() => setMode(null)}>
              ×
            </button>
          </div>
          <ul>
            {list.map((r) => (
              <li key={r.route}>
                {mode === "call" ? (
                  <a href={`tel:${r.phone}`} className="bb-wa-contact bb-wa-contact--call">
                    <PhoneIcon /> <span>{r.name}</span> <small>{pretty(r.phone)}</small>
                  </a>
                ) : (
                  <a
                    href={`https://wa.me/${r.whatsapp}?text=${encodeURIComponent(t.message(r.name))}`}
                    target="_blank"
                    rel="noopener"
                    className="bb-wa-contact"
                  >
                    <WaIcon size={22} /> <span>{r.name}</span>
                  </a>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <button
        type="button"
        className="bb-wa-btn"
        aria-expanded={mode === "wa"}
        aria-label={t.open}
        title={t.open}
        onClick={() => setMode((m) => (m === "wa" ? null : "wa"))}
      >
        <WaIcon size={32} />
      </button>

      <nav className="bb-mbar" aria-label={t.bar}>
        <a href={withBase(t.reservations)} className="bb-mbar-book">
          <CalendarIcon /> {t.book}
        </a>
        <button type="button" aria-expanded={mode === "call"} onClick={() => setMode((m) => (m === "call" ? null : "call"))}>
          <PhoneIcon /> {t.call}
        </button>
        <button
          type="button"
          className="bb-mbar-wa"
          aria-expanded={mode === "wa"}
          onClick={() => setMode((m) => (m === "wa" ? null : "wa"))}
        >
          <WaIcon size={20} /> WhatsApp
        </button>
      </nav>
    </>
  );
}
