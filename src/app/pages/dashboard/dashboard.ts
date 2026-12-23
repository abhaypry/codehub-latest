import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule, UpperCasePipe } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { Auth } from '../../services/auth';
import { Api } from '../../services/api';
import { Sidebar } from '../../shared/sidebar/sidebar';
import { Sound } from '../../services/sound';
import { Confetti } from '../../shared/confetti/confetti';
import { getCourseIconUrl } from '../../utils/course-icons';
import { courseBanner } from '../../utils/course-photos';

/**
 * Dashboard / Learn Page Component
 * Protected page (login required)
 * Main page after login: shows winding lesson path with course tabs + XP/streak/hearts
 * - Loads user's enrolled courses
 * - Builds S-curve "path" of lessons (done/active/locked states)
 * - Tracks user level, XP, daily goal progress
 */
@Component({
  selector: 'app-dashboard',
  imports: [CommonModule, UpperCasePipe, RouterLink, Sidebar, Confetti],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard implements OnInit {
  // User data + rank on leaderboard
  user: any = null;
  userRank = 0;

  // State flags
  noCoursesEnrolled = false; // No enrolled courses → show "Enroll" button
  coursesError = false; // Courses could not be loaded and none are cached
  readonly banner = courseBanner;
  coursesLoading = true; // Loading enrolled courses list
  lessonsLoading = true; // Loading lessons for selected course
  private userPickedCourse = false; // User manually selected a course tab
  private preferredCourseId: number | null = null; // Course user came from (from courses page)

  constructor(private auth: Auth, private api: Api, private router: Router, private cdr: ChangeDetectorRef, private sound: Sound) {}

  // Courses + lessons
  courses: any[] = []; // User's enrolled courses
  selectedCourse: any = null; // Currently selected course (for showing its lessons)
  pathNodes: any[] = []; // Lessons in winding S-curve path (with position left/center/right)

  // Popup/modal visibility
  showCoursePopup = false; // Show course selector dropdown
  showGuidebook = false; // Show lesson guide modal
  showProPopup = false; // Show "upgrade to pro" modal
  trialLoading = false; // Loading trial activation
  trialSuccess = false; // Trial activated
  trialError = ''; // Trial could not be started
  trialEndsAt = ''; // When trial expires (date string)

  // Chests on the path, after these lessons
  readonly chestAfter = [5, 10];
  openingChest = 0; // Chest being opened
  chestGems = 0; // Gems found → show the reward
  chestMessage = '';
  showStreak = false; // Streak screen, once a day

  // Alternating positions for lesson nodes in winding path (Duolingo style)
  private positions = ['center', 'right', 'center', 'left', 'center', 'right', 'center', 'left'];

  /**
   * Initialize dashboard
   * 1. Load user from localStorage
   * 2. Restore theme color from previous session
   * 3. Load courses + lessons (from cache if available, then fresh from backend)
   * 4. Get user's current leaderboard rank
   */
  ngOnInit() {
    this.user = this.auth.getUser();
    this.dailyXpGoal = this.auth.getCache('daily_goal_' + this.user?.id) || 20;
    this.showTrial();

    // Restore saved theme immediately (no flicker on page change)
    const savedColor = localStorage.getItem('codehub_theme_color');
    const savedDark  = localStorage.getItem('codehub_theme_color_dark');
    if (savedColor) document.body.style.setProperty('--course-color', savedColor);
    if (savedDark)  document.body.style.setProperty('--course-color-dark', savedDark);

    // Read & clear preferred course set by courses page (full course object)
    const preferredCourse = this.auth.getCache('preferred_course_' + this.user?.id);
    if (preferredCourse) {
      this.auth.setCache('preferred_course_' + this.user?.id, null);
      this.selectedCourse = {
        ...preferredCourse,
        id: Number(preferredCourse.id),
        colorDark: preferredCourse.colorDark || this.getDarkColor(preferredCourse.color)
      };
      this.preferredCourseId = this.selectedCourse.id;
      this.applyThemeColor(this.selectedCourse);
      this.loadCourseLessons(this.selectedCourse.id);
    }

    // Show cached courses immediately (banner + tabs always ready)
    const cached = this.auth.getCache('dashboard_' + this.user?.id);
    if (cached?.courses?.length > 0) {
      this.courses = cached.courses.map((c: any) => ({ ...c, id: Number(c.id) }));
      this.coursesLoading = false;
      if (!this.selectedCourse) {
        const c = this.pickDefaultCourse(this.courses);
        this.selectedCourse = { ...c, colorDark: c.colorDark || this.getDarkColor(c.color) };
        this.applyThemeColor(this.selectedCourse);
        this.loadCourseLessons(this.selectedCourse.id);
      }
    }

    // Fetch fresh stats: rank, streak, XP, hearts and Pro trial
    this.api.getProfile(this.user?.id || 0).subscribe({
      next: (res: any) => {
        if (!res.success) return;
        this.userRank = res.user.rank || 0;
        this.user = { ...this.user, ...res.user };
        this.auth.setUser(this.user);
        this.showTrial();
        this.celebrateStreak();
        this.cdr.detectChanges();
      },
      error: () => {}
    });

    this.loadCourses();
  }

  // Fetch fresh enrolled courses from DB
  loadCourses() {
    this.coursesError = false;
    this.coursesLoading = this.courses.length === 0;
    this.api.getUserCourses(this.user?.id || 0).subscribe({
      next: (res: any) => {
        if (res.success) {
          const freshCourses = (res.courses || []).map((c: any) => ({
            ...c,
            id: Number(c.id),
            colorDark: c.colorDark || this.getDarkColor(c.color)
          }));

          if (freshCourses.length > 0) {
            this.courses = freshCourses;
            this.coursesLoading = false;
            this.noCoursesEnrolled = false;
            this.auth.setCache('dashboard_' + this.user?.id, { courses: freshCourses });

            // Pre-fetch lessons for all courses not yet cached (background, no UI effect)
            freshCourses.forEach((c: any) => {
              const key = 'lessons_' + c.id + '_' + this.user?.id;
              if (!this.auth.getCache(key)) {
                this.api.getLessons(c.id, this.user?.id).subscribe({
                  next: (r: any) => {
                    if (r.success) this.auth.setCache(key, r.lessons || []);
                  },
                  error: () => {}
                });
              }
            });

            if (!this.userPickedCourse && !this.selectedCourse) {
              this.selectedCourse = this.pickDefaultCourse(freshCourses);
              this.applyThemeColor(this.selectedCourse);
              this.loadCourseLessons(this.selectedCourse.id);
            } else if (this.selectedCourse) {
              // Refresh colorDark from fresh data in case it changed
              const fresh = freshCourses.find((c: any) => c.id === this.selectedCourse.id);
              if (fresh) { this.selectedCourse = fresh; this.applyThemeColor(fresh); }
            }
          } else {
            this.coursesLoading = false;
            this.noCoursesEnrolled = true;
            this.auth.setCache('dashboard_' + this.user?.id, null);
          }
        } else {
          this.coursesLoading = false;
          this.coursesError = this.courses.length === 0;
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.coursesLoading = false;
        this.coursesError = this.courses.length === 0;
        this.cdr.detectChanges();
      }
    });
  }

  /**
   * User clicked a course tab
   * 1. Calculate dark color version of course color
   * 2. Switch to that course (update banner + winding path)
   * 3. Apply theme colors (button green, accents)
   * 4. Load lessons for this course
   */
  selectCourse(course: any) {
    if (!course.colorDark) {
      course.colorDark = this.getDarkColor(course.color);
    }
    this.selectedCourse = course;
    this.applyThemeColor(course);
    this.showCoursePopup = false;
    this.userPickedCourse = true;
    this.pathNodes = [];
    this.auth.setCache('last_course_' + this.user?.id, course.id);
    this.loadCourseLessons(course.id);
  }

  /**
   * Load lessons for selected course
   * 1. Show cached lessons immediately (instant UI update)
   * 2. Fetch fresh lessons from backend in background
   * 3. Build winding path nodes from lesson list
   */
  private loadCourseLessons(courseId: number) {
    // Show cached lessons for this course instantly
    const lessonCache = this.auth.getCache('lessons_' + courseId + '_' + this.user?.id);
    if (lessonCache?.length) {
      this.buildPath(lessonCache);
      this.lessonsLoading = false;
    } else {
      this.lessonsLoading = true;
    }

    this.api.getLessons(courseId, this.user?.id).subscribe({
      next: (res: any) => {
        if (this.selectedCourse?.id !== courseId) return;
        if (res.success) {
          const lessons = res.lessons || [];
          this.buildPath(lessons);
          this.auth.setCache('lessons_' + courseId + '_' + this.user?.id, lessons);
        }
        this.lessonsLoading = false;
        this.cdr.detectChanges();
      },
      error: () => { this.lessonsLoading = false; this.cdr.detectChanges(); }
    });
  }

  private pickDefaultCourse(courses: any[]): any {
    const lastId = Number(this.auth.getCache('last_course_' + this.user?.id));
    if (lastId) {
      const found = courses.find(c => c.id === lastId);
      if (found) return found;
    }
    return courses[0];
  }

  // Get darker version of a light color (for 3D button shadow effect)
  // If color not in map, darken it mathematically
  private getDarkColor(lightColor: string): string {
    const colorMap: Record<string, string> = {
      '#04e88d': '#02a864',
      '#7b68ee': '#5a4bc4',
      '#ffc800': '#b38900',
      '#ff6b6b': '#cc4444',
      '#61dafb': '#1a5c8a',
      '#3572a5': '#1e4d7a',
      '#4a90e2': '#2060b0',
      '#4a90d9': '#2060b0',
      '#5b9bd5': '#2060b0',
      '#2980b9': '#1a5c8a',
      '#1a6fa8': '#0d3d6b',
      '#e34c26': '#b03000',
      '#f7df1e': '#b89a00',
      '#3776ab': '#1e4d7a',
      '#00add8': '#007a9e',
      '#b07219': '#7a4e00',
    };
    return colorMap[lightColor.toLowerCase()] || this.darkenColor(lightColor);
  }

  private darkenColor(hex: string): string {
    const c = hex.replace('#', '');
    const r = Math.max(0, parseInt(c.slice(0,2), 16) - 60);
    const g = Math.max(0, parseInt(c.slice(2,4), 16) - 60);
    const b = Math.max(0, parseInt(c.slice(4,6), 16) - 60);
    return `#${r.toString(16).padStart(2,'0')}${g.toString(16).padStart(2,'0')}${b.toString(16).padStart(2,'0')}`;
  }

  private applyThemeColor(course: any) {
    const color = course.color || '#04e88d';
    const dark  = course.colorDark || this.getDarkColor(color);
    document.body.style.setProperty('--course-color', color);
    document.body.style.setProperty('--course-color-dark', dark);
    localStorage.setItem('codehub_theme_color', color);
    localStorage.setItem('codehub_theme_color_dark', dark);
  }

  private buildPath(lessons: any[]) {
    this.pathNodes = lessons.map((l, i) => ({ ...l, pos: this.positions[i % 8] }));
  }

  // Generate SVG path for curved "road" between lesson nodes in winding path
  // Used in HTML template to draw connecting lines between lessons
  getRoadPath(from: string, to: string): string {
    const x: Record<string, number> = { left: 110, center: 250, right: 390 };
    const fx = x[from] ?? 250;
    const tx = x[to] ?? 250;
    // Extend slightly so road meets node edge without overlapping
    if (fx === tx) return `M ${fx} 0 L ${tx} 100`;
    return `M ${fx} 0 C ${fx} 60 ${tx} 40 ${tx} 100`;
  }

  getCourseIcon(icon: string): string {
    return getCourseIconUrl(icon);
  }

  // Calculate user's current level (100 XP per level, starting at level 1)
  get level()     { return Math.floor((this.user?.xp || 0) / 100) + 1; }
  // XP progress within current level (0-99)
  get xpInLevel() { return (this.user?.xp || 0) % 100; }

  // Number of lessons completed in current course
  get lessonsCompleted() {
    return this.pathNodes.filter(l => l.state === 'done').length;
  }
  // Progress to reach rank on leaderboard (complete 10 lessons = rank up)
  get leaderboardProgress()  { return Math.min((this.lessonsCompleted / 10) * 100, 100); }
  get leaderboardNeeded()    { return Math.max(10 - this.lessonsCompleted, 0); }

  // ====== CHESTS ======
  chestState(after: number): 'locked' | 'ready' | 'opened' {
    if (this.user?.chests?.includes(`${this.selectedCourse?.id}-${after}`)) return 'opened';
    return this.pathNodes.slice(0, after).every(n => n.state === 'done') ? 'ready' : 'locked';
  }

  openChest(after: number) {
    if (this.openingChest || this.chestState(after) !== 'ready') return;
    const courseId = this.selectedCourse.id;
    this.openingChest = after;
    this.chestMessage = '';
    this.api.openChest(courseId, after).subscribe({
      next: (res: any) => {
        this.openingChest = 0;
        if (res.success) {
          this.user = { ...this.user, ...res.wallet, chests: [...(this.user.chests || []), `${courseId}-${after}`] };
          this.auth.setUser(this.user);
          this.chestGems = res.gems_earned;
          this.sound.play('chest');
        } else {
          this.chestMessage = res.message || 'Could not open the chest.';
        }
        this.cdr.detectChanges();
      },
      error: () => { this.openingChest = 0; this.chestMessage = 'Cannot reach the server. Please try again.'; this.cdr.detectChanges(); }
    });
  }

  // ====== STREAK ======
  // The first visit of a day shows the streak. The server's day starts at midnight UTC
  private celebrateStreak() {
    const key = 'streak_seen_' + this.user?.id, today = new Date().toISOString().slice(0, 10);
    if (!(this.user?.streak > 0) || this.auth.getCache(key) === today) return;
    this.auth.setCache(key, today);
    this.showStreak = true;
  }

  /** The last 7 days, today last, with the days of the current streak filled */
  get streakDays(): { name: string; on: boolean }[] {
    const today = new Date();
    return Array.from({ length: 7 }, (_, i) => {
      const day = new Date(today.getTime() - (6 - i) * 86_400_000);
      return { name: 'SMTWTFS'[day.getUTCDay()], on: 6 - i < this.user.streak };
    });
  }

  get boosted(): boolean { return !!this.user?.xp_boost_until && new Date(this.user.xp_boost_until) > new Date(); }

  // Every lesson of this course is done
  get courseComplete() { return this.pathNodes.length > 0 && this.lessonsCompleted === this.pathNodes.length; }

  // Daily XP goal chosen during onboarding (the server counts today's XP)
  dailyXpGoal = 20;
  get dailyXp()         { return Math.min(Number(this.user?.xp_today) || 0, this.dailyXpGoal); }
  get dailyXpProgress() { return (this.dailyXp / this.dailyXpGoal) * 100; }

  // Array of booleans: [true, true, false, false, false] for 2 hearts filled out of 5
  get heartsArray() { return Array(5).fill(0).map((_, i) => i < (this.user?.hearts || 0)); }

  // Show the Pro card as active while the trial lasts
  private showTrial() {
    this.trialSuccess = this.auth.isPro();
    if (this.trialSuccess) {
      this.trialEndsAt = new Date(this.user.pro_until).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    }
  }

  activateTrial() {
    if (this.trialLoading || this.trialSuccess) return;
    this.trialLoading = true;
    this.trialError = '';
    this.api.startTrial(this.user?.id || 0).subscribe({
      next: (res: any) => {
        this.trialLoading = false;
        if (res.success) {
          this.user = { ...this.user, pro_until: res.pro_until, hearts: res.hearts };
          this.auth.setUser(this.user);
          this.showTrial();
        } else {
          this.trialError = res.message || 'Could not start the trial.';
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.trialLoading = false;
        this.trialError = 'Cannot reach the server. Please try again.';
        this.cdr.detectChanges();
      }
    });
  }
}
