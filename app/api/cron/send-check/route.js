import { withCronSecret } from "@/lib/cron";
import { runSendCheck } from "@/lib/send-check";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// The day before each send, on the days vercel.json says: whether a newsletter could go out (lib/send-check.js).
export const GET = withCronSecret(async () => {
	const result = await runSendCheck();
	console.info(`[send-check] ${JSON.stringify(result)}`);
	return result;
});
