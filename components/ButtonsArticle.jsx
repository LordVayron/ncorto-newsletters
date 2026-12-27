"use client";

import { useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { deleteArticle, publishArticle, unpublishArticle } from "@/app/(app)/articles/actions";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "@/lib/toast";

// What an article's row on the dashboard does with it. missing: what a draft still needs before it can be published.
export default function ButtonsArticle({ id, title, isPublished, missing }) {
	return (
		<>
			{isPublished ? (
				<DialogConfirm
					trigger={<Button variant="outline" size="sm">Unpublish</Button>}
					title="Take it off the website?"
					description={`“${title}” becomes a draft again. Links to it lead to your other articles.`}
					label="Unpublish"
					run={() => unpublishArticle(id)}
					done="Off the website"
				/>
			) : (
				<DialogConfirm
					trigger={<Button size="sm" disabled={missing.length > 0}>Publish</Button>}
					title="Publish this article?"
					description={`“${title}” goes on your website now. Nobody gets an email.`}
					label="Publish"
					run={() => publishArticle(id)}
					done="Published"
				/>
			)}
			<DialogConfirm
				trigger={
					<Button variant="ghost" size="icon-sm" aria-label={`Delete ${title}`} className="text-muted-foreground hover:text-foreground">
						<Trash2 />
					</Button>
				}
				title="Delete this article?"
				description={`“${title}” can't be brought back.`}
				label="Delete"
				variant="destructive"
				run={() => deleteArticle(id)}
				done="Article deleted"
			/>
		</>
	);
}

function DialogConfirm({ trigger, title, description, label, variant, run, done }) {
	const [isOpen, setIsOpen] = useState(false);
	const [isRunning, start] = useTransition();

	function confirm() {
		start(async () => {
			const result = await run();
			if (result?.error) return void toast.error(result.error);
			setIsOpen(false);
			toast.success(done);
		});
	}

	return (
		<Dialog open={isOpen} onOpenChange={setIsOpen}>
			<DialogTrigger asChild>{trigger}</DialogTrigger>
			<DialogContent className="sm:max-w-sm">
				<DialogHeader>
					<DialogTitle>{title}</DialogTitle>
					<DialogDescription>{description}</DialogDescription>
				</DialogHeader>
				<DialogFooter>
					<DialogClose asChild>
						<Button variant="outline">Cancel</Button>
					</DialogClose>
					<Button variant={variant} onClick={confirm} disabled={isRunning} className="min-w-20">
						{isRunning ? <Loader2 className="animate-spin" /> : label}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
