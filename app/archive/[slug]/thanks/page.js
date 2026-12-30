import { notFound } from "next/navigation";
import CardCover from "@/components/CardCover";
import { getArchiveNewsletter, listArchiveIssues } from "@/lib/archive-data";
import { getArchiveUrls } from "@/lib/archive-hosts";
import { getTexts } from "@/lib/languages";

// A day: what changes the website refreshes its pages right away (revalidateArchive).
export const revalidate = 86400;

export function generateStaticParams() {
	return [];
}

export async function generateMetadata({ params }) {
	const newsletter = await getArchiveNewsletter((await params).slug);
	if (!newsletter) return {};
	return { title: { absolute: `${getTexts(newsletter.language).voteTitle} · ${newsletter.name}` }, robots: { index: false, follow: true } };
}

// Where an issue's votes lead: links like /thanks?vote=great in its email, one per answer. The issue's report counts the
// clicks on each, so the page itself stores nothing.
export default async function ThanksPage({ params }) {
	const newsletter = await getArchiveNewsletter((await params).slug);
	if (!newsletter) notFound();

	const issues = await listArchiveIssues(newsletter, { limit: 4 });
	const urls = getArchiveUrls(newsletter);
	const texts = getTexts(newsletter.language);

	return (
		<>
			<section className="mx-auto flex max-w-2xl flex-col items-center px-5 pt-24 pb-20 text-center max-md:pt-16 max-md:pb-14">
				<h1 className="text-5xl font-theme-heading text-balance animate-enter sm:text-6xl">{texts.voteTitle}</h1>
				<p style={{ "--stagger": 1 }} className="mt-5 text-lg text-muted-foreground text-balance animate-enter">
					{texts.voteText}
				</p>
			</section>
			{issues.length > 0 && (
				<section className="mx-auto max-w-[1432px] px-4 pb-32">
					<h2 className="mb-6 text-center text-sm font-medium text-muted-foreground">{texts.keepReading}</h2>
					<ol className="grid grid-cols-2 gap-x-3 gap-y-8 md:gap-6 lg:grid-cols-4">
						{issues.map((issue, index) => (
							<li key={issue._id.toString()}>
								<CardCover issue={issue} newsletter={newsletter} href={urls.post(issue.archiveSlug)} isEager stagger={index} />
							</li>
						))}
					</ol>
				</section>
			)}
		</>
	);
}
