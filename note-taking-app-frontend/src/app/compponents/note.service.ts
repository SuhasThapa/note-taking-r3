import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { Note } from '../models/note.model';

export type SortBy = 'createdAt' | 'updatedAt' | 'title';
export type SortOrder = 'asc' | 'desc';

export interface GetNotesQuery {
  page?: number;
  limit?: number;
  category?: string;
  search?: string;
  sortBy?: SortBy;
  sortOrder?: SortOrder;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface PaginatedNotesResponse {
  notes: Note[];
  pagination: Pagination;
}

@Injectable({ providedIn: 'root' })
export class NoteService {
  private apiUrl = 'http://localhost:3000/api/notes';

  private notesSubject = new BehaviorSubject<Note[]>([]);
  private paginationSubject = new BehaviorSubject<Pagination | null>(null);

  notes$ = this.notesSubject.asObservable();
  pagination$ = this.paginationSubject.asObservable();

  constructor(private http: HttpClient) {}

  private hydrateNote(raw: any): Note {
    return {
      ...raw,
      createdAt: new Date(raw.createdAt),
      updatedAt: new Date(raw.updatedAt),
    } as Note;
  }

  private setNotesAndPagination(res: PaginatedNotesResponse) {
    const notes = Array.isArray(res?.notes)
      ? res.notes.map((n) => this.hydrateNote(n))
      : [];
    this.notesSubject.next(notes);
    if (res?.pagination) this.paginationSubject.next(res.pagination);
  }

  getNotes(query: GetNotesQuery = {}): Observable<PaginatedNotesResponse> {
    const {
      page = 1,
      limit = 12,
      category,
      search,
      sortBy = 'updatedAt',
      sortOrder = 'desc',
    } = query;

    let params = new HttpParams()
      .set('page', String(page))
      .set('limit', String(limit))
      .set('sortBy', sortBy)
      .set('sortOrder', sortOrder);

    if (category && category !== 'All') params = params.set('category', category);
    if (search) params = params.set('search', search);

    return this.http
      .get<PaginatedNotesResponse>(this.apiUrl, { params })
      .pipe(tap((res) => this.setNotesAndPagination(res)));
  }

  getNoteById(id: string): Observable<Note> {
    return this.http.get<Note>(`${this.apiUrl}/${id}`).pipe(
      tap((note) => {
        const current = [...this.notesSubject.value];
        const idx = current.findIndex((n) => n._id === note._id);
        if (idx > -1) {
          current[idx] = this.hydrateNote(note);
          this.notesSubject.next(current);
        }
      })
    );
  }

  getCategories(): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/categories/list`);
  }

  saveNote(note: Partial<Note>): Observable<Note> {
    if (note._id) return this.updateNote(note._id, note);
    const { _id, createdAt, updatedAt, ...payload } = note;
    return this.http.post<Note>(this.apiUrl, payload).pipe(
      tap((newNote) => {
        const current = [...this.notesSubject.value];
        this.notesSubject.next([this.hydrateNote(newNote), ...current]);
      })
    );
  }

  updateNote(id: string, updates: Partial<Note>): Observable<Note> {
    return this.http.put<Note>(`${this.apiUrl}/${id}`, updates).pipe(
      tap((updatedNote) => {
        const current = [...this.notesSubject.value];
        const next = current.map((n) =>
          n._id === id ? this.hydrateNote(updatedNote) : n
        );
        this.notesSubject.next(next);
      })
    );
  }

  deleteNote(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
      tap(() => {
        const filtered = this.notesSubject.value.filter((n) => n._id !== id);
        this.notesSubject.next(filtered);
      })
    );
  }

  togglePin(id: string): Observable<Note> {
    return this.http.patch<Note>(`${this.apiUrl}/${id}/pin`, {}).pipe(
      tap((updatedNote) => {
        const current = [...this.notesSubject.value];
        const next = current.map((n) =>
          n._id === id ? this.hydrateNote(updatedNote) : n
        );
        this.notesSubject.next(next);
      })
    );
  }
}
