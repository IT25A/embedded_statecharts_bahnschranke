import { XMLParser } from 'fast-xml-parser';
import type { Model, Template, Location, Transition, TransitionLabel } from './types';
import trimComments from './trimComments';

const ARRAY_TAGS = new Set(['template', 'location', 'transition', 'label', 'nail']);

const parser = new XMLParser({
	ignoreAttributes: false,
	attributeNamePrefix: '@_',
	parseTagValue: false, // keep "true", "5" etc. as strings
	parseAttributeValue: false,
	ignoreDeclaration: true,
	isArray: (tagName) => ARRAY_TAGS.has(tagName)
});

// The parser returns untyped JS objects
type XmlNode = Record<string, any>;

// Text of an element. A plain string, or '#text' if it also has attributes
const text = (node: unknown): string => {
	if (node == null) return '';
	if (typeof node === 'string') return node.trim();
	return String((node as XmlNode)['#text'] ?? '').trim();
};

// Attribute value (attribute names are prefixed with '@_')
const attr = (node: XmlNode | undefined, name: string): string | undefined => node?.[`@_${name}`];

const num = (value: string | undefined): number | undefined =>
	value === undefined ? undefined : Number(value);

const mapTransition = (t: XmlNode): Transition => {
	const labels: TransitionLabel[] = (t.label ?? []).map((l: XmlNode) => ({
		text: text(l),
		kind: attr(l, 'kind') as TransitionLabel['kind'],
		posX: num(attr(l, 'x')),
		posY: num(attr(l, 'y'))
	}));

	return {
		sourceId: attr(t.source, 'ref')!,
		targetId: attr(t.target, 'ref')!,
		labels,
		nails: (t.nail ?? []).map((n: XmlNode) => ({
			x: Number(attr(n, 'x')),
			y: Number(attr(n, 'y'))
		}))
	};
};

const mapLocation = (l: XmlNode, initId: string): Location => {
	const id = attr(l, 'id')!;

	// <committed/> parses to '' (falsy), so check if the key exists
	let kind: Location['kind'] = 'normal';
	if ('committed' in l) kind = 'committed';
	else if ('urgent' in l) kind = 'urgent';
	else if (id === initId) kind = 'initial';

	return {
		id,
		kind,
		x: Number(attr(l, 'x') ?? 0),
		y: Number(attr(l, 'y') ?? 0),
		name: text(l.name) || id,
		// invariants are the only location labels we care about
		labels: (l.label ?? [])
			.filter((lab: XmlNode) => attr(lab, 'kind') === 'invariant')
			.map((lab: XmlNode) => ({
				text: text(lab),
				posX: num(attr(lab, 'x')),
				posY: num(attr(lab, 'y'))
			}))
	};
};

const mapTemplate = (t: XmlNode): Template => {
	const initId = attr(t.init, 'ref')!;
	return {
		name: text(t.name),
		declaration: text(trimComments(t.declaration)),
		locations: (t.location ?? []).map((l: XmlNode) => mapLocation(l, initId)),
		initId,
		transitions: (t.transition ?? []).map(mapTransition)
	};
};

export const parseUppaal = (xmlString: string): Model => {
	// The DOCTYPE only references an external DTD, we dont't need it
	const cleaned = xmlString.replace(/<!DOCTYPE[^>]*>/, '');

	const nta = (parser.parse(cleaned) as XmlNode).nta as XmlNode | undefined;
	if (!nta) throw new Error('Not an UPPAAL file: <nta> root element missing');

	return {
		declaration: text(trimComments(nta.declaration)),
		templates: (nta.template ?? []).map(mapTemplate),
		system: text(trimComments(nta.system))
	};
};
