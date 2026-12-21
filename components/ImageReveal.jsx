"use client";

import { useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

// A picture that fades in once it's ready to paint, instead of showing up in strips. One that fails shows too: its
// frame isn't left waiting. Without scripts it's never hidden (reveal in globals.css).
export default function ImageReveal({ alt, className, ...props }) {
	const [isReady, setIsReady] = useState(false);

	return (
		<Image
			{...props}
			alt={alt}
			data-ready={isReady || undefined}
			onLoad={() => setIsReady(true)}
			onError={() => setIsReady(true)}
			className={cn("reveal", className)}
		/>
	);
}
