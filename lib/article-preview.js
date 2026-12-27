import crypto from "node:crypto";
import { getAppSecret } from "./config.js";

// A draft's link, for whoever its author shares it with: the article's ID and an HMAC of it, so no other draft can be
// guessed from one. It stops working once the article is published or deleted.
const TOKEN_PATTERN = /^([a-f0-9]{24})\.([A-Za-z0-9_-]{43})$/;

function sign(id) {
	const key = Buffer.from(crypto.hkdfSync("sha256", getAppSecret(), "", "mailcheap-article-preview-v1", 32));
	return crypto.createHmac("sha256", key).update(id).digest("base64url");
}

export function createArticleToken(articleId) {
	const id = String(articleId).toLowerCase();
	return `${id}.${sign(id)}`;
}

// The article's ID, or null.
export function readArticleToken(token) {
	const [, id, signature] = TOKEN_PATTERN.exec(String(token ?? "")) ?? [];
	if (!id) return null;
	return crypto.timingSafeEqual(Buffer.from(sign(id)), Buffer.from(signature)) ? id : null;
}
