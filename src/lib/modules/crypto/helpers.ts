import sodium from 'libsodium-wrappers-sumo';
await sodium.ready;

export function from_base64(base64: string) {
	return sodium.from_base64(base64, sodium.base64_variants.ORIGINAL);
}

export function to_base64(data: Uint8Array | ArrayBuffer): string {
	const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
	return sodium.to_base64(bytes, sodium.base64_variants.ORIGINAL);
}

export const asBS = (u: Uint8Array) => u as Uint8Array<ArrayBuffer>;
