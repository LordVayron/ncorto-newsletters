import AvatarUser from "@/components/AvatarUser";
import { getTexts } from "@/lib/languages";
import { cn } from "@/lib/utils";

// An issue's own author on its page (lib/authors.js findWebAuthor): "By <name>", after their photo when they have one.
// Their address is never on the page. The words around the name are in the newsletter's language.
export default function BylineAuthor({ author, language, className }) {
	const [before, after = ""] = getTexts(language).byline.split("{name}");
	return (
		<span className={cn("flex min-w-0 items-center gap-2", className)}>
			{author.imageUrl && <AvatarUser name={author.name} image={author.imageUrl} size={24} />}
			<span className="truncate">
				{before}
				<span className="font-medium text-foreground">{author.name}</span>
				{after}
			</span>
		</span>
	);
}
