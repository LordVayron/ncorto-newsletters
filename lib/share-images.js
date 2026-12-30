// The images of an issue or article to download and share, drawn in the browser on a canvas.
export const SHARE_SIZES = [
	{ id: "square", label: "Square", width: 1080, height: 1080 },
	{ id: "portrait", label: "Feed", width: 1080, height: 1350 },
	{ id: "story", label: "Story", width: 1080, height: 1920 },
	{ id: "wide", label: "Wide", width: 1200, height: 630 },
];
export const SHARE_DESIGNS = [
	{ id: "cover", label: "Cover" },
	{ id: "gallery", label: "Gallery" },
	{ id: "headline", label: "Headline" },
	{ id: "subscribe", label: "Subscribe" },
	{ id: "light", label: "Light" },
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

// The stories a title lists, one per emoji, without the emojis or the commas between them.
export function getStories(title) {
	const stories = title
		.split(/(?=\p{Extended_Pictographic}|\p{Regional_Indicator}{2})/u)
		.map((part) =>
			part
				.replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}\u200d\ufe0f]/gu, "")
				.replace(/[\s,;]+$/, "")
				.trim()
		)
		.filter(Boolean);
	return stories.length > 0 ? stories : [title.trim()];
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
	const { a: scale } = context.getTransform();
	const layer = createLayer(width * scale, height * scale);
	const inside = layer.getContext("2d");
	inside.imageSmoothingQuality = "high";
	drawCover(inside, image, 0, 0, layer.width, layer.height);
	const fade = (fromLeft ? width : height) * 0.1;
	const mask = inside.createLinearGradient(0, 0, fromLeft ? fade : 0, fromLeft ? 0 : fade);
	mask.addColorStop(0, "rgba(0,0,0,0)");
	mask.addColorStop(1, "#000");
	inside.globalCompositeOperation = "destination-in";
	inside.fillStyle = mask;
	inside.fillRect(0, 0, layer.width, layer.height);
	context.drawImage(layer, x, y, width, height);
}

// What the designs after the newsletter's website are drawn on, whatever its theme.
const DARK = { background: "#0e0e0e", text: "#ffffff", muted: "#a1a1a1", line: "#3a3a3a" };
const LIGHT = { background: "#ffffff", text: "#0e0e0e", muted: "#666666", line: "#0e0e0e" };
const WORDS = {
	es: { subscribe: "Suscr\u00edbete", also: "y adem\u00e1s", more: (count) => (count === 1 ? "y 1 noticia m\u00e1s" : `y ${count} noticias m\u00e1s`) },
	en: { subscribe: "Subscribe", also: "and also", more: (count) => (count === 1 ? "and 1 more story" : `and ${count} more stories`) },
};

// The name, with the "n" of names like IAnCorto in italics and the accent color.
function getMark(context, { name, size, ink, accent, font }) {
	const match = name.match(/^(.+)n(Corto.*)$/);
	const parts = match ? [[match[1], "", ink], ["n", "italic ", accent], [match[2], "", ink]] : [[name, "", ink]];
	const measured = parts.map(([text, style, color]) => {
		context.font = `${style}${size}px ${font}`;
		return { text, style, color, width: context.measureText(text).width };
	});
	return { measured, width: measured.reduce((total, part) => total + part.width, 0) };
}

// Blocks of a column, each { height, gap, draw(top) }, drawn one under the other.
const getStackHeight = (blocks) => blocks.reduce((total, block, index) => total + block.height + (index > 0 ? block.gap : 0), 0);

function drawStack(blocks, top) {
	blocks.forEach((block, index) => {
		if (index > 0) top += block.gap;
		block.draw(top);
		top += block.height;
	});
}

