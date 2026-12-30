"use client";

import { Share2 } from "lucide-react";
import { setArticleShortLink } from "@/app/(app)/articles/actions";
import PanelShare from "@/components/PanelShare";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export default function ButtonShareArticle({ id, share, canLink }) {
	return (
		<Dialog>
			<DialogTrigger asChild>
				<Button variant="outline" size="sm">
					<Share2 data-icon="inline-start" />
					Share
				</Button>
			</DialogTrigger>
			<DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
				<DialogHeader>
					<DialogTitle className="pr-8">{share.title}</DialogTitle>
				</DialogHeader>
				<PanelShare {...share} saveLink={canLink ? setArticleShortLink.bind(null, id) : null} />
			</DialogContent>
		</Dialog>
	);
}
