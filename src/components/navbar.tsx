"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search } from "lucide-react";
export function Navbar() {
  const path = usePathname();
  return <header className="nav"><Link className="brand" href="/">PERSONA<span>FLIX</span></Link><nav><Link className={path === "/" ? "active" : ""} href="/">Home</Link><Link href="/browse/movies">Movies</Link><Link href="/browse/series">TV Series</Link><Link href="/my-list">My List</Link></nav><Link aria-label="Search" className="search-link" href="/search"><Search size={20}/></Link></header>;
}