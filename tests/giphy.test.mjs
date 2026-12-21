import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { fetchGiphyFile, readGiphyLink } from "../lib/giphy.js";
import { MAX_UPLOAD_BYTES } from "../lib/upload-image.js";

const ID = "26ufdipQqU2lhNA4g";
const realFetch = globalThis.fetch;
afterEach(() => {
	globalThis.fetch = realFetch;
});

test("a Giphy link gives its GIF's ID, however it was copied", () => {
	const links = [
		`https://giphy.com/gifs/happy-dance-${ID}`,
		`https://giphy.com/gifs/${ID}`,
		` https://www.giphy.com/stickers/party-${ID}?utm_source=x `,
		`https://giphy.com/embed/${ID}`,
		`https://giphy.com/gifs/happy-${ID}/html5`,
		`https://media.giphy.com/media/${ID}/giphy.gif`,
		`https://media3.giphy.com/media/v1.Y2lkPTc5MGI3NjEx_ab-c/${ID}/giphy.gif?cid=1&ct=g`,
		`https://i.giphy.com/${ID}.gif`,
		`https://i.giphy.com/media/${ID}/giphy-downsized.gif`,
	];
	for (const link of links) assert.equal(readGiphyLink(link), ID, link);
});

test("anything else stays a link", () => {
	const links = [
		"",
		null,
		"giphy",
		"https://giphy.com/",
		"https://giphy.com/search/happy",
		"https://giphy.com/gifs/../evil",
		`https://giphy.com.example.com/gifs/${ID}`,
		`https://example.com/media/${ID}/giphy.gif`,
		`https://user@giphy.com/gifs/${ID}`,
		`javascript:alert("https://giphy.com/gifs/${ID}")`,
		`Look: https://giphy.com/gifs/${ID}`,
	];
	for (const link of links) assert.equal(readGiphyLink(link), null, String(link));
});

function answerWith(sizes) {
	const asked = [];
	globalThis.fetch = async (url) => {
		const name = url.split("/").at(-1);
		asked.push(name);
		const size = sizes[name];
		return size ? new Response(new Uint8Array(size), { headers: { "content-length": String(size) } }) : new Response("GIF", { status: 404 });
	};
	return asked;
}

test("a GIF comes in its original size, or Giphy's small one when it's over the upload limit", async () => {
	answerWith({ "giphy.gif": 10, "giphy-downsized.gif": 5 });
	const file = await fetchGiphyFile(ID);
	assert.deepEqual([file.size, file.type, file.name], [10, "image/gif", `giphy-${ID}.gif`]);

	const asked = answerWith({ "giphy.gif": MAX_UPLOAD_BYTES + 1, "giphy-downsized.gif": 5 });
	assert.equal((await fetchGiphyFile(ID)).size, 5);
	assert.deepEqual(asked, ["giphy.gif", "giphy-downsized.gif"]);
});

test("a GIF that's gone is an error, not Giphy's picture saying so", async () => {
	answerWith({});
	await assert.rejects(fetchGiphyFile(ID), /Couldn't get this GIF/);
});
