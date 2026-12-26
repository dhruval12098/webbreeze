import { singleRowSection } from '@/server/content';

export const { GET, POST } = singleRowSection('about_section', ['heading', 'subheading'], { timestamps: true });
