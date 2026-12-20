// Both newsletters' wordmarks set the n before "Corto" apart, as their logos do.
export function splitWordmark(name = "") {
	const match = /^(.+?)(n)(Corto)$/.exec(name);
	return match ? { before: match[1], mark: match[2], after: match[3] } : { before: name, mark: "", after: "" };
}
