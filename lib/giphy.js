import { MAX_UPLOAD_BYTES } from "./upload-image.js";

const PAGE_HOSTS = new Set(["giphy.com", "www.giphy.com"]);
const MEDIA_HOST = /^(?:i|media\d*)\.giphy\.com$/;
const PAGE_PATH = /^\/(?:gifs|stickers|embed)\/(?:[^/]*-)?([A-Za-z0-9]+)(?:\/[^/]*)?\/?$/;
// i.giphy.com/<id>.gif, or /media/<id>/giphy.gif, with a tracking segment before the ID in what Giphy's Copy link gives.
const MEDIA_PATH = /^\/(?:media\/(?:v1\.[^/]+\/)?([A-Za-z0-9]+)\/[^/]+|([A-Za-z0-9]+)\.(?:gif|webp|mp4))$/;
const GIF_ID = /^[A-Za-z0-9]{8,40}$/;

// The ID of the GIF a Giphy link opens, from the address bar, Copy link or the picture's own address; null for anything else.
export function readGiphyLink(link) {
	let url;
	try {
		url = new URL(String(link ?? "").trim());
	} catch {
		return null;
	}
	if (!["https:", "http:"].includes(url.protocol) || url.username || url.password || url.port) return null;
	const match = PAGE_HOSTS.has(url.hostname) ? PAGE_PATH.exec(url.pathname) : MEDIA_HOST.test(url.hostname) ? MEDIA_PATH.exec(url.pathname) : null;
	const id = match?.[1] ?? match?.[2];
	return GIF_ID.test(id ?? "") ? id : null;
}

// Giphy's version under 2 MB.
export function getGiphySmallUrl(id) {
	return `https://media.giphy.com/media/${id}/giphy-downsized.gif`;
}

// The GIF as a file to upload, so the issue doesn't depend on Giphy: the original, or the small one when it's too big.
export async function fetchGiphyFile(id) {
	for (const url of [`https://media.giphy.com/media/${id}/giphy.gif`, getGiphySmallUrl(id)]) {
		const response = await fetch(url, { credentials: "omit", referrerPolicy: "no-referrer" });
		// Giphy answers 404 with a GIF that says it isn't available.
		if (!response.ok) break;
		if (Number(response.headers.get("content-length")) > MAX_UPLOAD_BYTES) {
			await response.body?.cancel();
			continue;
		}
		const blob = await response.blob();
		if (blob.size <= MAX_UPLOAD_BYTES) return new File([blob], `giphy-${id}.gif`, { type: "image/gif" });
	}
	throw new Error("Couldn't get this GIF from Giphy");
}
