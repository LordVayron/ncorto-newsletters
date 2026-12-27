import mongoose from "mongoose";
import { accountScoped } from "../lib/account-scope.js";
import { VERDICTS } from "../lib/article-rules.js";

// An article on a newsletter's website, apart from its issues: it's never emailed. slug: its address, which stays once
// it has been published, since emails link to it. verdict: what the news means and for whom, in its editors' opinion.
// publishedAt: the first time it went on the website. editedAt: its last change after that. A deleted article is kept
// with deletedAt, like every customer document, without its slug.
const articleSchema = new mongoose.Schema(
	{
		newsletterId: { type: mongoose.Schema.Types.ObjectId, ref: "Newsletter", required: true, immutable: true },
		status: { type: String, enum: ["draft", "published"], default: "draft", required: true },
		slug: { type: String },
		title: { type: String, required: true, trim: true },
		summary: { type: String, trim: true, default: "" },
		topic: { type: String, trim: true, default: "" },
		markdown: { type: String, default: "" },
		imageUrl: { type: String, trim: true },
		imageAlt: { type: String, trim: true },
		sources: [{ _id: false, name: { type: String, trim: true }, url: { type: String, trim: true } }],
		verdict: {
			type: new mongoose.Schema(
				{
					value: { type: String, enum: VERDICTS, required: true },
					audience: { type: String, trim: true, required: true },
					reason: { type: String, trim: true, required: true },
				},
				{ _id: false }
			),
		},
		publishedAt: { type: Date },
		editedAt: { type: Date },
		deletedAt: { type: Date },
	},
	{ timestamps: true }
);

articleSchema.plugin(accountScoped);
articleSchema.index({ accountId: 1, newsletterId: 1, status: 1, publishedAt: -1 });
articleSchema.index({ accountId: 1, newsletterId: 1, createdAt: -1 });
articleSchema.index({ newsletterId: 1, slug: 1 }, { unique: true, partialFilterExpression: { slug: { $type: "string" } } });

export default mongoose.models.Article || mongoose.model("Article", articleSchema);
