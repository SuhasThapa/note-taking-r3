import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnInit,
  Output,
  inject,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Note } from '../../models/note.model';
import { NoteService } from '../note.service';

@Component({
  selector: 'app-note-modal',
  imports: [CommonModule, FormsModule],
  templateUrl: './note-modal.component.html',
  styleUrl: './note-modal.component.scss',
})
export class NoteModalComponent implements OnInit {
  
  @Input() note: Note | null = null;
  @Output() save = new EventEmitter<Partial<Note>>();
  @Output() close = new EventEmitter<void>();

  formData = {
    title: '',
    content: '',
    category: '',
    isPinned: false,
  };

  tagsInput = '';

  ngOnInit(): void {
    if (this.note) {
      this.formData = {
        title: this.note.title,
        content: this.note.content,
        category: this.note.category,
        isPinned: this.note.isPinned,
      };
      this.tagsInput = this.note.tags.join(', ');
    }
  }

  onSave(): void {
    if (!this.formData.title.trim() || !this.formData.content.trim()) {
      return;
    }

    const tags = this.tagsInput
      .split(',')
      .map((tag) => tag.trim())
      .filter((tag) => tag.length > 0);

    // Emit form data back to Dashboard
    this.save.emit({
      ...this.formData,
      tags,
    });
  }

  onClose(): void {
    this.close.emit();
  }
}
