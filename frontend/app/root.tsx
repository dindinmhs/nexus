import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";

import type { Route } from "./+types/root";
import "./app.css";

export const links: Route.LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@600;700;800&family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600;700&display=swap",
  },
  { rel: "icon", href: "/logo.png", type: "image/png" },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content="NEXUS — Supply Chain Intelligence Platform. See Everything. Predict Anything. Decide Faster." />
        <title>NEXUS — Supply Chain Intelligence</title>
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Oops!";
  let details = "An unexpected error occurred.";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "404" : "Error";
    details =
      error.status === 404
        ? "The requested page could not be found."
        : error.statusText || details;
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <main className="min-h-screen flex items-center justify-center" style={{ background: "var(--color-page-bg)" }}>
      <div className="card p-8 max-w-lg text-center">
        <h1 className="text-4xl font-bold mb-2" style={{ color: "var(--color-primary-500)" }}>{message}</h1>
        <p className="text-gray-600 mb-4">{details}</p>
        {stack && (
          <pre className="text-left text-xs p-4 rounded-lg overflow-x-auto bg-gray-50 text-gray-600 max-h-60">
            <code>{stack}</code>
          </pre>
        )}
        <a href="/dashboard" className="btn btn-primary mt-4 inline-flex">Kembali ke Dashboard</a>
      </div>
    </main>
  );
}
