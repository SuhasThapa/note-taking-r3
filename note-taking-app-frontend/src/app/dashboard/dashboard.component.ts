import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';

import { NoteCardComponent } from '../compponents/note-card/note-card.component';
import { NoteModalComponent } from '../compponents/note-modal/note-modal.component';

import { Note } from '../models/note.model';
import { User } from '../models/user.model';
import { AuthenticationService } from '../authentication/authentication.service';
import { NoteService, GetNotesQuery } from '../compponents/note.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, NoteCardComponent, NoteModalComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {
  // Auth / data
  currentUser: User | null = null;

  // Current page of notes from the server
  notes: Note[] = [];
  paginatedNotes: Note[] = []; // what the template iterates over (current page)
  filteredNotes: Note[] = [];  // keep for template compatibility (we set it to current page)

  // Server pagination snapshot
  totalPages = 1;
  totalResults = 0;

  // Search & filters (category/sort sent to server; date/status filtered client-side)
  searchTerm = '';
  selectedCategory = '';
  selectedDateRange = '';
  selectedStatus = '';
  categories: string[] = [];
  showFiltersPanel = false;

  // Pagination controls (sent to server)
  currentPage = 1;
  itemsPerPage = 12;

  // Sorting
  selectedSort = 'updated-desc' as
    | 'updated-desc' | 'updated-asc'
    | 'created-desc' | 'created-asc'
    | 'title-asc' | 'title-desc'
    | 'category-asc';

  // View
  currentViewMode: 'grid' | 'list' = 'grid';
  viewModes: any[] = [
    { value: 'grid', label: 'Grid', icon: '⊞' },
    { value: 'list', label: 'List', icon: '☰' }
  ];

  // Selection
  selectedNotes: Note[] = [];

  // Modal
  showModal = false;
  selectedNote: Note | null = null;

  // Sorting options (for select)
  sortOptions: any[] = [
    { value: 'updated-desc', label: 'Recently Updated' },
    { value: 'updated-asc',  label: 'Oldest Updated' },
    { value: 'created-desc', label: 'Recently Created' },
    { value: 'created-asc',  label: 'Oldest Created' },
    { value: 'title-asc',    label: 'Title A-Z' },
    { value: 'title-desc',   label: 'Title Z-A' },
    { value: 'category-asc', label: 'Category A-Z' },
  ];

  Math = Math;

  constructor(
    private authService: AuthenticationService,
    private notesService: NoteService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    this.loadNotes();

    // Load categories from backend (falls back to page-derived if needed)
    this.notesService.getCategories().subscribe({
      next: (cats) => (this.categories = cats ?? []),
      error: () => this.updateCategoriesFromPage(),
    });
  }

  /** Maps UI sort to API sortBy/sortOrder */
  private mapSort(): { sortBy: 'createdAt'|'updatedAt'|'title'; sortOrder: 'asc'|'desc' } {
    switch (this.selectedSort) {
      case 'updated-desc': return { sortBy: 'updatedAt', sortOrder: 'desc' };
      case 'updated-asc':  return { sortBy: 'updatedAt', sortOrder: 'asc'  };
      case 'created-desc': return { sortBy: 'createdAt', sortOrder: 'desc' };
      case 'created-asc':  return { sortBy: 'createdAt', sortOrder: 'asc'  };
      case 'title-asc':    return { sortBy: 'title',     sortOrder: 'asc'  };
      case 'title-desc':   return { sortBy: 'title',     sortOrder: 'desc' };
      case 'category-asc': return { sortBy: 'title',     sortOrder: 'asc'  }; // keeping it simple; adjust in case if backend supports category sort
      default:             return { sortBy: 'updatedAt', sortOrder: 'desc' };
    }
  }

  /** Builds the query object for the server */
  private buildQuery(): GetNotesQuery {
    const { sortBy, sortOrder } = this.mapSort();
    const q: GetNotesQuery = {
      page: this.currentPage,
      limit: this.itemsPerPage,
      sortBy,
      sortOrder,
    };

    if (this.selectedCategory) q.category = this.selectedCategory;
    if (this.searchTerm.trim()) q.search = this.searchTerm.trim();

    return q;
  }

  /** Central data loader (server pagination) */
  loadNotes(): void {
    const query = this.buildQuery();
    this.notesService.getNotes(query).subscribe({
      next: (res) => {
        // current page notes
        this.notes = Array.isArray(res?.notes) ? res.notes : [];
        this.paginatedNotes = this.notes;

        // let filteredNotes remain the "current page" for template compatibility
        this.filteredNotes = this.notes;

        // pagination snapshot
        this.totalResults = res?.pagination?.total ?? this.filteredNotes.length;
        this.totalPages   = res?.pagination?.pages ?? 1;

        // client-side, page-local filters (date range & pinned status)
        this.applyClientFiltersOnPage();

        // if backend categories endpoint failed, derive from page
        if (!this.categories?.length) this.updateCategoriesFromPage();
      },
      error: (err) => {
        console.error('Failed to load notes:', err);
        this.notes = [];
        this.paginatedNotes = [];
        this.filteredNotes = [];
        this.totalResults = 0;
        this.totalPages = 1;
      },
    });
  }

  /** Applies date range + status to the current page only */
  private applyClientFiltersOnPage(): void {
    const afterDateStatus = this.paginatedNotes.filter((note) => {
      const matchesStatus = this.matchesStatus(note);
      const matchesDate   = this.matchesDateRange(note);
      const matchesSearch = this.matchesSearchTerm(note); // keep search client-side too for instant feel
      const matchesCat    = this.matchesCategory(note);   // and category for instant UI response
      return matchesStatus && matchesDate && matchesSearch && matchesCat;
    });

    this.filteredNotes = afterDateStatus;
    this.paginatedNotes = afterDateStatus; // template renders this
  }

  /** Categories (page-derived fallback) */
  private updateCategoriesFromPage(): void {
    const set = new Set(this.notes.map(n => n.category).filter(Boolean));
    this.categories = Array.from(set).sort();
  }

  /** Total across the whole dataset (from server) */
  get totalNotes(): number {
    return this.totalResults || this.notes.length;
  }

  /** === UI actions that now reload from server === */

  // Search typing -> reload page 1
  filterNotes(): void {
    this.currentPage = 1;
    this.loadNotes();
  }

  toggleFiltersPanel(): void {
    this.showFiltersPanel = !this.showFiltersPanel;
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.selectedCategory = '';
    this.selectedDateRange = '';
    this.selectedStatus = '';
    this.showFiltersPanel = false;
    this.currentPage = 1;
    this.loadNotes();
  }

  sortNotes(): void {
    this.currentPage = 1;
    this.loadNotes();
  }

  changeItemsPerPage(): void {
    this.currentPage = 1;
    this.loadNotes();
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadNotes();
    }
  }

  /** === Client-side helpers (status/date/search/category for the *current page*) === */

  private matchesSearchTerm(note: Note): boolean {
    if (!this.searchTerm) return true;
    const s = this.searchTerm.toLowerCase();
    return (
      note.title?.toLowerCase().includes(s) ||
      note.content?.toLowerCase().includes(s) ||
      (note.tags || []).some((t) => t.toLowerCase().includes(s))
    );
  }

  private matchesCategory(note: Note): boolean {
    return !this.selectedCategory || note.category === this.selectedCategory;
  }

  private matchesDateRange(note: Note): boolean {
    if (!this.selectedDateRange) return true;

    const noteDate = new Date(note.updatedAt);
    const now = new Date();

    switch (this.selectedDateRange) {
      case 'today':
        return noteDate.toDateString() === now.toDateString();
      case 'week': {
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        return noteDate >= weekAgo;
      }
      case 'month': {
        const monthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
        return noteDate >= monthAgo;
      }
      case 'year': {
        const yearAgo = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
        return noteDate >= yearAgo;
      }
      default:
        return true;
    }
  }

  private matchesStatus(note: Note): boolean {
    if (!this.selectedStatus) return true;
    return this.selectedStatus === 'pinned' ? note.isPinned : !note.isPinned;
  }

  /** === Misc UI helpers === */

  setViewMode(mode: 'grid' | 'list'): void {
    this.currentViewMode = mode;
  }

  hasActiveFilters(): boolean {
    return !!(this.searchTerm || this.selectedCategory || this.selectedDateRange || this.selectedStatus);
  }

  formatDate(dateInput: any): string {
    const date = new Date(dateInput);
    const now = new Date();
    const diff = Math.abs(now.getTime() - date.getTime());
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days <= 7) return `${days} days ago`;
    return date.toLocaleDateString();
  }

  /** === Selection === */

  toggleNoteSelection(note: Note): void {
    const idx = this.selectedNotes.findIndex(n => n._id === note._id);
    if (idx > -1) this.selectedNotes.splice(idx, 1);
    else this.selectedNotes.push(note);
  }

  isNoteSelected(note: Note): boolean {
    return this.selectedNotes.some(n => n._id === note._id);
  }

  toggleSelectAll(): void {
    if (this.isAllSelected()) this.selectedNotes = [];
    else this.selectedNotes = [...this.paginatedNotes];
  }

  isAllSelected(): boolean {
    return this.paginatedNotes.length > 0 && this.selectedNotes.length === this.paginatedNotes.length;
  }

  isSomeSelected(): boolean {
    return this.selectedNotes.length > 0 && this.selectedNotes.length < this.paginatedNotes.length;
  }

  /** === Bulk operations (now actually subscribed) === */

  bulkDelete(): void {
    if (!this.selectedNotes.length) return;
    if (confirm(`Are you sure you want to delete ${this.selectedNotes.length} notes?`)) {
      const calls = this.selectedNotes.map(n => this.notesService.deleteNote(n._id));
      forkJoin(calls).subscribe({
        next: () => {
          this.selectedNotes = [];
          this.loadNotes();
        },
        error: (err) => console.error('Bulk delete failed:', err),
      });
    }
  }

  bulkPin(): void {
    if (!this.selectedNotes.length) return;
    const toPin = this.selectedNotes.filter(n => !n.isPinned);
    if (!toPin.length) return;

    const calls = toPin.map(n => this.notesService.togglePin(n._id));
    forkJoin(calls).subscribe({
      next: () => {
        this.selectedNotes = [];
        this.loadNotes();
      },
      error: (err) => console.error('Bulk pin failed:', err),
    });
  }

  exportSelected(): void {
    if (!this.selectedNotes.length) return;
    const exportData = this.selectedNotes.map(n => ({
      title: n.title,
      content: n.content,
      category: n.category,
      tags: n.tags,
      createdAt: n.createdAt,
      updatedAt: n.updatedAt,
    }));
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `notes-export-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    window.URL.revokeObjectURL(url);
    this.selectedNotes = [];
  }

  /** === Modal flow === */

  openNoteModal(note?: Note): void {
    this.selectedNote = note || null;
    this.showModal = true;
  }

  editNote(note: Note): void {
    this.openNoteModal(note);
  }

  closeModal(): void {
    this.showModal = false;
    this.selectedNote = null;
  }

  saveNote(noteData: Partial<Note>): void {
    if (this.selectedNote) {
      // Edit
      this.notesService.updateNote(this.selectedNote._id, noteData).subscribe({
        next: () => {
          this.closeModal();
          this.loadNotes();
        },
        error: (err) => console.error('Error updating note:', err),
      });
    } else {
      // Create
      this.notesService.saveNote(noteData).subscribe({
        next: () => {
          this.closeModal();
          this.currentPage = 1;
          this.loadNotes();
        },
        error: (err) => console.error('Error creating note:', err),
      });
    }
  }

  deleteNote(note: Note): void {
    if (confirm('Are you sure you want to delete this note?')) {
      this.notesService.deleteNote(note._id).subscribe({
        next: () => this.loadNotes(),
        error: (err) => console.error('Delete failed:', err),
      });
    }
  }

  togglePin(note: Note): void {
    this.notesService.togglePin(note._id).subscribe({
      next: () => this.loadNotes(),
      error: (err) => console.error('Pin toggle failed:', err),
    });
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  getPageNumbers(): number[] {
    return Array(this.totalPages)
      .fill(0)
      .map((_, i) => i + 1);
  }
  
}
