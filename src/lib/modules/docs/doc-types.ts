export type DocPreview = {
	createdAt: string;
	updatedAt: string;
	id: string;
	title: string;
	preview: string;
	remark: string | null;
	authorId: string;
};

export type DocInput = {
	id?: string;
	key?: string;
	title: string;
	content: string;
	preview: string;
	remark?: string | undefined;
	authorId: string;
	tags?:
		| {
				id?: string | undefined;
				name: string;
				authorId: string;
		  }[]
		| undefined;
};

export type DocUpdateInput = {
	id: string;
	key: string;
	title: string;
	content: string;
	preview: string;
	remark?: string | undefined;
	authorId: string;
	tags?:
		| {
				id?: string | undefined;
				name: string;
				authorId: string;
		  }[]
		| undefined;
};

export type DocComplete = {
	createdAt: string;
	updatedAt: string;
	key:string;
	id: string;
	title: string;
	content: string;
	preview: string;
	remark: string | null;
	authorId: string;
	tags: {
		name: string;
		id: string;
		authorId: string;
	}[];
};

export type DocSnapPreview = {
	id: string;
	preview: string;
	title: string;
	remark: string | undefined | null;
	docId: string;
	authorId: string;
	createdAt: string;
};

export type DocSnap = {
	id: string;
	content: string;
	preview: string;
	title: string;
	remark: string | undefined | null;
	docId: string;
	authorId: string;
	createdAt: string;
};

export type EncDocPreview = {
	createdAt: string;
	updatedAt: string;
	id: string;
	metadata: string;
	metadata_nonce: string;
	key: string;
	authorId: string;
};

export type EncDocComplete = {
	createdAt: string;
	updatedAt: string;
	id: string;
	metadata: string;
	metadata_nonce: string;
	content: string;
	content_nonce: string;
	key: string;
	authorId: string;
	tags: {
		name: string;
		id: string;
		authorId: string;
	}[];
};

export type EncDocSnap = {
	id: string;
	metadata: string;
	metadata_nonce: string;
	content: string;
	content_nonce: string;
	key: string;
	docId: string;
	authorId: string;
	createdAt: string;
};

export type EncDocSnapPreview = {
	id: string;
	metadata: string;
	metadata_nonce: string;
	key: string;
	docId: string;
	authorId: string;
	createdAt: string;
};

export type EncDocUpdateInput = {
	tags?:
		| {
				id?: string | undefined;
				name: string;
				authorId: string;
		  }[]
		| undefined;
	id: string;
	metadata?: string | undefined;
	metadata_nonce?: string | undefined;
	content: string;
	content_nonce: string;
	key?: string | undefined;
	key_nonce?: string | undefined;
	authorId: string;
};

export type EncDocInput = {
	tags?:
		| {
				id?: string | undefined;
				name: string;
				authorId: string;
		  }[]
		| undefined;
	metadata: string;
	metadata_nonce: string;
	content: string;
	content_nonce: string;
	key: string;
	authorId: string;
};


