import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/navbar";
export const metadata: Metadata = { title: "PersonaFlix — Stories worth staying in for", description: "Browse films and series on PersonaFlix." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body><Navbar />{children}<footer className="footer">PERSONAFLIX <span>By TinoXD · Film and series discovery.</span></footer></body></html>;
}