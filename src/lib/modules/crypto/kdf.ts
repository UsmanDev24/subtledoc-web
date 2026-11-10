type AuthOnly = { authKey: string };
type AuthAndKek = { authKey: string; dataKek: Uint8Array };

export function deriveClientKeys(
	email: string,
	password: string,
	action: 'authkey'
): Promise<AuthOnly>;
export function deriveClientKeys(
	email: string,
	password: string,
	action: 'both'
): Promise<AuthAndKek>;
export function deriveClientKeys(
	email: string,
	password: string,
	action: 'authkey' | 'both'
): Promise<AuthOnly | AuthAndKek> {
	return new Promise((resolve, reject) => {
		const worker = new Worker(new URL('./kdf.worker.ts', import.meta.url), { type: 'module' });

		worker.onmessage = (e: MessageEvent<{ ok: boolean } & Partial<AuthAndKek>>) => {
			worker.terminate();
			if (!e.data.ok) return reject(new Error('derivation failed'));
			const { authKey, dataKek } = e.data;
			resolve(action === 'both' ? { authKey: authKey!, dataKek: dataKek! } : { authKey: authKey! });
		};
		worker.onerror = (err) => {
			worker.terminate();
			reject(err);
		};

		worker.postMessage({ email, password, action });
	});
}
