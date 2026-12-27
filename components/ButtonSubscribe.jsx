"use client";

import { useSubscribe } from "@/components/ProviderSubscribe";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function ButtonSubscribe({ className }) {
	const { open, label } = useSubscribe();

	return (
		<Button
			size="sm"
			onClick={() => open()}
			className={cn(
				"h-8 rounded-[6px] bg-[#111212] px-3 text-[15px] font-normal text-[#fbfcfc] hover:bg-[#2a2b2d] dark:bg-[#fbfcfc] dark:text-[#111212] dark:hover:bg-white",
				className
			)}
		>
			{label}
		</Button>
	);
}
