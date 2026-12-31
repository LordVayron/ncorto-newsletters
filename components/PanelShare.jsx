"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Download, Loader2 } from "lucide-react";
import ButtonCopy from "@/components/ButtonCopy";
import ImageFavicon from "@/components/ImageFavicon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SHARE_DESIGNS, SHARE_SIZES, drawShareImage } from "@/lib/share-images";
import { FONT_SUBSETS } from "@/lib/theme-fonts";
import { toResizedImage } from "@/lib/thumbnail";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

// A download is twice the size's pixels, so it stays sharp once a network compresses it.
const DOWNLOAD_SCALE = 2;

const NETWORKS = [
	{ name: "X", domain: "x.com", href: (url, title) => `https://x.com/intent/post?url=${url}&text=${title}` },
	{ name: "LinkedIn", domain: "linkedin.com", href: (url) => `https://www.linkedin.com/sharing/share-offsite/?url=${url}` },
	{ name: "Facebook", domain: "facebook.com", href: (url) => `https://www.facebook.com/sharer/sharer.php?u=${url}` },
	{ name: "WhatsApp", domain: "whatsapp.com", href: (url, title) => `https://wa.me/?text=${title}%20${url}` },
];

// The address with the network it's shared on, so its visits count as that network's (lib/visit-sources.js).
function tagged(url, source) {
	if (!URL.canParse(url)) return url;
	const link = new URL(url);
	link.searchParams.set("utm_source", source);
	return link.href;
}

