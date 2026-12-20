const TILES = 112;
const DOTS = "radial-gradient(circle at center, rgb(0 0 0 / 0.55) 1px, transparent 1.6px)";

// Behind the archive's masthead: the newsletter's own covers, tilted, in gray and a print dot screen, drifting slowly
// and fading into the page.
export default function BackgroundCovers({ covers }) {
	const sources = covers.filter(Boolean);
	if (sources.length === 0) return null;

	return (
		<div
			aria-hidden="true"
			className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[1200px] overflow-hidden [mask-image:linear-gradient(to_bottom,transparent_0%,black_20%,black_55%,transparent_100%)]"
		>
			<div className="absolute top-1/2 left-1/2 w-[260vw] max-w-[3600px] min-w-[2200px] -translate-x-1/2 -translate-y-1/2 rotate-[-40deg]">
				<div className="grid grid-cols-14 gap-4 motion-safe:animate-[covers-drift_120s_linear_infinite]">
					{Array.from({ length: TILES }, (_, index) => {
						const src = sources[index % sources.length];
						return (
							<div key={index} className="relative aspect-[411/513] overflow-hidden rounded-[2px] bg-white/5">
								{/* eslint-disable-next-line @next/next/no-img-element -- dozens of repeats of a few covers */}
								<img
									src={src}
									alt=""
									loading="lazy"
									decoding="async"
									className="size-full object-cover opacity-[0.13] contrast-125 grayscale"
								/>
								<div className="absolute inset-0" style={{ backgroundImage: DOTS, backgroundSize: "3px 3px" }} />
							</div>
						);
					})}
				</div>
			</div>
			<div className="absolute inset-0 bg-[radial-gradient(ellipse_45%_40%_at_50%_38%,var(--background)_10%,transparent_100%)] opacity-90" />
		</div>
	);
}
