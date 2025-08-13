import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Note } from '../../models/note.model';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-note-card',
  imports: [CommonModule],
  templateUrl: './note-card.component.html',
  styleUrl: './note-card.component.scss'
})
export class NoteCardComponent {

  @Input() note!: Note
  @Output() edit = new EventEmitter<Note>()
  @Output() delete = new EventEmitter<Note>()
  @Output() togglePin = new EventEmitter<Note>()

  onEdit(): void {
    this.edit.emit(this.note)
  }

  onDelete(): void {
    this.delete.emit(this.note)
  }

  onTogglePin(): void {
    this.togglePin.emit(this.note)
  }
  
  formatDate(date: Date | string): string {
    // If input is string, convert to Date
    const dateObj = typeof date === "string" ? new Date(date) : date;
  
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - dateObj.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
    if (diffDays === 1) {
      return "Today";
    } else if (diffDays === 2) {
      return "Yesterday";
    } else if (diffDays <= 7) {
      return `${diffDays - 1} days ago`;
    } else {
      return dateObj.toLocaleDateString();
    }
  }
  

}
