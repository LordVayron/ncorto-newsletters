import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import ImageShareCard from "@/components/ImageShareCard";
import { ImageShareArticle, ImageShareArticles, ImageShareHome } from "@/components/ImageShareWebsite";
import { getWebArticle, listWebArticles } from "@/lib/archive-articles";
import { getArchiveIssue, getArchiveNewsletter, listArchiveIssues } from "@/lib/archive-data";
import { getArchiveUrls } from "@/lib/archive-hosts";
import { getIssueDate } from "@/lib/archive-issues";
import { SHARE_IMAGE_SIZE } from "@/lib/archive-seo";
import { mixColors } from "@/lib/colors";
import { formatDate } from "@/lib/format";
import { readLogo } from "@/lib/og-image";
import { getIssueBackground, getShareCardColors } from "@/lib/share-card";
import { loadShareCovers, loadSharePicture } from "@/lib/share-pictures";
import { THEME_MODES, getPreset, getPresetMode, resolveTheme } from "@/lib/themes";

const [geistRegular, geistSemiBold, serifRegular, serifItalic] = await Promise.all([
	readFile(join(process.cwd(), "assets/fonts/Geist-Regular.ttf")),
	readFile(join(process.cwd(), "assets/fonts/Geist-SemiBold.ttf")),
	readFile(join(process.cwd(), "assets/fonts/InstrumentSerif-Regular.ttf")),
	readFile(join(process.cwd(), "assets/fonts/InstrumentSerif-Italic.ttf")),
]);
const FONTS = [
	{ name: "Geist", data: geistRegular, weight: 400, style: "normal" },
	{ name: "Geist", data: geistSemiBold, weight: 600, style: "normal" },
	{ name: "Instrument Serif", data: serifRegular, weight: 400, style: "normal" },
	{ name: "Instrument Serif", data: serifItalic, weight: 400, style: "italic" },
];
const COVERS_SHOWN = 12;
const FAN_ARTICLES = 4;
const FAN_PICTURE = { width: 600, height: 410 };

// Titles are in Instrument Serif when it's the theme's heading font, else in Geist: the card renderer reads neither the
// website's web fonts nor variable ones. letterWidth: a letter's, on average, to its size. scale: Geist runs wider.
const SERIF = { heading: { fontFamily: "Instrument Serif", fontWeight: 400 }, letterWidth: 0.4, scale: 1 };
const SANS = { heading: { fontFamily: "Geist", fontWeight: 600 }, letterWidth: 0.56, scale: 0.76 };

function getLook(theme, mode) {
	const { background, foreground } = getShareCardColors(theme, mode);
	const link = theme.isAdaptive ? foreground : theme.modes[mode].palette.link;
	return {
		...(theme.fonts.heading.id === "instrument-serif" ? SERIF : SANS),
		background,
		foreground,
		accent: mode === "dark" ? mixColors(link, "#ffffff", 0.28) : link,
	};
}

// WhatsApp shows no picture over 600 KB, which a PNG with a photo is.
async function draw(card) {
	const png = await new ImageResponse(card, { ...SHARE_IMAGE_SIZE, fonts: FONTS }).arrayBuffer();
	const jpeg = await sharp(Buffer.from(png)).jpeg({ quality: 86, chromaSubsampling: "4:4:4" }).toBuffer();
	return new Response(jpeg, {
		headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" },
	});
}

// Share cards: the website's own; ?a= an article's; ?l=articles the page of articles'; ?p= an issue's that has no
// thumbnail of its own, in the mode the preset is made for or ?m= another of its modes, which the website shows its
// readers in that mode, or everyone when the appearance gives them all that one (lib/archive-seo.js).
export async function GET(request, { params }) {
	const { slug } = await params;
	const newsletter = await getArchiveNewsletter(slug);
	if (!newsletter) return new Response("Not found", { status: 404 });

	const { searchParams } = new URL(request.url);
	const theme = resolveTheme(newsletter.theme);
	const askedMode = THEME_MODES.includes(searchParams.get("m")) ? searchParams.get("m") : null;
	if (searchParams.has("p")) return drawIssue(newsletter, searchParams.get("p"), theme, askedMode ?? getPresetMode(getPreset(theme.id)));
	if (searchParams.has("a")) return drawArticle(newsletter, searchParams.get("a"), theme);
	// The website's home page is dark until its owner picks an appearance (app/archive/[slug]/page.js).
	const look = getLook(theme, askedMode ?? (theme.appearance === "auto" ? "dark" : theme.mode));
	return searchParams.get("l") === "articles" ? drawArticles(newsletter, look) : drawHome(newsletter, look);
}

async function drawHome(newsletter, look) {
	const issues = await listArchiveIssues(newsletter);
	const ordered = [...issues.filter((issue) => issue.archivePinned), ...issues.filter((issue) => !issue.archivePinned)];
	const covers = await loadShareCovers(
		ordered.slice(0, COVERS_SHOWN).map((issue) => issue.thumbnailUrl),
		{ ...SHARE_IMAGE_SIZE, background: look.background }
	);
	return draw(<ImageShareHome look={look} name={newsletter.name} description={newsletter.description} covers={covers} />);
}

// White over the article's own picture, whatever the mode.
async function drawArticle(newsletter, articleSlug, theme) {
	const article = await getWebArticle(newsletter, articleSlug);
	if (!article) return new Response("Not found", { status: 404 });
	return draw(
		<ImageShareArticle
			look={getLook(theme, "dark")}
			name={newsletter.name}
			article={article}
			picture={await loadSharePicture(article.imageUrl, SHARE_IMAGE_SIZE)}
			background={getIssueBackground(article.slug, theme, "dark")}
			language={newsletter.language}
		/>
	);
}

async function drawArticles(newsletter, look) {
	const articles = await listWebArticles(newsletter, { limit: FAN_ARTICLES });
	if (articles.length === 0) return new Response("Not found", { status: 404 });
	const pictured = await Promise.all(
		articles.map(async (article) => ({ ...article, picture: await loadSharePicture(article.imageUrl, FAN_PICTURE) }))
	);
	return draw(
		<ImageShareArticles look={look} name={newsletter.name} description={newsletter.description} articles={pictured} language={newsletter.language} />
	);
}

async function drawIssue(newsletter, issueSlug, theme, mode) {
	const issue = issueSlug ? await getArchiveIssue(newsletter, issueSlug) : null;
	if (!issue) return new Response("Not found", { status: 404 });
	return draw(
		<ImageShareCard
			title={issue.subject}
			description={issue.previewText}
			name={newsletter.name}
			logo={await readLogo(newsletter.imageUrl)}
			footer={formatDate(getIssueDate(issue))}
			domain={new URL(getArchiveUrls(newsletter).siteIndex).host}
			colors={getShareCardColors(theme, mode)}
			background={getIssueBackground(issue.archiveSlug, theme, mode)}
			isIssue
			fontFamily="Geist"
		/>
	);
}
