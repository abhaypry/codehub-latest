import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Api } from '../../services/api';
import { Courses } from './courses';

describe('Courses', () => {
  const api = {
    getCourses: () => of({ success: true, courses: [{ id: '1', title: 'C Programming', color: '#5b9bd5', lessons: '10' }, { id: '2', title: 'C++', color: '#ff6b6b', lessons: '10' }] }),
    getUserCourses: () => of({ success: true, courses: [{ id: 1, completed: 4 }] }),
    enrollCourses: vi.fn()
  };

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('codehub_user', JSON.stringify({ id: 1 }));
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: Api, useValue: api }] });
  });

  it('shows how far the user is in a joined course', async () => {
    const fixture = TestBed.createComponent(Courses);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.course-progress').textContent).toContain('4 / 10');
  });

  // Regression: a rejected enrolment used to open the course anyway
  it('stays on the page and explains when joining fails', async () => {
    api.enrollCourses.mockReturnValue(of({ success: false, message: 'Not allowed' }));
    const go = vi.spyOn(TestBed.inject(Router), 'navigate');
    const fixture = TestBed.createComponent(Courses);
    await fixture.whenStable();
    fixture.componentInstance.startCourse(fixture.componentInstance.courses[1]);
    await fixture.whenStable();
    expect(go).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Not allowed');
  });
});
