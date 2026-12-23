import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { Api } from '../../services/api';
import { Auth } from '../../services/auth';
import { courseBanner } from '../../utils/course-photos';
import { getCourseIconUrl } from '../../utils/course-icons';
import { Sidebar } from '../../shared/sidebar/sidebar';

/**
 * Lessons List Page Component
 * Protected page (login required)
 * Shows all lessons in a course (e.g., "Variables", "Loops", "Functions" for Python)
 * User clicks lesson to start quiz
 */
@Component({
  selector: 'app-lessons',
  imports: [CommonModule, RouterLink, Sidebar],
  templateUrl: './lessons.html',
  styleUrl: './lessons.css'
})
export class Lessons implements OnInit {
  // Signals: Angular 21 is zoneless, so async state must notify the view itself
  loading = signal(true); // Loading lessons from backend
  error = signal(''); // Message shown when loading fails
  courseId = 1; // Which course we're viewing (from URL param)
  lessons = signal<any[]>([]); // List of lessons in this course
  course = signal<any>(null); // Name, color and description, shown on top
  done = computed(() => this.lessons().filter(l => l.done).length);
  readonly banner = courseBanner;
  readonly icon = getCourseIconUrl;

  constructor(private route: ActivatedRoute, private api: Api, private auth: Auth) {}

  /**
   * Load page:
   * 1. Get course ID from URL (/courses/123/lessons)
   * 2. Fetch lessons for that course from backend
   * 3. Show user completion status for each lesson
   */
  ngOnInit() {
    this.courseId = +this.route.snapshot.paramMap.get('id')! || 1;
    this.loadCourse();
    this.loadLessons();
  }

  // Only decoration: without it the list still works
  private loadCourse() {
    const pick = (list: any[]) => this.course.set((list || []).find(c => Number(c.id) === this.courseId) ?? null);
    pick(this.auth.getCache('courses'));
    if (!this.course()) this.api.getCourses().subscribe({ next: (res: any) => pick(res.courses), error: () => {} });
  }

  // Fetch lessons from backend for current course
  loadLessons() {
    this.loading.set(true);
    this.error.set('');
    const userId = this.auth.getUser()?.id;
    this.api.getLessons(this.courseId, userId).subscribe({
      next: (res: any) => {
        this.loading.set(false);
        if (res.success) {
          this.lessons.set((res.lessons || []).map((l: any) => ({ ...l, done: Number(l.completed) === 1 })));
        } else {
          this.error.set('Could not load lessons.');
        }
      },
      error: () => {
        this.loading.set(false);
        this.error.set('Cannot reach the server. Please try again.');
      }
    });
  }
}
