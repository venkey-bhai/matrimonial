export interface PlaceholderProfile {
  id: string;
  initials: string;
  age: number;
  city: string;
  education: string;
  profession: string;
  summary: string;
}

export const PLACEHOLDER_PROFILES: PlaceholderProfile[] = [
  {
    id: 'MAT-1001',
    initials: 'A.S.',
    age: 27,
    city: 'Pune, Maharashtra',
    education: 'B.Tech, Computer Science',
    profession: 'Software Engineer',
    summary:
      'Sample Stage 1 placeholder profile for layout and navigation verification.',
  },
  {
    id: 'MAT-1002',
    initials: 'R.K.',
    age: 29,
    city: 'Bengaluru, Karnataka',
    education: 'M.Tech, Data Science',
    profession: 'Product Architect',
    summary:
      'Sample Stage 1 placeholder profile for layout and navigation verification.',
  },
  {
    id: 'MAT-1003',
    initials: 'N.V.',
    age: 26,
    city: 'Ahmedabad, Gujarat',
    education: 'CA, B.Com',
    profession: 'Chartered Accountant',
    summary:
      'Sample Stage 1 placeholder profile for layout and navigation verification.',
  },
];
