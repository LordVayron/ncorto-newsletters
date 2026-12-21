import { decodeEntities } from "./clean-html.js";
import { toIssueBody } from "./issue-body.js";
import { sanitizeHtmlBlock, sanitizeIssueHtml } from "./safe-html.js";
import { toResizedImage } from "./thumbnail.js";

// Twice the article's column, for sharp screens.
const IMAGE_WIDTH = 1200;

// The first picture is the hero, so it loads right away; the rest wait until they scroll into view.
function prioritizeImages(html) {
	let index = 0;
	return html.replace(/<img\b([^>]*?)\/?>/gi, (_, attributes) => {
		index += 1;
		const loading = index === 1 ? ' fetchpriority="high"' : ' loading="lazy"';
		return `<img${attributes}${loading} decoding="async">`;
	});
}

// Uploads can be several megabytes: the page loads them resized. One width and no srcset, which would change the size a
// picture without a width shows at. Runs on sanitized HTML, whose attributes are all in double quotes.
function resizeImages(html) {
	return html.replace(/(<img\b[^>]*?\bsrc=")([^"]+)(")/gi, (_, before, src, after) => {
		return before + toResizedImage(decodeEntities(src), IMAGE_WIDTH).replaceAll("&", "&amp;") + after;
	});
}

// An issue's content on its archive page (lib/issue-body.js). Inline HTML becomes part of the page, so it goes through
// the sanitizer last, however it was stored, and the editor's HTML blocks through it on their own terms, with their
// inline styles. HTML issues keep their own design in a sandboxed frame, which measures its height once pictures load,
// so nothing in it loads lazily.
export function renderIssueBody(campaign) {
	const body = toIssueBody(campaign, {
		clean: (html) => sanitizeIssueHtml(prioritizeImages(html)),
		cleanBlock: sanitizeHtmlBlock,
	});
	return body.kind === "article" ? { ...body, html: resizeImages(body.html) } : body;
}
