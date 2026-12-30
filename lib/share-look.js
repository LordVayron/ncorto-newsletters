import { resolveTheme } from "./themes.js";

// What a newsletter's share images are drawn with (components/PanelShare.jsx).
export function getShareLook(newsletter) {
	const { colors, fonts } = resolveTheme(newsletter.theme);
	return { colors, heading: fonts.heading.id, body: fonts.body.id, language: newsletter.language ?? "en" };
}
