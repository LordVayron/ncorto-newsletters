import { getTexts } from "@/lib/languages";
import { cn } from "@/lib/utils";

const COLORS = {
	positive: "text-[#1b7f47] dark:text-[#5fd38d]",
	negative: "text-[#c23a2e] dark:text-[#ff7a70]",
	neutral: "text-[#5f6060] dark:text-[#c3c4c4]",
};
const ARROWS = {
	positive: "M4 20 20 4M8 4h12v12",
	negative: "M4 4 20 20M20 8v12H8",
	neutral: "M3 12h18M14 5l7 7-7 7",
};

// Whether the news is good or bad, who for and why, as the article's verdict says.
export default function MarkerVerdict({ verdict, language }) {
	return (
		<div className="text-[15px]">
			<div className={cn("border-t border-current pt-4", COLORS[verdict.value])}>
				<p className="flex items-center gap-2.5 font-theme-heading text-[58px] leading-[0.95]">
					{getTexts(language)[verdict.value]}
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="size-[34px] shrink-0">
						<path d={ARROWS[verdict.value]} />
					</svg>
				</p>
			</div>
			<p className="mt-1 text-sm text-muted-foreground">{verdict.audience}</p>
			<p className="mt-3 leading-normal">{verdict.reason}</p>
		</div>
	);
}
