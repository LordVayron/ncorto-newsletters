import { notFound } from "next/navigation";
import FooterArchive from "@/components/FooterArchive";
import HeaderArchive from "@/components/HeaderArchive";
import ProviderSubscribe from "@/components/ProviderSubscribe";
import { LangForced } from "@/components/ProviderTheme";
import ScriptBotId from "@/components/ScriptBotId";
import ScriptWebsiteAnalytics from "@/components/ScriptWebsiteAnalytics";
import ScriptWebsiteCode from "@/components/ScriptWebsiteCode";
import StyleTheme from "@/components/StyleTheme";
import { hasArticles } from "@/lib/archive-articles";
import { countReaders, getArchiveNewsletter, toSubscribePitch } from "@/lib/archive-data";
import { getArchiveUrls } from "@/lib/archive-hosts";
import { BOTID_WEBSITE, isBotIdEnabled } from "@/lib/bot-check";
import { getAppHost, getSharedDomain } from "@/lib/config";
import { readLanguage } from "@/lib/languages";
import { getOwnDomain, getWebsiteAnalytics } from "@/lib/website-analytics";

export default async function ArchiveLayout({ children, params }) {
	const newsletter = await getArchiveNewsletter((await params).slug);
	if (!newsletter) notFound();

	const [readers, isWithArticles] = await Promise.all([countReaders(newsletter), hasArticles(newsletter)]);
	const { index, host, articles } = getArchiveUrls(newsletter);
	const domains = { sharedDomain: getSharedDomain(), appHost: getAppHost() };
	const analytics = getWebsiteAnalytics(newsletter, { host, ...domains });
	const ownDomain = getOwnDomain(newsletter, domains);
	const pitch = toSubscribePitch(newsletter);
	const language = readLanguage(newsletter.language);

	return (
		<ProviderSubscribe newsletter={pitch} readers={readers}>
			<LangForced language={language} />
			<StyleTheme theme={newsletter.theme} />
			{isBotIdEnabled() && <ScriptBotId protect={BOTID_WEBSITE} />}
			{analytics && <ScriptWebsiteAnalytics analytics={analytics} />}
			{newsletter.customCode && ownDomain && <ScriptWebsiteCode ownDomain={ownDomain} />}
			<div lang={language} className="flex min-h-dvh flex-col">
				<HeaderArchive newsletter={newsletter} indexHref={index} articlesHref={isWithArticles ? articles : null} />
				<main className="flex-1">{children}</main>
				<FooterArchive newsletter={newsletter} indexHref={index} />
			</div>
		</ProviderSubscribe>
	);
}
