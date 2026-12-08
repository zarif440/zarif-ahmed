import type { Metadata } from "next";
import "./globals.css";
import Starfield from "./starfield";
export const metadata: Metadata = { title: "ZARIF — Personal Universe", description: "A private digital home for memories, stories, dreams and the moments that matter.", robots: { index: false, follow: false } };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body><Starfield />{children}</body></html>; }
