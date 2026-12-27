import FormSubscribe from "@/components/FormSubscribe";

// The signup form that ends the articles' pages. newsletter: from toSubscribePitch (lib/archive-data.js).
export default function SectionSubscribe({ newsletter }) {
	return (
		<section id="subscribe" className="mt-18 scroll-mt-24 border-t border-border px-[18px] py-14 text-center">
			<h2 className="font-theme-heading text-[40px] leading-[1.08]">{newsletter.name}</h2>
			{newsletter.description && <p className="mt-2.5 text-muted-foreground text-balance">{newsletter.description}</p>}
			<div className="mx-auto mt-6 max-w-[390px]">
				<FormSubscribe newsletter={newsletter} isSplit />
			</div>
		</section>
	);
}
