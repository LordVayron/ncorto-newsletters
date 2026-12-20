import "server-only";

// The coins a newsletter's website shows prices of in its header, by its slug, in CoinGecko's ids.
const TICKERS = {
	web3encorto: ["bitcoin", "ethereum", "solana", "ripple", "binancecoin", "dogecoin", "cardano", "avalanche-2"],
};
const MARKETS_URL = "https://api.coingecko.com/api/v3/coins/markets";
// CoinGecko's free API allows a few calls a minute; every visitor shares one copy for this long.
const REFRESH_SECONDS = 120;

export async function getTickerCoins(slug) {
	const ids = TICKERS[slug];
	if (!ids) return [];
	try {
		const url = `${MARKETS_URL}?vs_currency=usd&ids=${ids.join(",")}&price_change_percentage=24h`;
		const response = await fetch(url, {
			headers: { accept: "application/json" },
			next: { revalidate: REFRESH_SECONDS },
			signal: AbortSignal.timeout(4000),
		});
		if (!response.ok) return [];
		const markets = await response.json();
		if (!Array.isArray(markets)) return [];
		return ids
			.map((id) => markets.find((coin) => coin?.id === id))
			.filter((coin) => coin && Number.isFinite(coin.current_price) && isLogoUrl(coin.image))
			.map((coin) => ({
				id: coin.id,
				symbol: String(coin.symbol).toUpperCase().slice(0, 10),
				name: String(coin.name).slice(0, 40),
				image: coin.image,
				price: coin.current_price,
				change: Number.isFinite(coin.price_change_percentage_24h) ? coin.price_change_percentage_24h : 0,
			}));
	} catch {
		return [];
	}
}

function isLogoUrl(value) {
	if (typeof value !== "string" || !URL.canParse(value)) return false;
	const url = new URL(value);
	return url.protocol === "https:" && url.hostname.endsWith(".coingecko.com");
}
