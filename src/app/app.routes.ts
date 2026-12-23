import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { authGuard } from './guards/auth-guard';

/**
 * App Routes
 * URL routing for all pages
 * Public routes (no auth): /, /login, /register
 * Protected routes (auth required): all others
 * Pages load on demand (loadComponent) to keep the first download small
 * authGuard redirects to /login if user not logged in
 */
export const routes: Routes = [
  // ====== PUBLIC ROUTES (No auth required) ======
  { path: '', component: Home }, // Landing page
  { path: 'login', loadComponent: () => import('./pages/login/login').then(m => m.Login) }, // Login form
  { path: 'register', loadComponent: () => import('./pages/register/register').then(m => m.Register) }, // Registration form

  // ====== PROTECTED ROUTES (Require login) ======
  { path: 'choose', loadComponent: () => import('./pages/choose/choose').then(m => m.Choose), canActivate: [authGuard] }, // Course selection after signup
  { path: 'learn', loadComponent: () => import('./pages/dashboard/dashboard').then(m => m.Dashboard), canActivate: [authGuard] }, // Main dashboard with winding lesson path
  { path: 'courses', loadComponent: () => import('./pages/courses/courses').then(m => m.Courses), canActivate: [authGuard] }, // Browse all courses
  { path: 'courses/:id/lessons', loadComponent: () => import('./pages/lessons/lessons').then(m => m.Lessons), canActivate: [authGuard] }, // List lessons in course
  { path: 'lessons/:id/quiz', loadComponent: () => import('./pages/quiz/quiz').then(m => m.Quiz), canActivate: [authGuard] }, // Multiple-choice quiz
  { path: 'lessons/:id/learn', loadComponent: () => import('./pages/lesson-learn/lesson-learn').then(m => m.LessonLearn), canActivate: [authGuard] }, // Interactive lesson
  { path: 'leaderboard', loadComponent: () => import('./pages/leaderboard/leaderboard').then(m => m.Leaderboard), canActivate: [authGuard] }, // Global user rankings
  { path: 'quests', loadComponent: () => import('./pages/quests/quests').then(m => m.Quests), canActivate: [authGuard] }, // Daily/weekly challenges
  { path: 'practice', loadComponent: () => import('./pages/practice/practice').then(m => m.Practice), canActivate: [authGuard] }, // Practice rounds and mini games
  { path: 'shop', loadComponent: () => import('./pages/shop/shop').then(m => m.Shop), canActivate: [authGuard] }, // Spend gems
  { path: 'profile', loadComponent: () => import('./pages/profile/profile').then(m => m.Profile), canActivate: [authGuard] }, // User profile + achievements

  // ====== REDIRECTS ======
  { path: 'dashboard', redirectTo: 'learn' }, // Old route name
  { path: '**', redirectTo: '' } // 404 → home
];
