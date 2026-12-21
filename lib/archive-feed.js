import { getArchiveUrls } from "./archive-hosts.js";
import { getIssueDate } from "./archive-issues.js";
import { getShareImage } from "./archive-seo.js";
import { getAppUrl } from "./config.js";
import { readLanguage } from "./languages.js";

export const FEED_ISSUES = 30;

// XML 1.0 refuses these even escaped, lone surrogates included: one in a title would break the whole feed.
const INVALID_XML_CHARACTERS = /[^\t\n\r\u{20}-\u{D7FF}\u{E000}-\u{FFFD}\u{10000}-\u{10FFFF}]/gu;

function escapeXml(value) {
	return String(value)
		.replace(INVALID_XML_CHARACTERS, "")
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;");
}

function element(name, value) {
	return value ? `<${name}>${escapeXml(value)}</${name}>` : "";
}

function dateElement(name, date) {
	return date ? element(name, new Date(date).toUTCString()) : "";
}

// The guid is the issue's ID, not its URL: a new slug or domain would show every issue again as unread.
function toItem(newsletter, issue, urls, appUrl) {
	return [
		"<item>",
		element("title", issue.subject),
		element("link", urls.absolutePost(issue.archiveSlug)),
		`<guid isPermaLink="false">${escapeXml(issue._id)}</guid>`,
		dateElement("pubDate", getIssueDate(issue)),
		element("description", issue.previewText),
		`<media:content url="${escapeXml(getShareImage(newsletter, issue, appUrl).url)}" medium="image"/>`,
		"</item>",
	].join("");
}

// issues: from listArchiveIssues, newest first, so what the website doesn't list stays out.
export function buildFeed(newsletter, issues, appUrl = getAppUrl()) {
	const urls = getArchiveUrls(newsletter, { appUrl });
	return [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">',
		"<channel>",
		element("title", newsletter.name),
		element("link", urls.siteIndex),
		`<atom:link href="${escapeXml(urls.feed)}" rel="self" type="application/rss+xml"/>`,
		// RSS requires a description.
		element("description", newsletter.description || newsletter.name),
		element("language", readLanguage(newsletter.language)),
		dateElement("lastBuildDate", getIssueDate(issues[0])),
		...issues.map((issue) => toItem(newsletter, issue, urls, appUrl)),
		"</channel>",
		"</rss>",
	]
		.filter(Boolean)
		.join("\n");
}
