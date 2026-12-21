import GridCovers from "@/components/GridCovers";
import { toResizedImage } from "@/lib/thumbnail";

// Behind the archive's masthead: the newsletter's own covers, tilted, in gray and a print dot screen, drifting slowly
// and fading into the page.
export default function BackgroundCovers({ covers }) {
	const sources = covers.filter(Boolean).map((src) => toResizedImage(src, 384));
	if (sources.length === 0) return null;

	return (
		<div
			aria-hidden="true"
			className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[1200px] overflow-hidden [mask-image:linear-gradient(to_bottom,transparent_0%,black_20%,black_55%,transparent_100%)]"
		>
			<div className="absolute top-1/2 left-1/2 w-[260vw] max-w-[3600px] min-w-[2200px] -translate-x-1/2 -translate-y-1/2 rotate-[-40deg]">
				<GridCovers sources={sources} />
			</div>
			<div className="absolute inset-0 bg-[radial-gradient(ellipse_45%_40%_at_50%_38%,var(--background)_10%,transparent_100%)] opacity-90" />
		</div>
	);
}
