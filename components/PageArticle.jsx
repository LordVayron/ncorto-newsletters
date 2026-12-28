import CardArticle from "@/components/CardArticle";
import ImageArticle from "@/components/ImageArticle";
import MarkerVerdict from "@/components/MarkerVerdict";
import LinksShare from "@/components/LinksShare";
import { renderIssueBody } from "@/lib/archive-content";
import { fillText } from "@/lib/fill-text";
import { getTexts, readLanguage } from "@/lib/languages";
import { cn } from "@/lib/utils";

// An article's page, a draft's preview included. more: other articles, after it.
export default function PageArticle({ article, newsletter, urls, more = [] }) {
	const { language } = newsletter;
	const texts = getTexts(language);
	const body = renderIssueBody({ format: "markdown", markdown: article.markdown });
	const date = new Date(article.publishedAt ?? article.updatedAt);
	const words = date.toLocaleDateString(readLanguage(language), { day: "numeric", month: "long", year: "numeric" });

	return (
		<article className="mx-auto max-w-[1280px] px-[18px]">
			<div className="flex items-center justify-between gap-4 border-y border-foreground py-[9px] text-sm">
				<a href={urls.articles} className="transition-colors duration-150 hover:text-article-accent">
					{texts.backToArticles}
				</a>
				<span className="max-md:hidden">{article.topic}</span>
				<span className="text-right tabular-nums">
					<time dateTime={date.toISOString()}>{words}</time> · {fillText(texts.minutes, { count: article.minutes })}
				</span>
			</div>
			<header className="pt-8 pb-7 text-center md:pt-[52px] md:pb-[34px]">
				<h1 className="mx-auto max-w-[22ch] font-theme-heading text-[clamp(2.625rem,6.4vw,5.5rem)] leading-[0.98] text-balance">{article.title}</h1>
				<p className="mx-auto mt-[22px] max-w-[54ch] text-lg leading-normal text-pretty text-muted-foreground md:text-xl">{article.summary}</p>
				{article.publishedAt && (
					<LinksShare url={urls.absoluteArticle(article.slug)} text={article.title} language={language} className="mt-5 justify-center" />
				)}
			</header>
			{article.imageUrl && (
				<ImageArticle
					article={article}
					alt={article.imageAlt ?? ""}
					sizes="(min-width: 1280px) 1244px, 100vw"
					isEager
					className="aspect-[16/10] md:aspect-[16/8.2]"
				/>
			)}
			<div className="mt-8 grid gap-8 md:mt-[46px] lg:grid-cols-[230px_minmax(0,640px)_230px] lg:justify-between lg:gap-10">
				<aside className={cn(!article.verdict && "max-lg:hidden")}>
					{article.verdict && <MarkerVerdict verdict={article.verdict} language={language} />}
				</aside>
				<div className="prose-issue prose-article min-w-0" dangerouslySetInnerHTML={{ __html: body.html }} />
				<aside className="text-[15px]">
					{article.sources?.length > 0 && (
						<>
							<h2 className="font-theme-heading text-[25px] leading-[1.08]">{texts.sources}</h2>
							<ul className="mt-3">
								{article.sources.map(({ name, url }) => (
									<li key={url} className="border-t border-border py-[11px]">
										<a
											href={url}
											target="_blank"
											rel="noopener"
											className="underline underline-offset-[3px] wrap-anywhere transition-colors duration-150 hover:text-article-accent"
										>
											{name}
										</a>
									</li>
								))}
							</ul>
						</>
					)}
				</aside>
			</div>
			{more.length > 0 && (
				<section className="mt-18 border-t-3 border-double border-foreground pt-[26px]">
					<h2 className="mb-[22px] font-theme-heading text-[38px] leading-[1.08]">{texts.keepReading}</h2>
					<RowArticles articles={more} urls={urls} language={language} />
				</section>
			)}
		</article>
	);
}

// Four columns with a rule between them; one under another on phones. pictures: how many of the first ones show theirs.
export function RowArticles({ articles, urls, language, pictures = 0, hasVerdict = false }) {
	return (
		<ol className="grid sm:grid-cols-2 sm:gap-x-10 sm:gap-y-9 lg:grid-cols-4">
			{articles.map((article, index) => (
				<li
					key={String(article._id)}
					className="relative border-border max-sm:border-b max-sm:py-[18px] max-sm:first:pt-0 max-sm:last:border-0 sm:before:absolute sm:before:inset-y-0 sm:before:-left-5 sm:before:w-px sm:before:bg-border sm:max-lg:odd:before:hidden lg:nth-[4n+1]:before:hidden"
				>
					<CardArticle
						article={article}
						href={urls.article(article.slug)}
						language={language}
						hasImage={index < pictures}
						isCompact
						hasVerdict={hasVerdict}
						titleClassName="text-[25px] leading-[1.08]"
					/>
				</li>
			))}
		</ol>
	);
}
