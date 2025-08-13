import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthenticationService } from '../authentication.service';
import { Router, RouterModule } from '@angular/router';

@Component({
  selector: 'app-register',
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './register.component.html',
  styleUrl: './register.component.scss'
})
export class RegisterComponent {

  name = ""
  email = ""
  password = ""
  confirmPassword = ""
  loading = false
  error = ""

  constructor(
    private authService: AuthenticationService,
    private router: Router,
  ) {}

  onSubmit(): void {
    if (!this.name || !this.email || !this.password || !this.confirmPassword) {
      this.error = "Please fill in all fields"
      return
    }

    if (this.password !== this.confirmPassword) {
      this.error = "Passwords do not match"
      return
    }

    if (this.password.length < 6) {
      this.error = "Password must be at least 6 characters"
      return
    }

    this.loading = true
    this.error = ""

    this.authService.register(this.name, this.email, this.password).subscribe({
      next: (success) => {
        this.loading = false
        if (success) {
          this.router.navigate(["/dashboard"])
        } else {
          this.error = "Registration failed"
        }
      },
      error: () => {
        this.loading = false
        this.error = "Registration failed. Please try again."
      },
    })
  }

}
