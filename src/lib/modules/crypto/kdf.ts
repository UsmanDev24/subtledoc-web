type AuthOnly = { authKey: string };
type AuthAndKek = { authKey: string; dataKekObj: CryptoKey };

type WorkerRes = { ok: boolean; authKey?: unknown; dataKekObj?: unknown };

function runKdfWorker(
	email: string,
	password: string,
	action: 'authkey' | 'both'
): Promise<{ authKey: string; dataKekObj?: CryptoKey }> {
	return new Promise((resolve, reject) => {
		const worker = new Worker(new URL('./kdf.worker.ts', import.meta.url), { type: 'module' });
		const fail = () => {
			worker.terminate();
			reject(new Error('derivation failed')); // generic on purpose
		};

		worker.onmessage = (e: MessageEvent<WorkerRes>) => {
			worker.terminate();
			const { ok, authKey, dataKekObj } = e.data ?? {};
			if (!ok || typeof authKey !== 'string') return reject(new Error('derivation failed'));
			if (action === 'both') {
				if (!(dataKekObj instanceof CryptoKey)) return reject(new Error('derivation failed'));
				return resolve({ authKey, dataKekObj });
			}
			resolve({ authKey });
		};
		worker.onerror = (ev) => {
			ev.preventDefault();
			fail();
		};
		worker.onmessageerror = fail;

		worker.postMessage({ email, password, action });
	});
}

/** Sign-up/sign-in step that only needs the server-facing key. */
export async function deriveAuthKey(email: string, password: string): Promise<AuthOnly> {
	const { authKey } = await runKdfWorker(email, password, 'authkey');
	return { authKey };
}

/** Login/unlock/password-change step that also needs the data KEK. */
export async function deriveAuthAndKek(email: string, password: string): Promise<AuthAndKek> {
	const { authKey, dataKekObj } = await runKdfWorker(email, password, 'both');
	return { authKey, dataKekObj: dataKekObj! };
}