function getBlocks(context, { center, width, unit, fonts, theme, accent }) {
	const write = (text, y) => context.fillText(text, center - context.measureText(text).width / 2, y);
	return {
		mark(name, size) {
			let mark = getMark(context, { name, size, ink: theme.text, accent, font: fonts.heading });
			const fitted = mark.width > width ? (size * width) / mark.width : size;
			if (fitted !== size) mark = getMark(context, { name, size: fitted, ink: theme.text, accent, font: fonts.heading });
			return {
				height: fitted,
				gap: 40 * unit,
				draw(top) {
					let x = center - mark.width / 2;
					for (const part of mark.measured) {
						context.font = `${part.style}${fitted}px ${fonts.heading}`;
						context.fillStyle = part.color;
						context.fillText(part.text, x, top);
						x += part.width;
					}
				},
			};
		},
		text(value, { max, height, font = fonts.heading, color = theme.text, gap = 32 * unit, leading = LINE_HEIGHT }) {
			const fitted = fitText(context, value, font, { width, height, max: Math.round(max), min: Math.round(24 * unit) });
			return {
				height: fitted.lines.length * fitted.size * leading,
				gap,
				draw(top) {
					context.font = `${fitted.size}px ${font}`;
					context.fillStyle = color;
					fitted.lines.forEach((line, index) => write(line, top + index * fitted.size * leading));
				},
			};
		},
		rule() {
			return {
				height: 2,
				gap: 36 * unit,
				draw(top) {
					context.fillStyle = theme.line;
					context.fillRect(center - width / 2, top, width, 2);
				},
			};
		},
		button(label) {
			context.font = `${38 * unit}px ${fonts.body}`;
			const wide = context.measureText(label).width + 120 * unit;
			return {
				height: 92 * unit,
				gap: 40 * unit,
				draw(top) {
					context.fillStyle = theme.text;
					context.beginPath();
					context.roundRect(center - wide / 2, top, wide, 92 * unit, 12 * unit);
					context.fill();
					context.fillStyle = theme.background;
					context.font = `${38 * unit}px ${fonts.body}`;
					write(label, top + 27 * unit);
				},
			};
		},
	};
}

// A picture in its box, without the newsletter's logo at its top: these designs write their own.
function drawArt(context, image, x, y, width, height, radius = 0) {
	if (!image || width <= 0 || height <= 0) return;
	const cut = image.height * 0.2;
	const art = { width: image.width, height: image.height - cut };
	const { sx, sy, sw, sh } = getCoverCrop(art, width, height);
	context.save();
	context.beginPath();
	context.roundRect(x, y, width, height, radius);
	context.clip();
	context.drawImage(image, sx, cut + sy, sw, sh, x, y, width, height);
	context.restore();
}

function fade(context, x, y, width, height, from, to) {
	const shade = context.createLinearGradient(0, y, 0, y + height);
	shade.addColorStop(0, from);
	shade.addColorStop(1, to);
	context.fillStyle = shade;
	context.fillRect(x, y, width, height);
}

