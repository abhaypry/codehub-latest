import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Api } from '../../services/api';
import { Auth } from '../../services/auth';
import { Sound } from '../../services/sound';
import { NexaRive } from '../../shared/nexa-rive/nexa-rive';
import { getCourseIconUrl } from '../../utils/course-icons';

/**
 * Choose Courses / Onboarding Page Component
 * Protected page (login required)
 * Multi-step wizard after registration:
 * 1. Select courses to enroll in
 * 2. Pick skill level (beginner/basics/experienced)
 * 3. Pick education type (student/university/professional/self-taught)
 * 4. Pick learning goal (daily time commitment)
 * 5. Enroll in selected courses → go to dashboard
 */
@Component({
  selector: 'app-choose',
  imports: [CommonModule, NexaRive],
  templateUrl: './choose.html',
  styleUrl: './choose.css'
})
export class Choose implements OnInit {
  // Wizard state
  step = 1; // Current step (1-8): 1=courses, 2-3=intros, 4=level, 5=edu, 6=goal, 7=confirm, 8=loading
  selectedIds: Set<number> = new Set(); // IDs of selected courses
  selectedLevel: string | null = null; // Skill level
  selectedEdu: string | null = null; // Education background
  selectedGoal: string | null = null; // Learning goal
  enrollmentError = ''; // Error message if enrollment fails

  courses: any[] = []; // All available courses

  levels = [
    { id: 'beginner',    icon: 'assets/icons/choose/beginner.svg', label: 'Complete Beginner', sub: 'Never written a line of code' },
    { id: 'basics',      icon: 'assets/icons/choose/basics.svg', label: 'Know the Basics',   sub: 'Wrote a few programs before'  },
    { id: 'experienced', icon: 'assets/icons/choose/experienced.svg', label: "I'm Experienced",   sub: 'Here to level up my skills'   },
  ];

  educations = [
    { id: 'school',       icon: 'assets/icons/choose/school.svg',   label: 'School Student',      sub: 'Still in school or high school'  },
    { id: 'university',   icon: 'assets/icons/choose/university.svg',   label: 'University / College', sub: 'Currently studying or graduated' },
    { id: 'professional', icon: 'assets/icons/choose/professional.svg', label: 'Working Professional', sub: 'Already in the industry'         },
    { id: 'selftaught',   icon: 'assets/icons/choose/selftaught.svg', label: 'Self-taught Learner',  sub: 'Learning on my own terms'        },
  ];

  // Daily XP target behind each goal, used by the dashboard
  private readonly goalXp: Record<string, number> = { '5': 10, '10': 20, '15': 30, '20': 50 };
  adding = false; // Already onboarded, only adding courses: skips the questions
  loading = true;
  loadError = false;
  private enrolled = new Set<number>(); // Courses the user already has

  goals = [
    { id: '5',  time: '5 min / day',  label: 'Casual'  },
    { id: '10', time: '10 min / day', label: 'Regular' },
    { id: '15', time: '15 min / day', label: 'Serious' },
    { id: '20', time: '20 min / day', label: 'Intense' },
  ];

  constructor(private router: Router, private route: ActivatedRoute, private api: Api, private auth: Auth, private cdr: ChangeDetectorRef, private sound: Sound) {}

  ngOnInit() {
    this.adding = this.route.snapshot.queryParamMap.get('add') === 'true';
    const userId = this.auth.getUser()?.id;
    if (userId) {
      this.api.getUserCourses(userId).subscribe({
        next: (res: any) => {
          if (res.success && res.courses?.length > 0) {
            if (!this.adding) {
              this.router.navigate(['/learn']);
              return;
            }
            this.enrolled = new Set(res.courses.map((c: any) => Number(c.id)));
          }
          this.loadCourses();
        },
        error: () => this.loadCourses()
      });
    } else {
      this.loadCourses();
    }
  }

  loadCourses() {
    this.loading = true;
    this.loadError = false;
    this.api.getCourses().subscribe({
      next: (res: any) => {
        if (res.success) {
          this.courses = (res.courses || []).filter((c: any) => !this.enrolled.has(Number(c.id))).map((c: any) => ({
            ...c,
            id:      Number(c.id),
            name:    c.title,
            iconUrl: getCourseIconUrl(c.title) || getCourseIconUrl(c.icon || ''),
            letter:  c.title?.[0] || '?',
          }));
        }
        this.loading = false;
        this.loadError = !res.success;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loading = false;
        this.loadError = true;
        this.cdr.detectChanges();
      }
    });
  }

  toggleCourse(id: number) {
    this.sound.play('tap');
    if (this.selectedIds.has(id)) {
      this.selectedIds.delete(id);
    } else {
      this.selectedIds.add(id);
    }
  }

  isCourseSelected(id: number): boolean {
    return this.selectedIds.has(id);
  }

  selectLevel(id: string) { this.selectedLevel = id; this.sound.play('tap'); }
  selectEdu(id: string)   { this.selectedEdu   = id; this.sound.play('tap'); }
  selectGoal(id: string)  { this.selectedGoal  = id; this.sound.play('tap'); }

  get surveyProgress() {
    if (this.step === 4) return 33;
    if (this.step === 5) return 66;
    if (this.step === 6) return 100;
    return 0;
  }

  back() {
    if (this.step === 8) return;
    if (this.step > 1) this.step--;
    else this.router.navigate([this.adding ? '/learn' : '/']);
  }

  goNext() {
    if      (this.step === 1 && this.selectedIds.size > 0 && this.adding) this.enrollCourses();
    else if (this.step === 1 && this.selectedIds.size > 0)     this.step = 2;
    else if (this.step === 2)                                   this.step = 3;
    else if (this.step === 3)                                   this.step = 4;
    else if (this.step === 4 && this.selectedLevel !== null)    this.step = 5;
    else if (this.step === 5 && this.selectedEdu !== null)      this.step = 6;
    else if (this.step === 6 && this.selectedGoal !== null)     this.step = 7;
    else if (this.step === 7) {
      this.enrollCourses();
    }
  }

  private enrollCourses() {
    this.enrollmentError = '';
    this.step = 8;
    const courseIds = Array.from(this.selectedIds);
    const userId = this.auth.getUser()?.id || 0;

    this.api.enrollCourses(userId, courseIds).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.sound.play('complete');
          if (this.selectedGoal) this.auth.setCache('daily_goal_' + userId, this.goalXp[this.selectedGoal]);
          // Cache enrolled courses + pre-fetch lessons during loading animation
          const enrolledCourses = this.courses.filter(c => courseIds.includes(c.id));
          if (enrolledCourses.length > 0) {
            const before = this.adding ? this.auth.getCache('dashboard_' + userId)?.courses || [] : [];
            this.auth.setCache('dashboard_' + userId, { courses: [...before, ...enrolledCourses] });
            this.auth.setCache('preferred_course_' + userId, enrolledCourses[0]);
            enrolledCourses.forEach(c => {
              this.api.getLessons(c.id, userId).subscribe({
                next: (r: any) => {
                  if (r.success) this.auth.setCache('lessons_' + c.id + '_' + userId, r.lessons || []);
                },
                error: () => {}
              });
            });
          }
          setTimeout(() => this.router.navigate(['/learn']), 2800);
        } else {
          this.enrollmentError = res.message || 'Enrollment failed';
          this.step = this.adding ? 1 : 7;
          this.cdr.detectChanges();
        }
      },
      error: () => {
        this.enrollmentError = 'Cannot reach the server. Please try again.';
        this.step = this.adding ? 1 : 7;
        this.cdr.detectChanges();
      }
    });
  }
}
