"use client";

import { useSubscribe } from "@/components/ProviderSubscribe";
import { Button } from "@/components/ui/button";

export default function ButtonSubscribe() {
	const { open, label } = useSubscribe();

	return (
		<Button
			size="sm"
			onClick={() => open()}
			className="h-8 rounded-[6px] bg-[#111212] px-3 text-[15px] font-normal text-[#fbfcfc] hover:bg-[#2a2b2d] dark:bg-[#fbfcfc] dark:text-[#111212] dark:hover:bg-white"
		>
			{label}
		</Button>
	);
}
