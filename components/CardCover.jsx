import ImageReveal from "@/components/ImageReveal";
import { getShareCardUrl } from "@/lib/archive-seo";
import { isOptimizableImage } from "@/lib/thumbnail";

// Four columns from lg, three from md, two on phones, in a grid at most 1400px wide. Most pictures are 16:9: filling the
// portrait frame's height makes them 2.22 times as wide as the frame, so that's the width to ask for.
const COVER_SIZES = "(min-width: 1432px) 738px, (min-width: 1024px) 54vw, (min-width: 768px) 71vw, 107vw";

// An issue as a portrait magazine cover, its title under it. Covers are meant to be 4:5; wider pictures are cropped.
export default function CardCover({ issue, newsletter, href, isEager = false, stagger = 0 }) {
	const src = issue.thumbnailUrl || getShareCardUrl(newsletter, issue, undefined, "dark");

	return (
		<a href={href} className="group flex flex-col gap-3 outline-none">
			<div className="relative aspect-[411/513] w-full overflow-hidden rounded-[2px] bg-white/[0.04] transition-transform duration-300 ease-[cubic-bezier(0.3,1.4,0.5,1)] after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_4px_#ffffff09] motion-reduce:transition-none md:group-hover:-translate-y-1.5 md:group-focus-visible:-translate-y-1.5 max-md:group-active:scale-[0.98]">
				<ImageReveal
					src={src}
					alt=""
					fill
					sizes={COVER_SIZES}
					unoptimized={!isOptimizableImage(src)}
					loading={isEager ? "eager" : "lazy"}
					fetchPriority={isEager ? "high" : "auto"}
					style={{ "--stagger": stagger }}
					className="object-cover"
				/>
			</div>
			<h3 className="text-[15px] leading-[21px] font-[550] tracking-[0.0025em] text-balance text-center text-foreground">
				{issue.subject.trim()}
			</h3>
		</a>
	);
}
