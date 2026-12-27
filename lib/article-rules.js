export const VERDICTS = ["positive", "negative", "neutral"];
export const MAX_ARTICLE_TITLE_LENGTH = 160;
export const MAX_ARTICLE_SUMMARY_LENGTH = 300;
export const MAX_ARTICLE_TOPIC_LENGTH = 40;
export const MAX_ARTICLE_BODY_LENGTH = 60_000;
export const MAX_ARTICLE_SOURCES = 12;
export const MAX_VERDICT_AUDIENCE_LENGTH = 60;
export const MAX_VERDICT_REASON_LENGTH = 140;
const WORDS_PER_MINUTE = 220;

// Drafts' own pages are at /articles/draft/<token>.
export const RESERVED_ARTICLE_SLUG = "draft";

export function getReadingMinutes(markdown) {
	const text = String(markdown ?? "").replace(/\]\([^)\s]*\)/g, "]");
	return Math.max(1, Math.round((text.match(/[\p{L}\p{N}]+/gu)?.length ?? 0) / WORDS_PER_MINUTE));
}

// What an article still needs before it's published, in words, or an empty list.
export function getMissingFields(article) {
	return [
		!article.title?.trim() && "title",
		!article.summary?.trim() && "summary",
		!article.topic?.trim() && "topic",
		!article.markdown?.trim() && "body",
		!article.sources?.length && "sources",
	].filter(Boolean);
}

export function isWebUrl(value) {
	try {
		return ["http:", "https:"].includes(new URL(value).protocol);
	} catch {
		return false;
	}
}
