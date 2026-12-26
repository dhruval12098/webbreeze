import { singleRowSection } from '@/server/content';

export const { GET, POST } = singleRowSection('meet_hosts_section', ['title', 'description', 'image_url'], { timestamps: true });
