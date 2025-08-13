import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, catchError, map, of, tap } from 'rxjs';
import { User } from '../models/user.model';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root'
})
export class AuthenticationService {

  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  private API_URL = 'http://localhost:3000/api/auth';

  constructor(private http: HttpClient) {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
      this.currentUserSubject.next(JSON.parse(savedUser));
    }
  }

  login(email: string, password: string): Observable<boolean> {
    return this.http.post<{ token: string, user: User }>(`${this.API_URL}/login`, { email, password }, { withCredentials: true })
      .pipe(
        tap(response => {
          localStorage.setItem("access_token", response.token);
          localStorage.setItem('currentUser', JSON.stringify(response.user));
          this.currentUserSubject.next(response.user);
        }),
        map(() => true),
        catchError(err => {
          console.error('Login failed', err);
          return of(false);
        })
      );
  }

  register(name: string, email: string, password: string): Observable<boolean> {
    return this.http.post<{ message: string, user: User }>(`${this.API_URL}/register`, { name, email, password })
      .pipe(
        tap((response:any) => {
          localStorage.setItem('currentUser', JSON.stringify(response.user));
          localStorage.setItem("access_token", response.token);
          this.currentUserSubject.next(response.user);
        }),
        map(() => true),
        catchError(err => {
          console.error('Registration failed', err);
          return of(false);
        })
      );
  }

  logout(): Observable<boolean> {
    return this.http.post(`${this.API_URL}/logout`, {}, { withCredentials: true })
      .pipe(
        tap(() => {
          localStorage.clear();
          this.currentUserSubject.next(null);
        }),
        map(() => true),
        catchError(err => {
          console.error('Logout failed', err);
          return of(false);
        })
      );
  }

  fetchCurrentUser(): Observable<User | null> {
    return this.http.get<User>(`${this.API_URL}/me`, { withCredentials: true })
      .pipe(
        tap(user => {
          localStorage.setItem('currentUser', JSON.stringify(user));
          this.currentUserSubject.next(user);
        }),
        catchError(err => {
          console.error('Fetch current user failed', err);
          localStorage.removeItem('currentUser');
          this.currentUserSubject.next(null);
          return of(null);
        })
      );
  }

  isAuthenticated(): boolean {
    return this.currentUserSubject.value !== null;
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }
}
