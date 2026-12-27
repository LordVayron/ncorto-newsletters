import ButtonSubscribe from "@/components/ButtonSubscribe";
import NavArchive from "@/components/NavArchive";
import ShellHeaderFloating from "@/components/ShellHeaderFloating";
import TickerCrypto from "@/components/TickerCrypto";
import { getTickerCoins } from "@/lib/crypto-prices";
import { getTexts } from "@/lib/languages";
import { cn } from "@/lib/utils";

// articlesHref: where its articles are, once it has some.
export default async function HeaderArchive({ newsletter, indexHref, articlesHref = null }) {
	const coins = await getTickerCoins(newsletter.slug);
	const { newsletter: issues, articles } = getTexts(newsletter.language);

	return (
		<ShellHeaderFloating indexHref={indexHref} ticker={coins.length > 0 ? <TickerCrypto coins={coins} /> : null}>
			<a
				href={indexHref}
				className={cn(
					"truncate text-[15px] font-semibold tracking-[0.14em] text-foreground uppercase",
					articlesHref && "max-sm:text-[13px] max-sm:tracking-[0.08em]"
				)}
			>
				{newsletter.name}
			</a>
			{articlesHref && <NavArchive indexHref={indexHref} articlesHref={articlesHref} texts={{ newsletter: issues, articles }} />}
			<ButtonSubscribe className={cn(articlesHref && "max-sm:px-2.5 max-sm:text-sm")} />
		</ShellHeaderFloating>
	);
}
