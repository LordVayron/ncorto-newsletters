// Where a visit to a newsletter's website comes from. The visitor's browser works it out and sends its key alone
// (components/TrackView.jsx), so the page they came from never leaves it. domain: the source's website, for its favicon.
export const VISIT_SOURCES = [
	{ key: "google", label: "Google", domain: "google.com" },
	{ key: "bing", label: "Bing", domain: "bing.com" },
	{ key: "search", label: "Other search engines" },
	{ key: "ai", label: "AI assistants" },
	{ key: "social", label: "Social media" },
	{ key: "email", label: "Email" },
	{ key: "other", label: "Other websites" },
	{ key: "direct", label: "Direct" },
];
export const VISIT_SOURCE_KEYS = VISIT_SOURCES.map(({ key }) => key);
// The visits counted before their source was, or whose browser gave none.
export const UNKNOWN_SOURCE = "unknown";

const GOOGLE_PATTERN = /^((www|news)\.)?google\.(com|[a-z]{2}|com?\.[a-z]{2})$/;
// Hosts and Android apps, which name themselves in the referrer: android-app://com.google.android.gm. A host covers its
// subdomains, and the first match wins: mail.yahoo.com before yahoo.com.
const SOURCE_HOSTS = [
	["google", ["com.google.android.googlequicksearchbox"]],
	["bing", ["bing.com"]],
	["ai", ["chatgpt.com", "chat.openai.com", "perplexity.ai", "claude.ai", "gemini.google.com", "copilot.microsoft.com", "grok.com", "chat.deepseek.com"]],
	[
		"email",
		["mail.google.com", "com.google.android.gm", "mail.yahoo.com", "mail.aol.com", "outlook.live.com", "outlook.office.com", "outlook.office365.com", "mail.proton.me", "app.fastmail.com", "mail.zoho.com"],
	],
	["search", ["duckduckgo.com", "yahoo.com", "ecosia.org", "search.brave.com", "yandex.com", "yandex.ru", "baidu.com", "startpage.com", "qwant.com", "kagi.com"]],
	[
		"social",
		["x.com", "twitter.com", "t.co", "facebook.com", "instagram.com", "threads.net", "threads.com", "linkedin.com", "lnkd.in", "com.linkedin.android", "tiktok.com", "youtube.com", "reddit.com", "com.reddit.frontpage", "pinterest.com", "t.me", "telegram.org", "org.telegram.messenger", "whatsapp.com", "wa.me", "com.whatsapp", "discord.com", "bsky.app", "mastodon.social", "substack.com", "news.ycombinator.com"],
	],
];

function readHost(referrer) {
	try {
		return new URL(referrer).hostname.toLowerCase();
	} catch {
		return null;
	}
}

function findSource(host) {
	if (GOOGLE_PATTERN.test(host)) return "google";
	return SOURCE_HOSTS.find(([, hosts]) => hosts.some((known) => host === known || host.endsWith(`.${known}`)))?.[0] ?? null;
}

// utm_source is a name, like instagram, or a host, like chatgpt.com.
function findTaggedSource(params) {
	if (params.get("utm_medium")?.toLowerCase() === "email") return "email";
	const name = params.get("utm_source")?.trim().toLowerCase();
	if (!name) return null;
	return findSource(name) ?? findSource(`${name}.com`);
}

// null for a page opened from another of the same website: the visit's source is its first page's. A known referrer wins
// over the link's own tags, which stay on it when a reader shares it somewhere else.
export function getVisitSource({ referrer, search, host }) {
	const from = readHost(referrer);
	if (from && from === host) return null;
	return (from && findSource(from)) || findTaggedSource(new URLSearchParams(search)) || (from ? "other" : "direct");
}

// { source: visits } as the report shows them: most first, none without visits, and what no source was counted for last.
export function listVisitSources(counts, total) {
	const listed = VISIT_SOURCE_KEYS.map((source) => ({ source, visits: counts[source] ?? 0 }))
		.filter(({ visits }) => visits > 0)
		.sort((a, b) => b.visits - a.visits);
	const unknown = total - listed.reduce((sum, { visits }) => sum + visits, 0);
	return unknown > 0 ? [...listed, { source: UNKNOWN_SOURCE, visits: unknown }] : listed;
}
