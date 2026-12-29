"use client";

import { useEffect, useRef } from "react";
import { fitCover, getSides, getStrips, getStripState, isAtRest } from "@/lib/cover-strips";

const MAX_PIXEL_RATIO = 1.5;
const REST_FRAME_MS = 1000 / 30;

// The covers cut into upright strips, which slide into place, drift, and change to the next covers one after the
// other. Drawn once, still, for readers who asked for less motion.
export default function CanvasCoverStrips({ covers }) {
	const rootRef = useRef(null);
	const canvasRef = useRef(null);

	useEffect(() => {
		const canvas = canvasRef.current;
		const context = canvas.getContext("2d");
		const images = [...rootRef.current.querySelectorAll("img")];
		const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
		let ready = [];
		let layout = null;
		let frame = 0;
		let isVisible = true;
		let isStopped = false;
		let elapsed = 0;
		let lastTick = null;
		let lastDraw = 0;

		// Covers toned for a dark page, at the size a side shows them. Blend modes, since Safari's canvas has no filters.
		function toTile(image) {
			const { tiles, side, ratio } = layout;
			if (tiles.has(image)) return tiles.get(image);
			const size = fitCover({ width: image.naturalWidth, height: image.naturalHeight }, side);
			const canvas = document.createElement("canvas");
			canvas.width = Math.ceil(side.width * ratio);
			canvas.height = Math.ceil(size.height * ratio);
			const tile = canvas.getContext("2d");
			tile.scale(ratio, ratio);
			tile.drawImage(image, size.left, 0, size.width, size.height);
			tile.globalCompositeOperation = "saturation";
			tile.fillStyle = "rgb(128 128 128 / 0.55)";
			tile.fillRect(0, 0, side.width, size.height);
			tile.globalCompositeOperation = "multiply";
			tile.fillStyle = "rgb(184 184 184)";
			tile.fillRect(0, 0, side.width, size.height);
			const result = { canvas, top: size.top };
			tiles.set(image, result);
			return result;
		}

		function measure() {
			const { width, height } = canvas.getBoundingClientRect();
			if (!width || !height || ready.length === 0) {
				layout = null;
				return;
			}
			const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
			canvas.width = Math.round(width * ratio);
			canvas.height = Math.round(height * ratio);
			const sides = getSides(ready.length, width);
			layout = { width, height, ratio, sides, side: { width: width / sides.length, height }, strips: getStrips(width, sides.length), tiles: new Map() };
		}

		function draw(seconds) {
			if (!layout) return;
			const { width, height, ratio, sides, side, strips } = layout;
			context.setTransform(ratio, 0, 0, ratio, 0, 0);
			context.clearRect(0, 0, width, height);
			for (const strip of strips) {
				const state = getStripState(strip, seconds);
				const order = sides[strip.side];
				context.save();
				context.beginPath();
				context.rect(strip.left, state.enter, strip.width, height);
				context.clip();
				context.globalAlpha = state.opacity;
				const isChanging = state.swap > 0 && order.length > 1;
				const parts = [[state.step, isChanging ? -strip.direction * height * state.swap : 0]];
				if (isChanging) parts.push([state.step + 1, strip.direction * height * (1 - state.swap)]);
				for (const [step, slide] of parts) {
					const tile = toTile(ready[order[step % order.length]]);
					const x = strip.left - strip.side * side.width;
					// Each cover stays in its own frame as it slides, or the overflow of one would show under the other.
					const top = slide + state.enter;
					const from = Math.max(0, -tile.top - state.drift);
					const visible = Math.min(height, tile.canvas.height / ratio - from);
					context.drawImage(tile.canvas, x * ratio, from * ratio, strip.width * ratio, visible * ratio, strip.left, top, strip.width, visible);
				}
				context.restore();
			}
		}

		function tick(now) {
			frame = requestAnimationFrame(tick);
			if (lastTick !== null) elapsed += Math.min(now - lastTick, 100) / 1000;
			lastTick = now;
			if (isAtRest(elapsed) && now - lastDraw < REST_FRAME_MS) return;
			lastDraw = now;
			draw(elapsed);
		}

		function update() {
			cancelAnimationFrame(frame);
			lastTick = null;
			if (isStopped || !layout) return;
			if (motion.matches) draw(null);
			else if (isVisible) frame = requestAnimationFrame(tick);
		}

		const resizes = new ResizeObserver(() => {
			measure();
			if (!motion.matches && elapsed > 0) draw(elapsed);
			update();
		});
		const views = new IntersectionObserver(([entry]) => {
			isVisible = entry.isIntersecting;
			update();
		});
		motion.addEventListener("change", update);

		// A cover that doesn't load is left out.
		Promise.allSettled(images.map((image) => image.decode())).then((results) => {
			if (isStopped) return;
			ready = images.filter((image, index) => results[index].status === "fulfilled" && image.naturalWidth > 0);
			resizes.observe(canvas);
			views.observe(canvas);
		});

		return () => {
			isStopped = true;
			cancelAnimationFrame(frame);
			resizes.disconnect();
			views.disconnect();
			motion.removeEventListener("change", update);
		};
	}, [covers]);

	return (
		<div ref={rootRef} className="absolute inset-0">
			{covers.map(({ src, srcSet }) => (
				// eslint-disable-next-line @next/next/no-img-element -- only read by the canvas, already resized
				<img key={src} src={src} srcSet={srcSet} sizes="(max-width: 767px) 280px, 1200px" alt="" fetchPriority="low" decoding="async" className="hidden grayscale" />
			))}
			<canvas ref={canvasRef} className="size-full opacity-25 dark:opacity-100" />
		</div>
	);
}
