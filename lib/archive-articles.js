import "server-only";
import { cache } from "react";
import { readArticleToken } from "@/lib/article-preview";
import { getReadingMinutes } from "@/lib/article-rules";
import { connectDb } from "@/lib/db";
import { ARCHIVE_SLUG_PATTERN } from "@/lib/slug";
import Article from "@/models/Article";

const FIELDS = "slug title summary topic markdown imageUrl imageAlt sources verdict publishedAt editedAt updatedAt";

function published(newsletter) {
	return { accountId: newsletter.accountId, newsletterId: newsletter._id, status: "published", deletedAt: null };
}

function withMinutes(article) {
	return article && { ...article, minutes: getReadingMinutes(article.markdown) };
}

// The website links to its articles from the first one published.
export const hasArticles = cache(async (newsletter) => {
	await connectDb();
	return Boolean(await Article.exists(published(newsletter)));
});

// Newest first, without their text.
export async function listWebArticles(newsletter, { limit = 0, excludeId } = {}) {
	await connectDb();
	const articles = await Article.find({ ...published(newsletter), ...(excludeId && { _id: { $ne: excludeId } }) })
		.sort({ publishedAt: -1, _id: -1 })
		.limit(limit)
		.select(FIELDS)
		.lean();
	return articles.map((article) => {
		const { markdown, ...card } = withMinutes(article);
		return card;
	});
}

export const getWebArticle = cache(async (newsletter, slug) => {
	if (!ARCHIVE_SLUG_PATTERN.test(slug)) return null;
	await connectDb();
	return withMinutes(await Article.findOne({ ...published(newsletter), slug }).select(FIELDS).lean());
});

export const getDraftArticle = cache(async (newsletter, token) => {
	const id = readArticleToken(token);
	if (!id) return null;
	await connectDb();
	return withMinutes(await Article.findOne({ ...published(newsletter), _id: id, status: "draft" }).select(FIELDS).lean());
});
