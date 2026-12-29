import CanvasCoverStrips from "@/components/CanvasCoverStrips";
import { toResizedImage } from "@/lib/thumbnail";

const COVERS = 6;
const WIDTHS = [640, 828, 1200];

// Behind the archive's masthead: the newsletter's latest covers, cut into upright strips and fading into the page.
export default function BackgroundCovers({ covers }) {
	const sources = [...new Set(covers.filter(Boolean))].slice(0, COVERS).map((cover) => {
		const src = toResizedImage(cover, 384);
		return { src, srcSet: src === cover ? undefined : WIDTHS.map((width) => `${toResizedImage(cover, width)} ${width}w`).join(", ") };
	});
	if (sources.length === 0) return null;

	return (
		<div
			aria-hidden="true"
			className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[900px] overflow-hidden [mask-image:linear-gradient(to_bottom,transparent_0,black_130px,black_62%,transparent_100%)]"
		>
			<CanvasCoverStrips covers={sources} />
		</div>
	);
}
