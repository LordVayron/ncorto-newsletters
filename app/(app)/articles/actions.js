"use server";

import { revalidatePath } from "next/cache";
import { runDashboardAction, toFormError } from "@/lib/actions/dashboard";

export async function publishArticle(id) {
	const { output, failure } = await runDashboardAction("publish_article", { id: String(id) });
	if (failure) return toFormError(failure);
	revalidatePath("/articles");
	return { ok: true, url: output.url };
}

export async function unpublishArticle(id) {
	const { failure } = await runDashboardAction("unpublish_article", { id: String(id) });
	if (failure) return toFormError(failure);
	revalidatePath("/articles");
	return { ok: true };
}

export async function deleteArticle(id) {
	const { failure } = await runDashboardAction("delete_article", { id: String(id) });
	if (failure) return toFormError(failure);
	revalidatePath("/articles");
	return { ok: true };
}

export async function setArticleShortLink(id, code) {
	const { output, failure } = await runDashboardAction("set_article_short_link", { id: String(id), ...(code && { code: String(code) }) });
	if (failure) return toFormError(failure);
	revalidatePath("/articles");
	return { code: output.code, url: output.url };
}
