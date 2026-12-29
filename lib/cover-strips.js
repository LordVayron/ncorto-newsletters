// The geometry and timing of the strips behind the website's masthead (components/CanvasCoverStrips.jsx).

const STRIP_WIDTH = 33;
export const STRIP_GAP = 6;
// From this width up, two covers share the page, one on each side of the name.
const WIDE_FROM = 768;
// A cover is drawn taller than the page's top, which hides its first part: where covers usually carry a logo or a title.
const COVER_HEIGHT = 1.32;
const COVER_TOP = 0.18;

const ENTER_SECONDS = 1.7;
const ENTER_SPREAD = 0.55;
const ENTER_TRAVEL = 620;
export const HOLD_SECONDS = 11;
const SWAP_SECONDS = 1.15;
// How long a change takes to go from the first strip to the last.
const SWAP_SPREAD = 1.5;

const clamp = (value) => Math.min(1, Math.max(0, value));
const easeOut = (value) => 1 - (1 - value) ** 4;
const easeInOut = (value) => (value < 0.5 ? 8 * value ** 4 : 1 - (2 - 2 * value) ** 4 / 2);

// Which covers each side goes through, by their place in the list. One cover or a narrow page has a single side.
export function getSides(count, width) {
	const all = Array.from({ length: count }, (_, index) => index);
	if (width < WIDE_FROM || count < 2) return [all];
	return [all.filter((index) => index % 2 === 0), all.filter((index) => index % 2 === 1)];
}

export function getStrips(width, sides) {
	const perSide = Math.max(4, Math.round(width / STRIP_WIDTH / sides));
	const count = perSide * sides;
	const isWide = width >= WIDE_FROM;
	return Array.from({ length: count }, (_, index) => {
		const edge = Math.abs((index + 0.5) / count - 0.5) * 2;
		return {
			index,
			side: Math.floor(index / perSide),
			left: (index * width) / count,
			width: width / count - STRIP_GAP,
			place: index / count,
			edge,
			direction: index % 2 ? 1 : -1,
			// Dim behind the name and the form. A phone's text takes the whole width.
			opacity: isWide ? 0.03 + 0.85 * edge ** 1.5 : 0.14 + 0.34 * edge ** 1.5,
		};
	});
}

// Where a cover goes to fill a side: centered, its top part above the frame.
export function fitCover(image, frame) {
	const scale = Math.max((frame.height * COVER_HEIGHT) / image.height, frame.width / image.width);
	const width = image.width * scale;
	const height = image.height * scale;
	return { left: (frame.width - width) / 2, top: -frame.height * COVER_HEIGHT * COVER_TOP, width, height };
}

// A strip at a time in seconds since the covers were ready: how far in it is, how far its cover drifted, and the covers
// it shows, counted from the first. seconds null: at rest, for readers who asked for less motion.
export function getStripState(strip, seconds) {
	const { edge, direction, index, place } = strip;
	const shift = direction * (14 + 30 * edge);
	if (seconds === null) return { opacity: strip.opacity, enter: 0, drift: shift, step: 0, swap: 0 };

	const entered = easeOut(clamp((seconds - (1 - edge) * ENTER_SPREAD) / ENTER_SECONDS));
	const turn = seconds - place * SWAP_SPREAD;
	const step = Math.max(0, Math.floor(turn / HOLD_SECONDS));
	const sinceStep = turn - step * HOLD_SECONDS;
	return {
		opacity: strip.opacity * clamp(entered * 1.3),
		enter: (1 - entered) * ENTER_TRAVEL * direction,
		drift: shift + Math.sin(seconds * 0.55 + index * 0.5) * 9 * (0.4 + edge),
		step,
		swap: easeInOut(clamp((sinceStep - HOLD_SECONDS + SWAP_SECONDS) / SWAP_SECONDS)),
	};
}

// Whether every strip only drifts, which needs fewer frames than an entrance or a change of covers.
export function isAtRest(seconds) {
	if (seconds < ENTER_SECONDS + ENTER_SPREAD) return false;
	const phase = seconds % HOLD_SECONDS;
	return phase > SWAP_SPREAD && phase < HOLD_SECONDS - SWAP_SECONDS;
}
