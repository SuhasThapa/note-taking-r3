import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { AuthenticationService } from '../authentication.service';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-login',
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {

  email = ""
  password = ""
  loading = false
  error = ""

  constructor(
    private authService: AuthenticationService,
    private router: Router,
  ) {}


  onSubmit(): void {
    if (!this.email || !this.password) {
      this.error = "Please fill in all fields"
      return
    }

    this.loading = true
    this.error = ""

    this.authService.login(this.email, this.password).subscribe({
      next: (success) => {
        this.loading = false
        if (success) {
          this.router.navigate(["/dashboard"])
        } else {
          this.error = "Invalid credentials"
        }
      },
      error: () => {
        this.loading = false
        this.error = "Login failed. Please try again."
      },
    })
  }

}
