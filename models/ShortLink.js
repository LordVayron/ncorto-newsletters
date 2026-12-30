import mongoose from "mongoose";
import { accountScoped } from "../lib/account-scope.js";

// A short address on a newsletter's website, /s/<code>, to one of its issues or articles. One keeps every code it had,
// so links already shared still work: the one saved last is the one it shows.
const shortLinkSchema = new mongoose.Schema(
	{
		newsletterId: { type: mongoose.Schema.Types.ObjectId, ref: "Newsletter", required: true, immutable: true },
		code: { type: String, required: true, immutable: true },
		campaignId: { type: mongoose.Schema.Types.ObjectId, ref: "Campaign", immutable: true },
		articleId: { type: mongoose.Schema.Types.ObjectId, ref: "Article", immutable: true },
		savedAt: { type: Date, required: true },
	},
	{ timestamps: true }
);

shortLinkSchema.plugin(accountScoped);
shortLinkSchema.index({ newsletterId: 1, code: 1 }, { unique: true });
shortLinkSchema.index({ accountId: 1, campaignId: 1, savedAt: -1 });
shortLinkSchema.index({ accountId: 1, articleId: 1, savedAt: -1 });

export default mongoose.models.ShortLink || mongoose.model("ShortLink", shortLinkSchema);
