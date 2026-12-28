import { splitWordmark } from "@/lib/issue-headlines";
import { getTexts, readLanguage } from "@/lib/languages";
import { VERDICT_ARROWS, VERDICT_DARK_COLORS } from "@/lib/verdict-marks";

// The cards link previews show for a newsletter's website, its articles and the page that lists them, at 1200 by 630
// (app/archive/[slug]/og/route.js). look: the colors and the heading font there. ImageResponse lays them out with
// flexbox alone.

const FILL = { position: "absolute", top: 0, left: 0, width: "100%", height: "100%" };
const LIGHT = "#ffffff";

function Frame({ look, children }) {
	return (
		<div style={{ ...FILL, display: "flex", overflow: "hidden", backgroundColor: look.background, color: look.foreground, fontFamily: "Geist" }}>
			{children}
		</div>
	);
}

function Picture({ src, width, height, style }) {
	// eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain <img>
	return <img src={src} width={width} height={height} alt="" style={{ width, height, ...style }} />;
}

// words: { before, mark, after }, whose mark takes the accent.
function Words({ look, words, size, style }) {
	return (
		<div style={{ display: "flex", ...look.heading, fontSize: size, lineHeight: 1, letterSpacing: size * -0.03, ...style }}>
			{words.before && <span>{words.before}</span>}
			{words.mark && <span style={{ color: look.accent, fontStyle: "italic" }}>{words.mark}</span>}
			{words.after && <span>{words.after}</span>}
		</div>
	);
}

