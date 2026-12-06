export default function trimComments(text: string): string {
	let out = '';
	let i = 0;

	while (i < text.length) {
		const c = text[i];
		const next = text[i + 1];

		if (c === '"' || c === "'") {
			// string literal: copy through the matching closing quote
			const quote = c;
			out += c;
			i++;
			while (i < text.length && text[i] !== quote) {
				if (text[i] === '\\' && i + 1 < text.length) {
					out += text[i++]; // keep the backslash, then the escaped char below
				}
				out += text[i++];
			}
			if (i < text.length) {
				out += text[i++]; // closing quote
			}
		} else if (c === '/' && next === '/') {
			// line comment: skip up to (not including) the newline
			i += 2;
			while (i < text.length && text[i] !== '\n') i++;
		} else if (c === '/' && next === '*') {
			// block comment: skip through the closing */
			i += 2;
			while (i < text.length && !(text[i] === '*' && text[i + 1] === '/')) {
				if (text[i] === '\n') out += '\n'; // keep line structure
				i++;
			}
			i += 2;
			out += ' '; // so a/**/b doesn't become ab
		} else {
			out += c;
			i++;
		}
	}

	return out;
}
