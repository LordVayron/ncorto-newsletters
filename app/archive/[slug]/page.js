import { notFound } from "next/navigation";
import BackgroundCovers from "@/components/BackgroundCovers";
import CardCover from "@/components/CardCover";
import FormSubscribe from "@/components/FormSubscribe";
import { ModeForced } from "@/components/ProviderTheme";
import ScriptJsonLd from "@/components/ScriptJsonLd";
import TrackView from "@/components/TrackView";
import { loadArchiveAuthor } from "@/lib/archive-author";
import { getArchiveNewsletter, listArchiveIssues, toSubscribePitch, withIndexing } from "@/lib/archive-data";
import { getArchiveUrls } from "@/lib/archive-hosts";
import { getHomeSeo } from "@/lib/archive-seo";
import { splitWordmark } from "@/lib/issue-headlines";
import { resolveTheme } from "@/lib/themes";
import { cn } from "@/lib/utils";

// A day: what changes the website refreshes its pages right away (revalidateArchive).
export const revalidate = 86400;

export function generateStaticParams() {
	return [];
}

export async function generateMetadata({ params }) {
	const newsletter = await getArchiveNewsletter((await params).slug);
	if (!newsletter) return {};
	const [indexed, author] = await Promise.all([withIndexing(newsletter), loadArchiveAuthor(newsletter)]);
	return getHomeSeo(indexed, undefined, author).metadata;
}

export default async function ArchivePage({ params }) {
	const newsletter = await getArchiveNewsletter((await params).slug);
	if (!newsletter) notFound();

	const [issues, author] = await Promise.all([listArchiveIssues(newsletter), loadArchiveAuthor(newsletter)]);
	const urls = getArchiveUrls(newsletter);
	const pitch = toSubscribePitch(newsletter);
	const ordered = [...issues.filter((issue) => issue.archivePinned), ...issues.filter((issue) => !issue.archivePinned)];
	const { before, mark, after } = splitWordmark(newsletter.name);

	return (
		<>
			{/* The covers are drawn for a dark page: only an appearance its owner chose shows them on a light one. */}
			{resolveTheme(newsletter.theme).appearance === "auto" && <ModeForced mode="dark" />}
			<TrackView newsletterId={newsletter._id.toString()} />
			<ScriptJsonLd data={getHomeSeo(newsletter, undefined, author).jsonLd} />
			<section className="relative isolate -mt-20">
				<BackgroundCovers covers={ordered.slice(0, 12).map((issue) => issue.thumbnailUrl)} />
				<div className="mx-auto flex max-w-2xl flex-col items-center px-5 pt-[248px] pb-[240px] text-center max-md:pt-32 max-md:pb-32">
					<h1 className="font-theme-heading text-[clamp(3.75rem,11vw,6.75rem)] leading-[0.85] tracking-[-0.03em] text-foreground animate-enter">
						{before}
						{mark && <span className="text-primary italic">{mark}</span>}
						{after}
					</h1>
					{newsletter.description && (
						<p
							style={{ "--stagger": 1 }}
							className={cn(
								"mt-8 max-w-[544px] text-balance animate-enter",
								newsletter.supportingText
									? "text-[22px] leading-7 font-medium text-foreground"
									: "text-[17px] leading-[23.8px] font-[450] tracking-[0.0025em] text-foreground/70"
							)}
						>
							{newsletter.description}
						</p>
					)}
					{newsletter.supportingText && (
						<p
							style={{ "--stagger": 1 }}
							className={cn("max-w-[592px] leading-6 font-[450] text-balance text-foreground/70 animate-enter", newsletter.description ? "mt-3" : "mt-8")}
						>
							{newsletter.supportingText}
						</p>
					)}
					<div id="subscribe" style={{ "--stagger": 2 }} className="mt-8 w-full max-w-[384px] scroll-mt-24 animate-enter">
						<FormSubscribe newsletter={pitch} isSplit />
					</div>
				</div>
			</section>

			{ordered.length > 0 && (
				<section className="mx-auto max-w-[1432px] px-4 pb-32">
					<ol className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-6 lg:grid-cols-4">
						{ordered.map((issue, index) => (
							<li key={issue._id.toString()}>
								<CardCover
									issue={issue}
									newsletter={newsletter}
									href={urls.post(issue.archiveSlug)}
									isEager={index < 4}
									stagger={index % 4}
								/>
							</li>
						))}
					</ol>
				</section>
			)}
		</>
	);
}
