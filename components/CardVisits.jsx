import { ArrowDown, ArrowUp } from "lucide-react";
import ChartSends from "@/components/ChartSends";
import ListVisitSources from "@/components/ListVisitSources";
import { formatNumber } from "@/lib/format";
import { buildSendBars, compareVisits, getBarUnit } from "@/lib/overview-series";
import { cn } from "@/lib/utils";
import { listVisitSources } from "@/lib/visit-sources";

const LABELS = { value: "Visits", total: "website visits", empty: "No visits in this period" };

// The website's visits over the period, its home page and its issues' pages together, against the period before.
// counts: lib/overview-data.js getVisits.
export default function CardVisits({ counts, points, period }) {
	const { total, difference } = compareVisits(counts);
	const Icon = difference > 0 ? ArrowUp : ArrowDown;

	return (
		<div className="flex flex-col gap-6 rounded-2xl bg-card p-5 shadow-border animate-fade-in sm:p-6">
			<div className="flex flex-col gap-1">
				<h2 className="text-sm font-medium text-muted-foreground">Website visits</h2>
				<p className="text-3xl font-semibold tracking-tight tabular-nums">{formatNumber(total)}</p>
				<p className="text-sm text-muted-foreground tabular-nums">
					{difference === 0 ? (
						`Same as the ${period.span} before`
					) : (
						<>
							<span className={cn("font-medium", difference > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400")}>
								<Icon className="mr-0.5 inline size-3.5 align-[-2px]" aria-hidden="true" />
								{formatNumber(Math.abs(difference))} {difference > 0 ? "more" : "fewer"}
							</span>{" "}
							than the {period.span} before
						</>
					)}
				</p>
			</div>
			<ChartSends bars={buildSendBars(points, counts)} unit={getBarUnit(points)} isLive={!period.from} labels={LABELS} hasPrevious={false} />
			<ListVisitSources sources={listVisitSources(counts.sources, total)} total={total} />
		</div>
	);
}
