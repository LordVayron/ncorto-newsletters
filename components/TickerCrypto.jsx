import { cn } from "@/lib/utils";

const USD = {
	large: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }),
	medium: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }),
	small: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumSignificantDigits: 4 }),
};

// Prices that drift right to left, fading in and out at both ends. The list repeats once so the loop has no seam.
export default function TickerCrypto({ coins, className }) {
	if (coins.length === 0) return null;

	return (
		<div
			className={cn(
				"overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_18%,black_82%,transparent)]",
				className
			)}
		>
			<ul className="flex w-max items-center gap-9 motion-safe:animate-[ticker-drift_50s_linear_infinite] hover:[animation-play-state:paused]">
				{[0, 1].map((copy) =>
					coins.map((coin) => (
						<li
							key={`${copy}-${coin.id}`}
							aria-hidden={copy === 1 || undefined}
							className="flex items-center gap-2 whitespace-nowrap"
						>
							{/* eslint-disable-next-line @next/next/no-img-element -- CoinGecko's own small logos */}
							<img src={coin.image} alt="" width={20} height={20} className="size-5 rounded-full" />
							<span className="font-mono text-[11px] tracking-[0.1em] text-foreground/50">{coin.symbol}</span>
							<span className="text-[13px] text-foreground tabular-nums">{formatPrice(coin.price)}</span>
							<span
								className={cn(
									"text-[11px] tabular-nums",
									coin.change >= 0 ? "text-[#5dcaa5]" : "text-[#f09595]"
								)}
							>
								<span aria-hidden="true">{coin.change >= 0 ? "▲" : "▼"}</span> {Math.abs(coin.change).toFixed(1)}%
							</span>
						</li>
					))
				)}
			</ul>
		</div>
	);
}

function formatPrice(price) {
	if (price >= 1000) return USD.large.format(price);
	if (price >= 1) return USD.medium.format(price);
	return USD.small.format(price);
}