// An issue's or article's share links and images. pageUrl: its page. link: its short link, { code, url }, or null.
// saveLink: a server action taking the code asked for (without one, it makes one), null for who can't change it.
// look: { colors, heading, body }, the newsletter theme's colors and font ids.
export default function PanelShare({ title, name, imageUrl, pageUrl, link: savedLink = null, saveLink = null, look, className, style }) {
	const [link, setLink] = useState(savedLink);
	const [code, setCode] = useState(savedLink?.code ?? "");
	const [sizeId, setSizeId] = useState(SHARE_SIZES[0].id);
	const [isSaving, startSaving] = useTransition();
	const { image, fonts, isReady } = useShareAssets(imageUrl, look);
	const size = SHARE_SIZES.find(({ id }) => id === sizeId);
	const url = link?.url ?? pageUrl;
	const designs = image ? SHARE_DESIGNS : SHARE_DESIGNS.filter(({ id }) => id === "card");

	function save(next) {
		startSaving(async () => {
			const result = await saveLink(next);
			if (result?.error) return void toast.error(result.error);
			setLink(result);
			setCode(result.code);
		});
	}

	return (
		<section style={style} className={cn("flex flex-col gap-5 rounded-xl bg-card p-5 shadow-border sm:p-6", className)}>
			<h2 className="text-sm font-medium text-muted-foreground">Share</h2>

			<div className="flex flex-col gap-3">
				<div className="flex min-w-0 items-center gap-2">
					<ImageFavicon domain={URL.canParse(url) ? new URL(url).host : null} size={14} />
					<a href={url} target="_blank" rel="noreferrer" className="min-w-0 truncate text-sm font-medium">
						{url.replace(/^https?:\/\//, "")}
					</a>
					<ButtonCopy value={url} label="Copy link" />
				</div>
				{saveLink &&
					(link ? (
						<form
							onSubmit={(event) => {
								event.preventDefault();
								save(code);
							}}
							className="flex max-w-sm items-center gap-2"
						>
							<span className="text-sm text-muted-foreground">/s/</span>
							<Input value={code} onChange={(event) => setCode(event.target.value.toLowerCase())} maxLength={40} aria-label="End of the short link" />
							<Button type="submit" variant="outline" size="sm" disabled={isSaving || !code || code === link.code}>
								{isSaving ? <Loader2 className="animate-spin" /> : "Save"}
							</Button>
						</form>
					) : (
						<Button type="button" size="sm" onClick={() => save()} disabled={isSaving} className="self-start">
							{isSaving && <Loader2 data-icon="inline-start" className="animate-spin" />}
							Create short link
						</Button>
					))}
				<div className="flex flex-wrap gap-2">
					{NETWORKS.map((network) => (
						<Button key={network.name} asChild variant="outline" size="sm">
							<a href={network.href(encodeURIComponent(tagged(url, network.name.toLowerCase())), encodeURIComponent(title))} target="_blank" rel="noreferrer">
								<ImageFavicon domain={network.domain} size={14} />
								{network.name}
							</a>
						</Button>
					))}
					<ButtonCopy value={tagged(url, "instagram")} label="Copy for Instagram" hasLabel />
				</div>
			</div>

			<div className="flex flex-col gap-4 border-t border-border/60 pt-5">
				<div role="group" aria-label="Image size" className="flex flex-wrap gap-1">
					{SHARE_SIZES.map(({ id, label }) => (
						<Button key={id} type="button" size="sm" variant={id === sizeId ? "secondary" : "ghost"} aria-pressed={id === sizeId} onClick={() => setSizeId(id)}>
							{label}
						</Button>
					))}
				</div>
				{isReady ? (
					<ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
						{designs.map((design) => (
							<ItemShareImage
								key={design.id}
								design={design}
								size={size}
								options={{ image, title, name, colors: look.colors, fonts, language: look.language, host: URL.canParse(pageUrl) ? new URL(pageUrl).host.replace(/^www\./, "") : "" }}
								fileName={`${link?.code ?? "share"}-${size.id}-${design.id}.png`}
							/>
						))}
					</ul>
				) : (
					<Loader2 aria-label="Loading images" className="size-5 animate-spin text-muted-foreground" />
				)}
			</div>
		</section>
	);
}

function ItemShareImage({ design, size, options, fileName }) {
	const canvas = useRef(null);
	const { image, title, name, colors, fonts, language, host } = options;

	useEffect(() => {
		drawShareImage(canvas.current, { design: design.id, size, image, title, name, colors, fonts, language, host });
	}, [design.id, size, image, title, name, colors, fonts, language, host]);

	function download() {
		const full = document.createElement("canvas");
		drawShareImage(full, { ...options, design: design.id, size, scale: DOWNLOAD_SCALE });
		full.toBlob((blob) => {
			if (!blob) return void toast.error("This picture can't be downloaded");
			const href = URL.createObjectURL(blob);
			Object.assign(document.createElement("a"), { href, download: fileName }).click();
			setTimeout(() => URL.revokeObjectURL(href), 1000);
		}, "image/png");
	}

	return (
		<li className="flex flex-col gap-2">
			<div className="grid flex-1 place-items-center rounded-lg bg-muted p-2">
				<canvas ref={canvas} aria-label={`${design.label}, ${size.label}`} className="max-h-72 max-w-full outline -outline-offset-1 outline-foreground/10" />
			</div>
			<Button type="button" variant="outline" size="sm" onClick={download}>
				<Download data-icon="inline-start" />
				{design.label}
			</Button>
		</li>
	);
}

// The picture and the theme's fonts, ready to draw with. A picture whose host doesn't share it with scripts goes through
// the resizer when it can.
function useShareAssets(imageUrl, { heading, body }) {
	const [assets, setAssets] = useState({ image: null, fonts: null, isReady: false });

	useEffect(() => {
		let isStale = false;
		const load = async () => {
			const [image, headingFont, bodyFont] = await Promise.all([loadImage(imageUrl), loadFont(heading), loadFont(body)]);
			if (!isStale) setAssets({ image, fonts: { heading: headingFont, body: bodyFont }, isReady: true });
		};
		load();
		return () => {
			isStale = true;
		};
	}, [imageUrl, heading, body]);

	return assets;
}

function loadImage(src) {
	if (!src) return Promise.resolve(null);
	const attempt = (url) =>
		new Promise((resolve) => {
			const image = new window.Image();
			image.crossOrigin = "anonymous";
			image.onload = () => resolve(image);
			image.onerror = () => resolve(null);
			image.src = url;
		});
	return attempt(src).then((image) => image ?? (toResizedImage(src, 1920) === src ? null : attempt(toResizedImage(src, 1920))));
}

async function loadFont(id) {
	const family = `MC share ${id}`;
	try {
		const faces = Object.entries(FONT_SUBSETS).map(
			([subset, unicodeRange]) => new FontFace(family, `url(/fonts/${id}-${subset}.woff2)`, { unicodeRange })
		);
		for (const face of faces) document.fonts.add(await face.load());
	} catch {
		return "sans-serif";
	}
	// The italics, for the fonts that have them: without them the browser slants the upright.
	await Promise.all(
		Object.entries(FONT_SUBSETS).map(([subset, unicodeRange]) =>
			new FontFace(family, `url(/fonts/${id}-italic-${subset}.woff2)`, { unicodeRange, style: "italic" })
				.load()
				.then((face) => document.fonts.add(face))
				.catch(() => {})
		)
	);
	return `"${family}", sans-serif`;
}
