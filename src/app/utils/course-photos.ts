/** Photo behind a course, or '' when it has none (the course color shows instead). */
export function getCoursePhoto(title: string): string {
  const t = (title || '').toLowerCase();
  const name = t.startsWith('c#') ? 'csharp' : t.startsWith('c++') ? 'cpp'
    : t.startsWith('java') && !t.startsWith('javascript') ? 'java' : t === 'c' || t.startsWith('c ') ? 'c' : '';
  return name && `/assets/photos/course-${name}.webp`;
}

/** CSS background for a course banner: its color fading over its photo. */
export function courseBanner(course: { title?: string; color?: string } | null | undefined): string {
  const color = course?.color || '#04e88d';
  const photo = getCoursePhoto(course?.title || '');
  return photo
    ? `linear-gradient(100deg, ${color} 30%, color-mix(in srgb, ${color} 35%, transparent)), url(${photo}) center / cover`
    : color;
}
