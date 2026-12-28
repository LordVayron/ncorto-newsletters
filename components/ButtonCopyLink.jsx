"use client";

import { useRef, useState } from "react";
import { Check, Link2 } from "lucide-react";

// Next to the share links of a page, as one of their icons (components/ListIconLinks.jsx).
export default function ButtonCopyLink({ url, label, copiedLabel }) {
	const [isCopied, setIsCopied] = useState(false);
	const timeout = useRef(null);

	async function copy() {
		try {
			await navigator.clipboard.writeText(url);
		} catch {
			return;
		}
		setIsCopied(true);
		clearTimeout(timeout.current);
		timeout.current = setTimeout(() => setIsCopied(false), 1500);
	}

	const Icon = isCopied ? Check : Link2;

	return (
		<button
			type="button"
			onClick={copy}
			aria-label={label}
			title={label}
			className="grid size-9 cursor-pointer place-items-center rounded-full text-muted-foreground transition-[color,background-color] duration-150 hover:bg-muted hover:text-foreground"
		>
			<Icon key={String(isCopied)} aria-hidden="true" className="size-4 animate-icon-in" />
			<span aria-live="polite" className="sr-only">
				{isCopied ? copiedLabel : ""}
			</span>
		</button>
	);
}
