import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject, of } from 'rxjs';
import { expect, it } from 'vitest';
import { Api } from '../../services/api';
import { Dashboard } from './dashboard';

// Regression: a cached course had a text id, the fresh one a number, so late lessons were thrown away
it('shows the lessons when they arrive after the course list, and the chosen daily goal', async () => {
  localStorage.clear();
  localStorage.setItem('codehub_user', JSON.stringify({ id: 1, xp: 0, hearts: 5 }));
  localStorage.setItem('codehub_cache_preferred_course_1', JSON.stringify({ id: '2', title: 'C++', color: '#ff6b6b' }));
  localStorage.setItem('codehub_cache_daily_goal_1', '50');
  const lessons = new Subject<any>();
  const api = {
    getProfile: () => of({ success: false }),
    getUserCourses: () => of({ success: true, courses: [{ id: 2, title: 'C++', color: '#ff6b6b' }] }),
    getLessons: () => lessons
  };
  TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: Api, useValue: api }] });
  const fixture = TestBed.createComponent(Dashboard);
  await fixture.whenStable();
  lessons.next({ success: true, lessons: [{ id: 11, title: 'Introduction', state: 'active', order_num: 1, xp_reward: 10 }] });
  await fixture.whenStable();
  expect(fixture.nativeElement.querySelector('.path').textContent).toContain('Introduction');
  expect(fixture.componentInstance.dailyXpGoal).toBe(50);
});
