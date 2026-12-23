import { TriangleAlert } from "lucide-react";

// Across the top of every dashboard page, for the server's admins, while the keys sends go through are missing
// (getMissingQueueKeys, lib/config.js), instead of the account's own banners: they'd find out as they press Send.
export default function BannerSendingDown({ missing }) {
	const what = missing.length === 1 ? `${missing[0]} is missing` : `${missing.length} QStash keys are missing`;
	return (
		<div
			data-plan-bar
			role="status"
			className="sticky top-0 z-40 flex h-(--plan-bar-height) items-center justify-center gap-3 bg-red-600 px-3 text-white sm:gap-4 sm:px-4 dark:bg-red-700"
		>
			<TriangleAlert aria-hidden className="size-4 shrink-0" />
			<p className="line-clamp-2 min-w-0 text-[13px] leading-snug font-medium text-pretty md:truncate md:text-sm" title={missing.join(", ")}>
				Nothing can be sent: {what}
			</p>
		</div>
	);
}
