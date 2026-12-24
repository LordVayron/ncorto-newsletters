"use client";

import { useEffect } from "react";
import { readSessionValue, readStoredNumber, storeSessionValue, storeValue } from "@/lib/storage";
import { getVisitSource } from "@/lib/visit-sources";

const VIEW_WINDOW_MS = 24 * 60 * 60 * 1000;
const SOURCE_KEY = "mailcheap:visit-source";

// The source of the visit this page is part of, which its first page finds and the next ones keep.
function readSource() {
	const found = getVisitSource({ referrer: document.referrer, search: location.search, host: location.hostname });
	if (!found) return readSessionValue(SOURCE_KEY);
	storeSessionValue(SOURCE_KEY, found);
	return found;
}

// One view per page, browser and day; a refresh or a second visit the same day doesn't count again. The page is an
// issue's, or the home page of newsletterId's website.
export default function TrackView({ issueId, newsletterId }) {
	const pageId = issueId ?? newsletterId;
	const isHome = !issueId;

	useEffect(() => {
		const source = readSource();
		const key = `mailcheap:viewed:${pageId}`;
		if (Date.now() - readStoredNumber(key) < VIEW_WINDOW_MS) return;
		storeValue(key, Date.now());

		const body = JSON.stringify({ ...(isHome ? { home: pageId } : { id: pageId }), source });
		const isQueued = navigator.sendBeacon?.("/api/views", new Blob([body], { type: "application/json" }));
		if (!isQueued) {
			fetch("/api/views", {
				method: "POST",
				body,
				keepalive: true,
				headers: { "Content-Type": "application/json" },
			}).catch(() => {});
		}
	}, [pageId, isHome]);

	return null;
}
