import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/navbar";
export const metadata: Metadata = { title: "PersonaFlix — Stories worth staying in for", description: "Discover movies and series on PersonaFlix." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body><Navbar />{children}<footer className="footer">PERSONAFLIX <span>Stories worth staying in for.</span></footer></body></html>;
}