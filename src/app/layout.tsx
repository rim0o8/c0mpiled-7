import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Engram",
  description: "Memory copilot for your professional relationships",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Engram",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#09090b",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen font-sans`}
      >
        <nav className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-lg">
          <div className="mx-auto max-w-xl px-4 flex h-12 items-center justify-between">
            <Link href="/" className="flex items-center gap-2">
              <span className="text-sm font-semibold tracking-tight">Engram</span>
            </Link>
            <div className="hidden sm:flex items-center gap-1">
              <Link href="/" className="text-[13px] text-muted hover:text-foreground px-2.5 py-1.5 rounded-md transition-colors">
                Home
              </Link>
              <Link href="/people" className="text-[13px] text-muted hover:text-foreground px-2.5 py-1.5 rounded-md transition-colors">
                People
              </Link>
              <Link href="/graph" className="text-[13px] text-muted hover:text-foreground px-2.5 py-1.5 rounded-md transition-colors">
                Graph
              </Link>
              <Link href="/chat" className="text-[13px] text-muted hover:text-foreground px-2.5 py-1.5 rounded-md transition-colors">
                Chat
              </Link>
              <Link
                href="/add"
                className="ml-1 text-[13px] font-medium text-foreground bg-accent hover:bg-accent/90 px-3 py-1.5 rounded-md transition-colors"
              >
                + Add
              </Link>
            </div>
          </div>
        </nav>

        <main className="mx-auto max-w-xl px-4 py-6 sm:py-8">{children}</main>

        {/* Mobile bottom nav */}
        <nav className="fixed bottom-0 inset-x-0 z-50 border-t border-border bg-background/90 backdrop-blur-lg sm:hidden"
             style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}>
          <div className="flex items-stretch justify-around h-12">
            <Link href="/" className="flex-1 flex flex-col items-center justify-center gap-0.5 text-muted active:text-foreground transition-colors">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
              <span className="text-[10px]">Home</span>
            </Link>
            <Link href="/add" className="flex-1 flex flex-col items-center justify-center gap-0.5 text-accent active:text-accent-light transition-colors">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              <span className="text-[10px] font-medium">Add</span>
            </Link>
            <Link href="/graph" className="flex-1 flex flex-col items-center justify-center gap-0.5 text-muted active:text-foreground transition-colors">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="6" cy="6" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="12" cy="18" r="2"/><line x1="6" y1="8" x2="12" y2="16"/><line x1="18" y1="8" x2="12" y2="16"/><line x1="8" y1="6" x2="16" y2="6"/></svg>
              <span className="text-[10px]">Graph</span>
            </Link>
            <Link href="/chat" className="flex-1 flex flex-col items-center justify-center gap-0.5 text-muted active:text-foreground transition-colors">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
              <span className="text-[10px]">Chat</span>
            </Link>
            <Link href="/people" className="flex-1 flex flex-col items-center justify-center gap-0.5 text-muted active:text-foreground transition-colors">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
              <span className="text-[10px]">People</span>
            </Link>
          </div>
        </nav>
        <div className="h-14 sm:hidden" />
      </body>
    </html>
  );
}
