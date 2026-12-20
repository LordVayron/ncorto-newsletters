import ButtonSubscribe from "@/components/ButtonSubscribe";
import ShellHeaderFloating from "@/components/ShellHeaderFloating";
import TickerCrypto from "@/components/TickerCrypto";
import { getTickerCoins } from "@/lib/crypto-prices";

export default async function HeaderArchive({ newsletter, indexHref }) {
	const coins = await getTickerCoins(newsletter.slug);

	return (
		<ShellHeaderFloating indexHref={indexHref} ticker={coins.length > 0 ? <TickerCrypto coins={coins} /> : null}>
			<a
				href={indexHref}
				className="truncate text-[15px] font-semibold tracking-[0.14em] text-foreground uppercase"
			>
				{newsletter.name}
			</a>
			<ButtonSubscribe />
		</ShellHeaderFloating>
	);
}
