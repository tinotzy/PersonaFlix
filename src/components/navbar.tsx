"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, X } from "lucide-react";
import { useState } from "react";

export function Navbar() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return <header className="nav">
    <Link className="brand" href="/" onClick={close}>PERSONA<span>FLIX</span></Link>
    <nav id="main-navigation" className={open ? "nav-links open" : "nav-links"} aria-label="Main navigation">
      <Link className={path === "/" ? "active" : ""} href="/" onClick={close}>Home</Link>
      <Link className={path === "/browse/movies" ? "active" : ""} href="/browse/movies" onClick={close}>Movies</Link>
      <Link className={path === "/browse/series" ? "active" : ""} href="/browse/series" onClick={close}>TV Series</Link>
      <Link className={path === "/browse/popular" ? "active" : ""} href="/browse/popular" onClick={close}>Popular</Link>
      <Link className={path === "/my-list" ? "active" : ""} href="/my-list" onClick={close}>My List</Link>
    </nav>
    <div className="nav-actions">
      <Link aria-label="Search" className="search-link" href="/search" onClick={close}><Search size={19}/></Link>
      <button type="button" className="menu-toggle" aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} aria-controls="main-navigation" onClick={() => setOpen(!open)}>{open ? <X size={21}/> : <Menu size={21}/>}</button>
    </div>
  </header>;
}
