import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { getTickerCoins } from "../lib/crypto-prices.js";

// The prices a newsletter's website shows in its header (components/TickerCrypto.jsx), from CoinGecko's markets.
const realFetch = globalThis.fetch;
afterEach(() => {
	globalThis.fetch = realFetch;
});

const coin = (id, extra = {}) => ({
	id,
	symbol: id.slice(0, 3),
	name: id,
	image: `https://coin-images.coingecko.com/coins/images/1/large/${id}.png`,
	current_price: 100,
	price_change_percentage_24h: -1.5,
	...extra,
});

test("a newsletter without a ticker asks nothing", async () => {
	globalThis.fetch = () => assert.fail("no request");
	assert.deepEqual(await getTickerCoins("some-newsletter"), []);
});

test("coins come in the ticker's order, with CoinGecko's logos only", async () => {
	let asked;
	globalThis.fetch = async (url) => {
		asked = String(url);
		return Response.json([
			coin("ethereum", { current_price: 2318.4 }),
			coin("bitcoin", { current_price: 46495, price_change_percentage_24h: null }),
			coin("solana", { image: "https://attacker.example.com/logo.png" }),
			coin("ripple", { image: "javascript:alert(1)" }),
			coin("dogecoin", { current_price: "free" }),
		]);
	};
	const coins = await getTickerCoins("web3encorto");
	assert.match(asked, /^https:\/\/api\.coingecko\.com\/api\/v3\/coins\/markets\?vs_currency=usd&ids=bitcoin,ethereum,/);
	assert.deepEqual(
		coins.map(({ id, symbol, price, change }) => [id, symbol, price, change]),
		[
			["bitcoin", "BIT", 46495, 0],
			["ethereum", "ETH", 2318.4, -1.5],
		]
	);
});

test("the header goes without prices when CoinGecko fails", async () => {
	globalThis.fetch = async () => new Response("rate limited", { status: 429 });
	assert.deepEqual(await getTickerCoins("web3encorto"), []);
	globalThis.fetch = async () => {
		throw new Error("offline");
	};
	assert.deepEqual(await getTickerCoins("web3encorto"), []);
	globalThis.fetch = async () => Response.json({ status: { error_code: 429 } });
	assert.deepEqual(await getTickerCoins("web3encorto"), []);
});
