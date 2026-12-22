import AvatarNewsletter from "@/components/AvatarNewsletter";
import BadgeMadeWith from "@/components/BadgeMadeWith";
import LinksSocial from "@/components/LinksSocial";
import PickerMode from "@/components/PickerMode";
import { isCloud } from "@/lib/config";
import { currentYear } from "@/lib/format";
import { resolveTheme } from "@/lib/themes";

// Readers pick light or dark only where the theme's appearance leaves it to them.
export default function FooterArchive({ newsletter, indexHref }) {
	const isModePicked = resolveTheme(newsletter.theme).appearance === "auto";
	return (
		<footer className="border-t border-border/60">
			<div className="mx-auto flex max-w-5xl flex-col items-center gap-3 px-5 pt-10 pb-10 text-center">
				<a href={indexHref} className="flex items-center gap-2.5 font-medium tracking-tight [font-family:var(--theme-font-heading)]">
					<AvatarNewsletter newsletter={newsletter} size={28} />
					{newsletter.name}
				</a>
				{newsletter.description && (
					<p className="max-w-sm text-sm text-muted-foreground text-balance">{newsletter.description}</p>
				)}
				<LinksSocial links={newsletter.socialLinks} />
				<p className="mt-3 text-xs text-muted-foreground tabular-nums">
					© {currentYear()} {newsletter.name}
				</p>
				<div className="flex items-center gap-2">
					{isCloud() && <BadgeMadeWith slug={newsletter.slug} />}
					{isModePicked && <PickerMode />}
				</div>
			</div>
		</footer>
	);
}
