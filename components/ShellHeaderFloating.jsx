"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

// The archive's header: flat across the top of the page, a floating bar once the reader scrolls.
export default function ShellHeaderFloating({ children }) {
	const [isScrolled, setIsScrolled] = useState(false);
	useEffect(() => {
		const update = () => setIsScrolled(window.scrollY > 24);
		update();
		window.addEventListener("scroll", update, { passive: true });
		return () => window.removeEventListener("scroll", update);
	}, []);

	return (
		<header className="pointer-events-none sticky top-0 z-30 h-20">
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
