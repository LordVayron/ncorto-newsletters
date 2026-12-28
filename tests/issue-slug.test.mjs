import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { canShortenSlug, getIssueSlug } from "../lib/issue-slug.js";

describe("an issue's address", () => {
	test("a short subject keeps all its words", () => {
		assert.equal(getIssueSlug("How to price a side project"), "how-to-price-a-side-project");
		assert.equal(getIssueSlug("Hello {{firstName|there}}"), "hello-there");
		assert.equal(getIssueSlug("🎉"), "issue");
		assert.equal(getIssueSlug(undefined), "issue");
	});

	test("a long one gives its first headline, without filler words", () => {
		const subjects = {
			"💍 Agentes de Acme organizaron una boda, 🧾 Globex negocia comprar Initech, 🥒 Umbrella recaudó $73 millones": "agentes-acme-organizaron-boda",
			"🎄 Hackers roban a Acme, ⛏️ Minar es más fácil, 🪦 Globex mueve 34,358 monedas": "hackers-roban-acme",
			"🇨🇴 El Senado aprueba el impuesto 🏛️ La comisión publica una guía sobre préstamos": "senado-aprueba-impuesto",
			"The three tools we use every day to run our small business: a guide": "three-tools-use-every-day-run-small-business",
		};
		for (const [subject, slug] of Object.entries(subjects)) assert.equal(getIssueSlug(subject), slug);
	});

	test("takes the next headline when the first says too little, and keeps negations", () => {
		assert.equal(getIssueSlug("Acme: the company does not plan to sell its newest factory this year"), "acme-company-does-not-plan-sell-newest-factory");
	});

	test("never passes 50 characters, nor cuts a word unless it's longer than that", () => {
		const long = getIssueSlug("Internationalization considerations regarding extraordinarily complicated infrastructure");
		assert.equal(long, "internationalization-considerations-regarding");
		assert.equal(getIssueSlug("x".repeat(90)).length, 50);
		assert.equal(getIssueSlug("the ".repeat(30)).length <= 50, true);
	});

	test("only a longer address can be shortened", () => {
		assert.equal(canShortenSlug("hackers-roban-a-acme-minar-es-mas-facil", "hackers-roban-acme"), true);
		assert.equal(canShortenSlug("hackers", "hackers-roban-acme"), false);
		assert.equal(canShortenSlug("hackers-roban-acme-2", "hackers-roban-acme"), false, "the number a taken address gets");
		assert.equal(canShortenSlug("", "hackers-roban-acme"), false);
	});
});
