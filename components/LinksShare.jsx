import ButtonCopyLink from "@/components/ButtonCopyLink";
import ListIconLinks from "@/components/ListIconLinks";
import { getTexts } from "@/lib/languages";
import { getShareLinks } from "@/lib/social";
import { cn } from "@/lib/utils";

export default function LinksShare({ url, text, language, className }) {
	const { shareOn, copyLink, linkCopied } = getTexts(language);
	const items = getShareLinks({ url, text, shareOn }).map(({ href, label, path }) => ({
		href,
		label,
		rel: "noopener",
		platform: { path },
	}));
	return (
		<div className={cn("flex items-center gap-0.5", className)}>
			<ListIconLinks items={items} />
			<ButtonCopyLink url={url} label={copyLink} copiedLabel={linkCopied} />
		</div>
	);
}
