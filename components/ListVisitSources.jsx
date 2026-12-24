import { CircleHelp, Link2, Mail, MousePointerClick, Search, Sparkles, Users } from "lucide-react";
import ImageFavicon from "@/components/ImageFavicon";
import { formatNumber } from "@/lib/format";
import { UNKNOWN_SOURCE, VISIT_SOURCES } from "@/lib/visit-sources";

const ICONS = { search: Search, ai: Sparkles, social: Users, email: Mail, other: Link2, direct: MousePointerClick, [UNKNOWN_SOURCE]: CircleHelp };
const SOURCES = new Map([...VISIT_SOURCES, { key: UNKNOWN_SOURCE, label: "Not recorded" }].map((source) => [source.key, source]));

// Where the website's visits came from: sources as lib/visit-sources.js listVisitSources gives them.
export default function ListVisitSources({ sources, total }) {
	if (sources.length === 0) return null;
	return (
		<div className="flex flex-col gap-3 border-t border-border/60 pt-5">
			<h3 className="text-sm font-medium text-muted-foreground">Where they came from</h3>
			<ul className="flex flex-col gap-1">
				{sources.map(({ source, visits }) => {
					const { label, domain } = SOURCES.get(source);
					const Icon = ICONS[source];
					const share = Math.round((visits / total) * 100);
					return (
						<li key={source} className="relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm">
							<span aria-hidden="true" className="absolute inset-y-0 left-0 rounded-lg bg-muted" style={{ width: `${share}%` }} />
							<span className="relative flex size-4 shrink-0 items-center justify-center text-muted-foreground">
								{domain ? <ImageFavicon domain={domain} /> : <Icon className="size-4" aria-hidden="true" />}
							</span>
							<span className="relative min-w-0 flex-1 truncate">{label}</span>
							<span className="relative font-medium tabular-nums">{formatNumber(visits)}</span>
							<span className="relative w-10 text-right text-muted-foreground tabular-nums">{share}%</span>
						</li>
					);
				})}
			</ul>
		</div>
	);
}
