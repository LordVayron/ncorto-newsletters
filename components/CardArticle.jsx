import ImageArticle from "@/components/ImageArticle";
import { getTexts } from "@/lib/languages";
import { fillText } from "@/lib/fill-text";
import { cn } from "@/lib/utils";

// An article in a list: its headline, then its topic and reading time. hasImage: under its picture, when it has one.
export default function CardArticle({ article, href, language, hasImage = false, titleClassName, className }) {
	return (
		<a href={href} className={cn("group block outline-none", className)}>
			{hasImage && article.imageUrl && (
				<ImageArticle article={article} sizes="(min-width: 1024px) 280px, 100vw" className="mb-3.5 aspect-[16/9]" />
			)}
			<h3
				className={cn(
					"font-theme-heading text-[27px] leading-[1.08] text-balance transition-colors duration-150 group-hover:text-article-accent group-focus-visible:text-article-accent",
					titleClassName
				)}
			>
				{article.title}
			</h3>
			<LineArticle article={article} language={language} className="mt-2.5 text-sm" />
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
