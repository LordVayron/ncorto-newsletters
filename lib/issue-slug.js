import { withoutMergeTags } from "./merge-tags.js";
import { slugify } from "./slug.js";

const MAX_ISSUE_SLUG_LENGTH = 50;
const MIN_ISSUE_SLUG_WORDS = 3;
// Emojis, flags, and punctuation followed by a space, which 34,358 doesn't have.
const HEADLINE_BREAK = /[\p{Extended_Pictographic}\p{Regional_Indicator}|•—]|[,;:!?](?=\s|$)|\s[-–]\s/u;
// Never a negation: without it, a link would say the opposite of its issue.
const FILLER_WORDS = new Set(
	("a al ante con cual de del desde e el en entre es esta este la las lo los mas o para pero por que se su sus tras u un una y ya " +
		"an and are as at by for from has have how in into is it its of on or our that the their this to was we will with you your")
		.split(" ")
);

// The end of an issue's address, from its subject: all of a short one, and of a longer one its first headline, or as
// many as make a few words, without filler words, cut between words.
export function getIssueSlug(subject) {
	const text = withoutMergeTags(subject);
	const whole = slugify(text, Infinity);
	if (whole.length <= MAX_ISSUE_SLUG_LENGTH) return whole || "issue";

	const words = [];
	for (const headline of text.split(HEADLINE_BREAK)) {
		if (words.length >= MIN_ISSUE_SLUG_WORDS) break;
		words.push(...slugify(headline, Infinity).split("-").filter((word) => word && !FILLER_WORDS.has(word)));
	}
	return cutWords(words.length > 0 ? words.join("-") : whole);
}

// Whether an address an issue has would be shorter as getIssueSlug makes it. One that only differs by the number a
// taken address gets is as short as it can be.
export function canShortenSlug(slug, suggestion) {
	return suggestion.length < slug.length && !(slug.startsWith(`${suggestion}-`) && /^\d+$/.test(slug.slice(suggestion.length + 1)));
}

function cutWords(slug) {
	if (slug.length <= MAX_ISSUE_SLUG_LENGTH) return slug;
	const end = slug.lastIndexOf("-", MAX_ISSUE_SLUG_LENGTH);
	return slug.slice(0, end > 0 ? end : MAX_ISSUE_SLUG_LENGTH);
}
