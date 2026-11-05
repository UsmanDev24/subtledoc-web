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
	remark: string | undefined | null;
	docId: string;
	authorId: string;
	createdAt: string;
};

export type DocSnap = {
	id: string;
	content: string;
	preview: string;
	remark: string | undefined | null;
	docId: string;
	authorId: string;
	createdAt: string;
};