function drawBranded(context, { design, width, height, image, title, name, colors, fonts, host, language }) {
	const words = language.startsWith("es") ? WORDS.es : WORDS.en;
	const stories = getStories(title);
	const theme = design === "light" ? LIGHT : DARK;
	const isWide = width > height;
	const unit = Math.min(width, height) / 1080;
	const pad = PADDING * unit;
	context.fillStyle = theme.background;
	context.fillRect(0, 0, width, height);

	if (design === "headline") {
		const blocks = getBlocks(context, { center: width / 2, width: width - pad * 2, unit, fonts, theme, accent: colors.accent });
		const stack = [blocks.text(stories[0], { max: 92 * unit, height: height * 0.28 })];
		if (stories.length > 1) stack.push(blocks.text(words.more(stories.length - 1), { max: 34 * unit, height: 90 * unit, font: fonts.body, color: theme.muted }));
		const top = height - pad - getStackHeight(stack);
		if (image) {
			drawCover(context, image, 0, 0, width, height);
			fade(context, 0, top - 260 * unit, width, 300 * unit, "rgba(14,14,14,0)", "rgba(14,14,14,0.94)");
			fade(context, 0, top + 40 * unit, width, height - top - 40 * unit, "rgba(14,14,14,0.94)", theme.background);
		} else stack.unshift(blocks.mark(name, 130 * unit));
		drawStack(stack, height - pad - getStackHeight(stack));
		return;
	}

	// The others: a column of words, and the picture over or under it, or beside it on the wide size.
	const columnWidth = isWide ? width / 2 : width;
	const blocks = getBlocks(context, { center: columnWidth / 2, width: columnWidth - pad * 2, unit, fonts, theme, accent: colors.accent });
	const headline = (max) => blocks.text(stories[0], { max: max * unit, height: height * (isWide ? 0.4 : 0.2) });
	let above = [];
	let below = [];
	if (design === "gallery") {
		above = [blocks.mark(name, 130 * unit)];
		below = [blocks.text(title.replace(/\p{Regional_Indicator}/gu, ""), { max: 46 * unit, height: height * (isWide ? 0.5 : 0.2), font: fonts.body, leading: 1.35 })];
	} else if (design === "light") {
		above = [blocks.mark(name, 120 * unit), blocks.rule(), headline(92)];
		if (stories.length > 1) above.push(blocks.text(`${words.also}: ${stories[1]}`, { max: 34 * unit, height: 90 * unit, font: fonts.body, color: theme.muted }));
	} else {
		below = [blocks.mark(name, 100 * unit), headline(62), blocks.button(words.subscribe)];
		if (host) below.push(blocks.text(host, { max: 32 * unit, height: 60 * unit, font: fonts.body, color: theme.muted }));
	}

	if (isWide) {
		const column = [...above, ...below];
		drawStack(column, (height - getStackHeight(column)) / 2);
		const inset = design === "subscribe" ? 0 : pad / 2;
		drawArt(context, image, columnWidth + inset, inset, width - columnWidth - inset * 2, height - inset * 2, inset ? 12 : 0);
		return;
	}
	const space = 48 * unit;
	const aboveHeight = above.length > 0 ? getStackHeight(above) + pad + space : 0;
	const belowHeight = below.length > 0 ? getStackHeight(below) + pad + (design === "subscribe" ? 0 : space) : 0;
	const rest = height - aboveHeight - belowHeight - (above.length === 0 || below.length === 0 ? pad : 0);
	if (design === "subscribe") {
		const artHeight = height - belowHeight;
		drawArt(context, image, 0, 0, width, artHeight);
		if (image) fade(context, 0, artHeight - 180 * unit, width, 180 * unit + 1, "rgba(14,14,14,0)", theme.background);
	} else if (design === "gallery") {
		const artWidth = Math.min(width - pad * 2, rest * 0.9);
		drawArt(context, image, (width - artWidth) / 2, aboveHeight, artWidth, rest, 12);
	} else drawArt(context, image, pad, aboveHeight, width - pad * 2, rest, 12);
	drawStack(above, pad);
	if (below.length > 0) drawStack(below, height - pad - getStackHeight(below));
}

// colors: { background, text, accent }, fonts: { heading, body }, each a CSS font family list. image: null without one.
// scale: how many pixels each of the size's takes.
export function drawShareImage(canvas, { design, size, image, title, name, colors, fonts, host = "", language = "en", scale = 1 }) {
	const { width, height } = size;
	canvas.width = width * scale;
	canvas.height = height * scale;
	const context = canvas.getContext("2d");
	context.scale(scale, scale);
	context.imageSmoothingQuality = "high";
	context.textBaseline = "top";
	context.direction = "ltr";
	context.fillStyle = colors.background;
	context.fillRect(0, 0, width, height);
	const isWide = width > height;
	const inner = width - PADDING * 2;

	if (design === "cover" && image) return drawCover(context, image, 0, 0, width, height);

	if (design !== "card") return drawBranded(context, { design, width, height, image, title, name, colors, fonts, host, language });

	// Windows draws flags as two letters.
	title = title.replace(/\p{Regional_Indicator}/gu, "");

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
