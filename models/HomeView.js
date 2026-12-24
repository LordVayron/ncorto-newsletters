import mongoose from "mongoose";
import { accountScoped } from "../lib/account-scope.js";

// The views a newsletter's website home page got in one hour, counted like an issue's (models/PageView.js). hour: when
// it started, in UTC.
const homeViewSchema = new mongoose.Schema({
	newsletterId: { type: mongoose.Schema.Types.ObjectId, ref: "Newsletter", required: true },
	hour: { type: Date, required: true },
	views: { type: Number, default: 0 },
	// How many of them came from each source, { google: 3 } (lib/visit-sources.js). Views from before have none.
	sources: { type: Map, of: Number },
});

homeViewSchema.plugin(accountScoped);
// A view upserts its hour by these, and the overview reads a newsletter's hours over a period.
homeViewSchema.index({ accountId: 1, newsletterId: 1, hour: 1 }, { unique: true });

export default mongoose.models.HomeView || mongoose.model("HomeView", homeViewSchema);
