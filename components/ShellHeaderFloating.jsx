"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

// The archive's header: flat across the top of the page, a floating bar once the reader scrolls. ticker shows between
// its two ends on the home page until the reader scrolls, and under them on phones.
export default function ShellHeaderFloating({ children, ticker, indexHref }) {
	const [isScrolled, setIsScrolled] = useState(false);
	// usePathname re-renders on navigation; the address bar's path is the one to compare, since a newsletter's own domain
	// is rewritten to its archive. On the server there's none, so the ticker only shows once the page is in the browser.
	usePathname();
	const path = useSyncExternalStore(subscribeToNothing, readPath, readNoPath);
	const isHome = path !== null && trimSlash(path) === trimSlash(new URL(indexHref, "http://localhost").pathname);

	useEffect(() => {
		const update = () => setIsScrolled(window.scrollY > 24);
		update();
		window.addEventListener("scroll", update, { passive: true });
		return () => window.removeEventListener("scroll", update);
	}, []);

	return (
		<header className="pointer-events-none sticky top-0 z-30 h-20">
			{ticker && isHome && (
				<div
					aria-hidden={isScrolled || undefined}
					className={cn(
						"absolute inset-x-4 top-16 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.2,0,0,1)] md:inset-x-[clamp(200px,20vw,360px)] md:top-0 md:flex md:h-20 md:items-center",
						isScrolled ? "pointer-events-none -translate-y-2 opacity-0" : "pointer-events-auto opacity-100"
					)}
				>
					{ticker}
				</div>
			)}
			<div
				className={cn(
					"pointer-events-auto relative mx-auto flex items-center justify-between gap-3 sm:gap-6 transition-[max-width,margin,padding,background-color,border-radius,box-shadow] duration-500 ease-[cubic-bezier(0.2,0,0,1)]",
					isScrolled
						? "mt-4 h-12 w-[calc(100%-24px)] max-w-[42rem] rounded-[10px] bg-white/90 px-4 shadow-[0_8px_30px_rgb(0_0_0/0.12),inset_0_0_0_1px_rgb(0_0_0/0.08)] backdrop-blur-md dark:bg-[#1b1c1e]/90 dark:shadow-[0_8px_30px_rgb(0_0_0/0.35),inset_0_0_0_1px_rgb(255_255_255/0.06)]"
						: "h-20 max-w-full px-[18px]"
				)}
			>
				{children}
			</div>
		</header>
	);
}

const subscribeToNothing = () => () => {};
const readPath = () => window.location.pathname;
const readNoPath = () => null;
const trimSlash = (path) => path.replace(/\/$/, "");
