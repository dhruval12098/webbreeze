import { singleRowSection } from '@/server/content';

export const { GET, POST } = singleRowSection('our_story_section', ['title', 'description', 'image_url'], { timestamps: true });
