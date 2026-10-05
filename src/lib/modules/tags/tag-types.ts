export type Tag = {
    createdAt: string;
    updatedAt: string;
    id: string;
    name: string;
    authorId: string;
}

export type TagWithDocsIds = {
  createdAt: string;
  updatedAt: string;
  id: string;
  name: string;
  authorId: string;
  docIds: string[];
};