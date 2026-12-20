"use client";

import { useSubscribe } from "@/components/ProviderSubscribe";
import { Button } from "@/components/ui/button";

export default function ButtonSubscribe() {
	const { open, label } = useSubscribe();

	return (
		<Button
			size="sm"
			onClick={() => open()}
			className="h-8 rounded-[6px] bg-[#fbfcfc] px-3 text-[15px] font-normal text-[#111212] hover:bg-white"
		>
			{label}
		</Button>
	);
}
