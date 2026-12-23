const BASE = 'assets/icons/languages/';

export function getCourseIconUrl(key: string): string {
  if (!key) return '';
  const k = key.toLowerCase().trim();

  // icon filename keys (from DB)
  const byFile: Record<string, string> = {
    'c.png':      BASE + 'c.svg',
    'cpp.png':    BASE + 'cplusplus.svg',
    'java.png':   BASE + 'java.svg',
    'csharp.png': BASE + 'csharp.svg',
    'python.png': BASE + 'python.svg',
    'js.png':     BASE + 'javascript.svg',
    'html.png':   BASE + 'html5.svg',
    'css.png':    BASE + 'css3.svg',
  };
  if (byFile[k]) return byFile[k];

  // title-based matching
  if (k.includes('c#') || k.includes('csharp') || k.includes('c# /')) return BASE + 'csharp.svg';
  if (k.includes('c++') || k.includes('cpp'))                           return BASE + 'cplusplus.svg';
  if (k.startsWith('javascript') || k.startsWith('js ') || k === 'js') return BASE + 'javascript.svg';
  if (k.startsWith('java') && !k.startsWith('javascript'))              return BASE + 'java.svg';
  if (k.startsWith('python'))                                            return BASE + 'python.svg';
  if (k.startsWith('html'))                                              return BASE + 'html5.svg';
  if (k.startsWith('css'))                                               return BASE + 'css3.svg';
  if (k === 'c' || k.startsWith('c ') || k.startsWith('c-') || k.startsWith('c_') || k.startsWith('c prog') || k.startsWith('c lang') || k.startsWith('c bas')) return BASE + 'c.svg';

  return '';
}