// As a picture: an inline svg shrinks inside a turned box.
function getArrow(value, color) {
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2"><path d="${VERDICT_ARROWS[value]}"/></svg>`;
	return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

function Verdict({ look, verdict, language, size }) {
	const color = VERDICT_DARK_COLORS[verdict.value];
	const arrow = Math.max(size * 0.6, 26);
	return (
		<div style={{ display: "flex", alignItems: "center", ...look.heading, fontSize: size, lineHeight: 1, color }}>
			<span>{getTexts(language)[verdict.value]}</span>
			<Picture src={getArrow(verdict.value, color)} width={arrow} height={arrow} style={{ marginLeft: size * 0.25 }} />
		</div>
	);
}

// The largest size, up to max, at which text stays on one line of width.
function fitLine(look, text, { width, max }) {
	return Math.floor(Math.min(max, width / (Math.max(text.length, 1) * look.letterWidth)));
}

function getTitleSize(look, title) {
	const size = title.length <= 60 ? 98 : title.length <= 95 ? 82 : 66;
	return Math.round(size * look.scale);
}

export function ImageShareHome({ look, name, description, covers }) {
	return (
		<Frame look={look}>
			{covers && <Picture src={covers} width={1200} height={630} style={FILL} />}
			{covers && <div style={{ ...FILL, backgroundImage: `radial-gradient(ellipse 55% 60% at 50% 45%, ${look.background}cc 0%, ${look.background}00 100%)` }} />}
			<div style={{ ...FILL, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "0 80px 20px" }}>
				<Words look={look} words={splitWordmark(name)} size={fitLine(look, name, { width: 1040, max: 236 * look.scale })} />
				{description && (
					<div style={{ display: "flex", justifyContent: "center", marginTop: 44, maxWidth: 960, fontSize: 36, lineHeight: 1.35, textAlign: "center", opacity: 0.85 }}>
						{description}
					</div>
				)}
			</div>
		</Frame>
	);
}

export function ImageShareArticle({ look, name, article, picture, background, language }) {
	return (
		<Frame look={{ ...look, foreground: LIGHT }}>
			{picture ? <Picture src={picture} width={1200} height={630} style={FILL} /> : <div style={{ ...FILL, backgroundImage: background }} />}
			{picture && (
				<div
					style={{
						...FILL,
						backgroundImage:
							"linear-gradient(180deg, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.1) 30%, rgba(8,8,8,0.72) 55%, rgba(8,8,8,0.96) 84%)",
					}}
				/>
			)}
			<div style={{ ...FILL, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "46px 56px 62px" }}>
				<Words look={look} words={splitWordmark(name)} size={fitLine(look, name, { width: 1088, max: 52 * look.scale })} />
				<div style={{ display: "flex", flexDirection: "column" }}>
					{article.verdict?.value && (
						<div style={{ display: "flex", alignItems: "center", marginBottom: 18 }}>
							<Verdict look={look} verdict={article.verdict} language={language} size={50 * look.scale} />
							<div style={{ display: "block", marginLeft: 20, maxWidth: 800, fontSize: 26, lineHeight: 1.25, lineClamp: 1, color: "#dddddd" }}>
								{article.verdict.audience}
							</div>
						</div>
					)}
					<div style={{ display: "block", ...look.heading, fontSize: getTitleSize(look, article.title), lineHeight: 0.98, letterSpacing: -1, lineClamp: 3, textWrap: "balance" }}>
						{article.title}
					</div>
				</div>
			</div>
		</Frame>
	);
}

// The last one is on top.
const FAN = [
	{ left: 545, top: 150, angle: -12 },
	{ left: 655, top: 92, angle: -4 },
	{ left: 765, top: 86, angle: 5 },
	{ left: 845, top: 132, angle: 13 },
];

// Arabic letters join: one of them can't take the accent alone.
function splitTitle(title, language) {
	if (["ar", "fa"].includes(readLanguage(language))) return { before: title };
	const middle = Math.floor(title.length / 2);
	return { before: title.slice(0, middle), mark: title[middle], after: title.slice(middle + 1) };
}

// articles: the newest first, each with its picture.
export function ImageShareArticles({ look, name, description, articles, language }) {
	const title = getTexts(language).articles;
	const fan = articles.slice(0, FAN.length).reverse();
	return (
		<Frame look={look}>
			<Words look={look} words={splitWordmark(name)} size={fitLine(look, name, { width: 480, max: 48 * look.scale })} style={{ position: "absolute", left: 56, top: 46 }} />
			<div style={{ position: "absolute", left: 56, top: 226, width: 460, display: "flex", flexDirection: "column" }}>
				<Words look={look} words={splitTitle(title, language)} size={fitLine(look, title, { width: 440, max: 150 * look.scale })} />
				{description && (
					<div style={{ display: "block", marginTop: 26, width: 400, fontSize: 29, lineHeight: 1.4, lineClamp: 4, opacity: 0.82 }}>{description}</div>
				)}
			</div>
			{fan.map((article, index) => {
				const { left, top, angle } = FAN[FAN.length - fan.length + index];
				return (
					<div
						key={article.slug}
						style={{
							position: "absolute",
							left,
							top,
							width: 300,
							height: 420,
							display: "flex",
							flexDirection: "column",
							overflow: "hidden",
							borderRadius: 10,
							border: "1px solid #3a3a3a",
							backgroundColor: "#161616",
							color: LIGHT,
							transform: `rotate(${angle}deg)`,
							boxShadow: "0 24px 60px rgba(0,0,0,0.6)",
						}}
					>
						{article.picture && <Picture src={article.picture} width={304} height={205} style={{ marginLeft: -2 }} />}
						<div style={{ display: "flex", flexDirection: "column", padding: "18px 20px" }}>
							{article.verdict?.value && (
								<div style={{ display: "flex", marginBottom: 10 }}>
									<Verdict look={look} verdict={article.verdict} language={language} size={30 * look.scale} />
								</div>
							)}
							<div style={{ display: "block", ...look.heading, fontSize: 33 * look.scale, lineHeight: 1.04, lineClamp: article.picture ? 4 : 8 }}>{article.title}</div>
						</div>
					</div>
				);
			})}
		</Frame>
	);
}
