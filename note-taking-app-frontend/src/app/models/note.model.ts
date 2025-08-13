export interface Note {
  _id: string
  title: string
  content: string
  category: string
  createdAt: Date
  updatedAt: Date
  isPinned: boolean
  tags: string[]
}

export interface PagedNotesResponse {
  notes: Note[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}