"use client";

import { useEffect, useRef, useState } from "react";

const TILES = 112;
const DOTS = "radial-gradient(circle at center, rgb(0 0 0 / 0.55) 1px, transparent 1.6px)";
// A slow picture doesn't keep the others waiting longer than this.
const MAX_WAIT_MS = 4000;

// The tiles of BackgroundCovers, faded in together once every cover is decoded.
export default function GridCovers({ sources }) {
	const gridRef = useRef(null);
	const [isReady, setIsReady] = useState(false);

	useEffect(() => {
		const covers = [...gridRef.current.querySelectorAll("img")].slice(0, sources.length);
		const timeout = setTimeout(() => setIsReady(true), MAX_WAIT_MS);
		Promise.allSettled(covers.map((cover) => cover.decode())).then(() => setIsReady(true));
		return () => clearTimeout(timeout);
	}, [sources.length]);

	return (
		<div ref={gridRef} data-ready={isReady || undefined} className="reveal-backdrop">
			<div className="grid grid-cols-14 gap-4 motion-safe:animate-[covers-drift_120s_linear_infinite]">
				{Array.from({ length: TILES }, (_, index) => (
					<div key={index} className="relative aspect-[411/513] overflow-hidden rounded-[2px] bg-white/5">
						{/* eslint-disable-next-line @next/next/no-img-element -- dozens of repeats of a few covers, already resized */}
						<img
							src={sources[index % sources.length]}
							alt=""
							fetchPriority="low"
							decoding="async"
							className="size-full object-cover opacity-[0.13] contrast-125 grayscale"
						/>
						<div className="absolute inset-0" style={{ backgroundImage: DOTS, backgroundSize: "3px 3px" }} />
					</div>
				))}
			</div>
		</div>
	);
}
