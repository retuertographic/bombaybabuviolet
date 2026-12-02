import type { Metadata } from "next";
import { withBase } from "@/lib/bombay-babu/base-path";
import { globalStylesheets } from "@/lib/bombay-babu/content";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://bombay-babu.com"),
  title: "Bombay Babu Restaurants",
  icons: { icon: withBase("/sites/bombay-babu/favicon.png") },
};

// Body classes shared by every source page (theme, kit and plugin hooks the
// stylesheets target). Page-specific classes are added by ElementorRuntime.
const BODY_CLASS =
  "wp-singular page-template-default page wp-custom-logo wp-embed-responsive wp-theme-hello-elementor theme-hello-elementor woocommerce-no-js hello-elementor-default elementor-default elementor-kit-8265 elementor-page";

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={BODY_CLASS}>
        {globalStylesheets.map((href) => (
          <link key={href} rel="stylesheet" href={href} precedence="bb-global" />
        ))}
        {children}
      </body>
    </html>
  );
}
