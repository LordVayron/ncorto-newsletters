import ImageArticle from "@/components/ImageArticle";
import { LineVerdict } from "@/components/MarkerVerdict";
import { getTexts } from "@/lib/languages";
import { fillText } from "@/lib/fill-text";
import { cn } from "@/lib/utils";

// An article in a list: its headline, then its topic and reading time. hasImage: under its picture, when it has one.
// isCompact: beside a small one on phones. hasVerdict: with its verdict, when it has one.
export default function CardArticle({ article, href, language, hasImage = false, isCompact = false, hasVerdict = false, titleClassName, className }) {
	const isBeside = isCompact && hasImage && Boolean(article.imageUrl);
	return (
		<a href={href} className={cn("group block outline-none", isBeside && "max-sm:flex max-sm:flex-row-reverse max-sm:items-start max-sm:gap-4", className)}>
			{hasImage && article.imageUrl && (
				<ImageArticle
					article={article}
					sizes={isBeside ? "(min-width: 1024px) 280px, (min-width: 640px) 50vw, 112px" : "(min-width: 1024px) 280px, 100vw"}
					className={cn("mb-3.5 aspect-[16/9]", isBeside && "max-sm:mb-0 max-sm:aspect-[4/3] max-sm:w-28 max-sm:shrink-0")}
				/>
			)}
			<div className="min-w-0 flex-1">
				<h3
					className={cn(
						"font-theme-heading text-[27px] leading-[1.08] text-balance transition-colors duration-150 group-hover:text-article-accent group-focus-visible:text-article-accent",
						titleClassName
					)}
				>
					{article.title}
				</h3>
				{hasVerdict && article.verdict?.value && <LineVerdict verdict={article.verdict} language={language} className="mt-3" />}
				<LineArticle article={article} language={language} className="mt-2.5 text-sm" />
			</div>
		</a>
	);
}

export function LineArticle({ article, language, className }) {
	return (
		<p className={cn("text-muted-foreground tabular-nums", className)}>
			<span className="text-article-accent">{article.topic}</span> ·{" "}
			{fillText(getTexts(language).minutes, { count: article.minutes })}
		</p>
	);
}
