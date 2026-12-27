"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

// The website's link to its articles, once it has some. On their pages, one back to its issues comes first.
export default function NavArchive({ indexHref, articlesHref, texts }) {
	// The address bar's path, as in ShellHeaderFloating: a newsletter's own domain is rewritten to its archive.
	usePathname();
	const path = useSyncExternalStore(subscribeToNothing, readPath, readNoPath);
	const articlesPath = new URL(articlesHref, "http://localhost").pathname;
	const isArticles = path !== null && (path === articlesPath || path.startsWith(`${articlesPath}/`));

	return (
		<nav className="ml-auto flex shrink-0 items-center gap-3.5 text-sm sm:gap-[22px] sm:text-[15px]">
			{isArticles && <LinkPart href={indexHref}>{texts.newsletter}</LinkPart>}
			<LinkPart href={articlesHref} isActive={isArticles}>
				{texts.articles}
			</LinkPart>
		</nav>
	);
}

function LinkPart({ href, isActive = false, children }) {
	return (
		<a
			href={href}
			aria-current={isActive ? "true" : undefined}
			className={cn(
				"py-2 transition-colors duration-150 hover:text-foreground",
				isActive ? "text-foreground shadow-[inset_0_-1px_currentColor]" : "text-muted-foreground"
			)}
		>
			{children}
		</a>
	);
}

const subscribeToNothing = () => () => {};
const readPath = () => window.location.pathname;
const readNoPath = () => null;
