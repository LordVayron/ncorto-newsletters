// The images of an issue or article to download and share, drawn in the browser on a canvas.
export const SHARE_SIZES = [
	{ id: "square", label: "Square", width: 1080, height: 1080 },
	{ id: "portrait", label: "Feed", width: 1080, height: 1350 },
	{ id: "story", label: "Story", width: 1080, height: 1920 },
	{ id: "wide", label: "Wide", width: 1200, height: 630 },
];
export const SHARE_DESIGNS = [
	{ id: "cover", label: "Cover" },
	{ id: "title", label: "Title" },
	{ id: "card", label: "Card" },
];
const PADDING = 72;
const LINE_HEIGHT = 1.12;

// The part of a picture that fills a box, centered: the rest is cropped.
export function getCoverCrop(image, width, height) {
	const scale = Math.max(width / image.width, height / image.height);
	const sw = width / scale;
	const sh = height / scale;
	return { sx: (image.width - sw) / 2, sy: (image.height - sh) / 2, sw, sh };
}

// Words onto lines no wider than maxWidth, by measure(text). A word wider than that keeps a line of its own.
export function wrapText(text, maxWidth, measure) {
	const lines = [];
	for (const word of text.split(/\s+/).filter(Boolean)) {
		const joined = lines.length > 0 ? `${lines.at(-1)} ${word}` : word;
		if (lines.length > 0 && measure(joined) <= maxWidth) lines[lines.length - 1] = joined;
		else lines.push(word);
	}
	return lines;
}

// The largest size, from max down, at which the text fits in the box.
function fitText(context, text, font, { width, height, max, min = 30 }) {
	for (let size = max; ; size -= 4) {
		context.font = `${size}px ${font}`;
		const lines = wrapText(text, width, (line) => context.measureText(line).width);
		const fits = lines.length * size * LINE_HEIGHT <= height && lines.every((line) => context.measureText(line).width <= width);
		if (fits || size <= min) return { size, lines: lines.slice(0, Math.max(1, Math.floor(height / (size * LINE_HEIGHT)))) };
	}
}

function drawCover(context, image, x, y, width, height) {
	const { sx, sy, sw, sh } = getCoverCrop(image, width, height);
	context.drawImage(image, sx, sy, sw, sh, x, y, width, height);
}

function drawLines(context, { size, lines }, x, y) {
	lines.forEach((line, index) => context.fillText(line, x, y + index * size * LINE_HEIGHT));
}

function createLayer(width, height) {
	const layer = document.createElement("canvas");
	layer.width = Math.max(1, Math.round(width));
	layer.height = Math.max(1, Math.round(height));
	return layer;
}

// The picture's most common color, as [r, g, b]: similar shades count together.
function getMainColor(image) {
	const layer = createLayer(48, 48);
	const inside = layer.getContext("2d");
	drawCover(inside, image, 0, 0, 48, 48);
	const { data } = inside.getImageData(0, 0, 48, 48);
	const groups = new Map();
	for (let index = 0; index < data.length; index += 4) {
		const key = ((data[index] >> 5) << 6) | ((data[index + 1] >> 5) << 3) | (data[index + 2] >> 5);
		const group = groups.get(key) ?? [0, 0, 0, 0];
		for (let channel = 0; channel < 3; channel += 1) group[channel] += data[index + channel];
		group[3] += 1;
		groups.set(key, group);
	}
	const [r, g, b, count] = [...groups.values()].reduce((best, group) => (group[3] > best[3] ? group : best));
	return [r, g, b].map((total) => Math.round(total / count));
}

// The picture, fading in from its top edge, or its left one.
function drawFaded(context, image, x, y, width, height, fromLeft) {
	const layer = createLayer(width, height);
	const inside = layer.getContext("2d");
	drawCover(inside, image, 0, 0, layer.width, layer.height);
	const fade = (fromLeft ? width : height) * 0.1;
	const mask = inside.createLinearGradient(0, 0, fromLeft ? fade : 0, fromLeft ? 0 : fade);
	mask.addColorStop(0, "rgba(0,0,0,0)");
	mask.addColorStop(1, "#000");
	inside.globalCompositeOperation = "destination-in";
	inside.fillStyle = mask;
	inside.fillRect(0, 0, layer.width, layer.height);
	context.drawImage(layer, x, y);
}

// colors: { background, text, accent }, fonts: { heading, body }, each a CSS font family list. image: null without one.
export function drawShareImage(canvas, { design, size, image, title, name, colors, fonts }) {
	const { width, height } = size;
	canvas.width = width;
	canvas.height = height;
	const context = canvas.getContext("2d");
	context.textBaseline = "top";
	context.direction = "ltr";
	context.fillStyle = colors.background;
	context.fillRect(0, 0, width, height);
	const isWide = width > height;
	const inner = width - PADDING * 2;
	// Windows draws flags as two letters.
	title = title.replace(/\p{Regional_Indicator}/gu, "");

	if (design === "cover" && image) return drawCover(context, image, 0, 0, width, height);

	if (design === "title" && image) {
		drawCover(context, image, 0, 0, width, height);
		const shade = context.createLinearGradient(0, height * 0.2, 0, height);
		shade.addColorStop(0, "rgba(0,0,0,0)");
		shade.addColorStop(1, "rgba(0,0,0,0.88)");
		context.fillStyle = shade;
		context.fillRect(0, 0, width, height);
		const text = fitText(context, title, fonts.heading, { width: inner, height: height * 0.45, max: isWide ? 76 : 92 });
		const block = text.lines.length * text.size * LINE_HEIGHT;
		const top = height - PADDING - 66 - block;
		context.fillStyle = "#ffffff";
		drawLines(context, text, PADDING, top);
		context.font = `40px ${fonts.body}`;
		context.fillText(name, PADDING, height - PADDING - 40);
		return;
	}

	// The card: the title on the picture's main color. The picture fades into it,
	// beside the title or under it. Without a picture, on the theme's colors.
	const pictureWidth = image ? (isWide ? Math.round(width * 0.46) : width) : 0;
	const pictureHeight = image ? (isWide ? height : Math.min(Math.round((width * image.height) / image.width), Math.round(height * 0.5))) : 0;
	let ink = null;
	if (image) {
		const [r, g, b] = getMainColor(image);
		ink = r * 0.299 + g * 0.587 + b * 0.114 > 150 ? "#111111" : "#ffffff";
		context.fillStyle = `rgb(${r},${g},${b})`;
		context.fillRect(0, 0, width, height);
		drawFaded(context, image, width - pictureWidth, height - pictureHeight, pictureWidth, pictureHeight, isWide);
	}
	const textWidth = isWide ? width - pictureWidth - PADDING * 2 : inner;
	// A cover carries its newsletter's logo: without one, the name goes over the title.
	const heading = image ? 0 : 104;
	const room = height - (isWide ? 0 : pictureHeight) - PADDING * 2 - heading;
	const text = fitText(context, title, fonts.heading, { width: textWidth, height: room, max: isWide ? 72 : 96 });
	// On the tall sizes, in the middle of the room over the picture.
	const top = PADDING + (height > width ? Math.max(0, (room - text.lines.length * text.size * LINE_HEIGHT) / 2) : 0);
	if (!image) {
		context.fillStyle = colors.accent;
		context.fillRect(PADDING, top, 64, 8);
		context.font = `40px ${fonts.body}`;
		context.fillText(name, PADDING, top + 30);
	}
	context.fillStyle = ink ?? colors.text;
	context.font = `${text.size}px ${fonts.heading}`;
	drawLines(context, text, PADDING, top + heading);
}
