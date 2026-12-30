export type FileCreateInput = {
	encryptedBlob: Blob;
	metadata: string;
	metadata_nonce: string;
	object_nonce: string;
	key: string;
};

export type EncFile = {
	id: string;
	size: number;
	metadata: string;
	metadata_nonce: string;
	object_nonce: string;
	objectId: string;
	key: string;
	ownerId: string;
	createdAt: string;
};

export type EncFileURL = {
	id: string;
	size: number;
	metadata: string;
	metadata_nonce: string;
	object_nonce: string;
	objectId: string;
	key: string;
	ownerId: string;
	createdAt: string;
	objectURL: string;
};

export type DecryptedFile = {
	blob: Blob;
	name: string;
	type: string;
	lastModified: number;
};
export type LinkDoc = {
	createdAt: string;
	docId: string;
	fileId: string;
};
export type FileWithDocs = {
	objectId: string;
	createdAt: string;
	docs: {
		id: string;
	}[];
	id: string;
	key: string;
	metadata: string;
	metadata_nonce: string;
	object_nonce: string;
	ownerId: string;
	size: number;
};
