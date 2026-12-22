"use client";

import { useEffect } from "react";
import { readStoredNumber, storeValue } from "@/lib/storage";

const VIEW_WINDOW_MS = 24 * 60 * 60 * 1000;

// One view per page, browser and day; a refresh or a second visit the same day doesn't count again. The page is an
// issue's, or the home page of newsletterId's website.
export default function TrackView({ issueId, newsletterId }) {
	const pageId = issueId ?? newsletterId;
	const isHome = !issueId;

	useEffect(() => {
		const key = `mailcheap:viewed:${pageId}`;
		if (Date.now() - readStoredNumber(key) < VIEW_WINDOW_MS) return;
		storeValue(key, Date.now());

		const body = JSON.stringify(isHome ? { home: pageId } : { id: pageId });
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
