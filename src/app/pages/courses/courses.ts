import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { getCourseIconUrl } from '../../utils/course-icons';
import { courseBanner } from '../../utils/course-photos';
import { Api } from '../../services/api';
import { Sound } from '../../services/sound';
import { Auth } from '../../services/auth';
import { Sidebar } from '../../shared/sidebar/sidebar';

/**
 * Courses / Browse Page Component
 * Protected page (login required)
 * Shows grid of all available courses (JavaScript, Python, HTML, CSS, etc.)
 * User can enroll in courses, which then appear on dashboard
 */
@Component({
  selector: 'app-courses',
  imports: [CommonModule, RouterLink, Sidebar],
  templateUrl: './courses.html',
  styleUrl: './courses.css'
})
export class Courses implements OnInit {
  courses: any[] = []; // All available courses
  starting: number | null = null; // Course ID currently enrolling (for loading state)
  enrolledIds: Set<number> = new Set(); // IDs of courses user already enrolled in
  completed: Record<number, number> = {}; // Lessons finished per enrolled course
  loading = true; // Loading the course list
  error = ''; // Shown when loading or enrolling fails
  readonly banner = courseBanner;
  enrolledLoaded = false; // Whether we've fetched enrolled courses from backend yet

  constructor(private api: Api, private auth: Auth, private router: Router, private cdr: ChangeDetectorRef, private sound: Sound) {}

  /**
   * Load page:
   * 1. Show cached courses immediately (instant load)
   * 2. Fetch fresh course list from backend
   * 3. Check which courses user has enrolled in
   */
  ngOnInit() {
    // Show cached courses instantly
    const cached = this.auth.getCache('courses');
    if (cached) this.courses = cached.map((c: any) => ({
      ...c, iconUrl: c.iconUrl || getCourseIconUrl(c.title) || getCourseIconUrl(c.icon || ''),
    }));

    this.loadCourses();
    this.loadEnrolled();
  }

  // Fetch fresh course list
  loadCourses() {
    this.loading = true;
    this.error = '';
    this.api.getCourses().subscribe({
      next: (res: any) => {
        if (res.success) {
          this.courses = (res.courses || []).map((c: any) => ({
            ...c,
            iconUrl: getCourseIconUrl(c.title) || getCourseIconUrl(c.icon || ''),
          }));
          this.auth.setCache('courses', this.courses);
        } else {
          this.error = 'Could not load the courses.';
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loading = false;
        this.error = 'Cannot reach the server. Please try again.';
        this.cdr.detectChanges();
      }
    });
  }

  // Check which courses the user joined and how far they are
  private loadEnrolled() {
    const userId = this.auth.getUser()?.id;
    if (userId) {
      // Show cached enrolled IDs immediately
      const cachedEnrolled: number[] = this.auth.getCache('enrolled_' + userId) || [];
      if (cachedEnrolled.length) {
        this.enrolledIds = new Set(cachedEnrolled);
        this.enrolledLoaded = true;
      }

      // Fetch fresh enrolled courses from backend
      this.api.getUserCourses(userId).subscribe({
        next: (res: any) => {
          if (res.success) {
            const ids = (res.courses || []).map((c: any) => Number(c.id));
            this.enrolledIds = new Set(ids);
            for (const c of res.courses || []) this.completed[Number(c.id)] = Number(c.completed) || 0;
            this.auth.setCache('enrolled_' + userId, ids);
          }
          this.enrolledLoaded = true;
          this.cdr.detectChanges();
        },
        error: () => { this.enrolledLoaded = true; this.cdr.detectChanges(); }
      });
    } else {
      this.enrolledLoaded = true;
    }
  }

  isEnrolled(courseId: number): boolean {
    return this.enrolledIds.has(Number(courseId));
  }

  // Finished lessons of a course, in percent
  progress(course: any): number {
    const total = Number(course.lessons) || 0;
    return total ? Math.min(100, Math.round((this.completed[Number(course.id)] || 0) / total * 100)) : 0;
  }

  // Open an enrolled course on the dashboard
  continueCourse(course: any) {
    this.auth.setCache('preferred_course_' + this.auth.getUser()?.id, course);
    this.router.navigate(['/learn']);
  }

  /**
   * User clicked "Start Course"
   * 1. Enroll in course (if not already)
   * 2. Go to dashboard with this course selected
   */
  startCourse(course: any) {
    const userId = this.auth.getUser()?.id;
    if (!userId) { this.router.navigate(['/login']); return; }

    this.starting = course.id;
    this.error = '';

    // Enroll if not already, then go to /learn with this course selected
    this.api.enrollCourses(userId, [course.id]).subscribe({
      next: (res: any) => {
        if (!res.success) {
          this.starting = null;
          this.error = res.message || 'Could not join this course.';
          this.cdr.detectChanges();
          return;
        }
        this.sound.play('coin');
        this.enrolledIds.add(Number(course.id));
        this.auth.setCache('preferred_course_' + userId, course);
        this.router.navigate(['/learn']);
      },
      error: () => {
        this.starting = null;
        this.error = 'Cannot reach the server. Please try again.';
        this.cdr.detectChanges();
      }
    });
  }
}
