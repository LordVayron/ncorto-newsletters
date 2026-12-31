import mongoose from "mongoose";
import { accountScoped } from "../lib/account-scope.js";

// The views an article's page on its newsletter's website got in one hour, counted like an issue's (models/PageView.js).
// hour: when it started, in UTC.
const articleViewSchema = new mongoose.Schema({
	newsletterId: { type: mongoose.Schema.Types.ObjectId, ref: "Newsletter", required: true },
	articleId: { type: mongoose.Schema.Types.ObjectId, ref: "Article", required: true },
	hour: { type: Date, required: true },
	views: { type: Number, default: 0 },
	sources: { type: Map, of: Number },
});

articleViewSchema.plugin(accountScoped);
// A view upserts its hour by these, and the Articles page reads its articles' by the first three.
articleViewSchema.index({ accountId: 1, newsletterId: 1, articleId: 1, hour: 1 }, { unique: true });

export default mongoose.models.ArticleView || mongoose.model("ArticleView", articleViewSchema);
