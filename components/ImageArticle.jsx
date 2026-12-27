import ImageReveal from "@/components/ImageReveal";
import { isOptimizableImage } from "@/lib/thumbnail";
import { cn } from "@/lib/utils";

export default function ImageArticle({ article, sizes, isEager = false, alt = "", className }) {
	return (
		<div className={cn("relative w-full overflow-hidden rounded bg-muted", className)}>
			<ImageReveal
				src={article.imageUrl}
				alt={alt}
				fill
				sizes={sizes}
				unoptimized={!isOptimizableImage(article.imageUrl)}
				loading={isEager ? "eager" : "lazy"}
				fetchPriority={isEager ? "high" : "auto"}
				className="object-cover object-[50%_25%]"
			/>
		</div>
	);
}
