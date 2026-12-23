import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { expect, it, vi } from 'vitest';
import { Api } from '../../services/api';
import { Profile } from './profile';

it('shows icons only for the courses the user has joined', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false })); // missing in the test browser, needed by the theme
  localStorage.clear();
  localStorage.setItem('codehub_user', JSON.stringify({ id: 1, name: 'Test', xp: 0 }));
  const api = {
    getProfile: () => of({ success: false }),
    getFollowing: () => of({ success: true, following: [] }),
    getFollowers: () => of({ success: true, followers: [] }),
    getUserCourses: () => of({ success: true, courses: [{ id: 1, title: 'C Programming' }, { id: 4, title: 'C# Programming' }] })
  };
  TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: Api, useValue: api }] });
  const fixture = TestBed.createComponent(Profile);
  await fixture.whenStable();

  const icons = [...fixture.nativeElement.querySelectorAll('.flag-badge-logo')] as HTMLImageElement[];
  expect(icons.map(i => i.alt)).toEqual(['C Programming', 'C# Programming']);
  expect(icons[0].src).toContain('/c.svg');
  fixture.destroy();
  vi.unstubAllGlobals();
});
