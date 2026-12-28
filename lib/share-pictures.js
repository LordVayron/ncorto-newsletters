import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { fetchRemoteImage } from "@/lib/remote-image";

// The pictures of the website's share cards (app/archive/[slug]/og/route.js), cut to size as JPEG: the card renderer
// can't decode WebP, nor fade or tilt a wall of covers cheaply.

const MAX_PICTURE_BYTES = 8 * 1024 * 1024;
const MAX_PIXELS = 50_000_000;
// Anyone can ask for a card: a server that drew it recently doesn't download its pictures again.
const MAX_CACHED = 30;
const cached = new Map();

const TILE = { width: 252, height: 315, gap: 14 };
const COLUMNS = 7;
const ROWS = 5;
const COVERS_ANGLE = -40;

function remember(key, make) {
	const known = cached.get(key);
	if (known) return known;
	const made = make()
		.catch(() => null)
		.then((picture) => {
			if (!picture) cached.delete(key);
			return picture;
		});
	cached.set(key, made);
	if (cached.size > MAX_CACHED) cached.delete(cached.keys().next().value);
	return made;
}

// Links come from the account: they're downloaded through the same guard as uploads (lib/remote-image.js).
async function readPicture(url) {
	if (url.startsWith("/")) {
		if (url.includes("..") || url.startsWith("//")) return null;
		return readFile(join(process.cwd(), "public", url));
	}
	return fetchRemoteImage(url, { maxBytes: MAX_PICTURE_BYTES });
}

function open(input) {
	return sharp(input, { limitInputPixels: MAX_PIXELS });
}

function toDataUrl(buffer) {
	return `data:image/jpeg;base64,${buffer.toString("base64")}`;
}

// Fills width by height, and keeps the top of a tall picture over its bottom, like the articles' pages do.
export async function loadSharePicture(url, { width, height }) {
	if (!url) return null;
	return remember(`${width}x${height} ${url}`, async () => {
		const input = await readPicture(url);
		if (!input) return null;
		const { data, info } = await open(input)
			.rotate()
			.resize({ width, height, fit: "outside" })
			.flatten({ background: "#ffffff" })
			.toBuffer({ resolveWithObject: true });
		const picture = await open(data)
			.extract({
				left: Math.floor((info.width - width) / 2),
				top: Math.floor((info.height - height) * 0.25),
				width,
				height,
			})
			.jpeg({ quality: 82 })
			.toBuffer();
		return toDataUrl(picture);
	});
}

// The newsletter's covers behind its name, as on its website's home page (components/BackgroundCovers.jsx): tilted, in
// gray and a print dot screen, faded into the background.
export async function loadShareCovers(urls, { width, height, background }) {
	const sources = urls.filter(Boolean);
	if (sources.length === 0) return null;
	return remember(`covers ${background} ${sources.join(" ")}`, async () => {
		const tiles = (await Promise.all(sources.map((url) => drawTile(url).catch(() => null)))).filter(Boolean);
		if (tiles.length === 0) return null;

		const wall = { width: COLUMNS * (TILE.width + TILE.gap), height: ROWS * (TILE.height + TILE.gap) };
		const grid = await sharp({ create: { ...wall, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
			.composite(
				Array.from({ length: COLUMNS * ROWS }, (_, index) => ({
					input: tiles[index % tiles.length],
					left: (index % COLUMNS) * (TILE.width + TILE.gap),
					top: Math.floor(index / COLUMNS) * (TILE.height + TILE.gap),
				}))
			)
			.png()
			.toBuffer();
		const { data, info } = await open(grid)
			.rotate(COVERS_ANGLE, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
			.png()
			.toBuffer({ resolveWithObject: true });
		const tilted = await open(data)
			.extract({ left: Math.floor((info.width - width) / 2), top: Math.floor((info.height - height) / 2), width, height })
			.png()
			.toBuffer();
		const picture = await sharp({ create: { width, height, channels: 3, background } })
			.composite([{ input: tilted }])
			.jpeg({ quality: 82 })
			.toBuffer();
		return toDataUrl(picture);
	});
}

const COVER_OPACITY = 0.2;
const DOTS = Buffer.from(
	`<svg xmlns="http://www.w3.org/2000/svg" width="${TILE.width}" height="${TILE.height}"><pattern id="d" width="3" height="3" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r="1.1" fill="#000" fill-opacity=".45"/></pattern><rect width="100%" height="100%" fill="url(#d)"/></svg>`
);

async function drawTile(url) {
	const input = await readPicture(url);
	if (!input) return null;
	const { width, height } = TILE;
	const dotted = await open(input)
		.rotate()
		.resize({ width, height, fit: "cover" })
		.flatten({ background: "#ffffff" })
		.grayscale()
		.linear(1.25, -32)
		.toColourspace("srgb")
		.composite([{ input: DOTS }])
		.png()
		.toBuffer();
	return open(dotted).removeAlpha().ensureAlpha(COVER_OPACITY).png().toBuffer();
}
