import { singleRowSection } from '@/server/content';

const fields = ['title', 'subtitle', 'image_urls'];
export const { GET, POST } = singleRowSection('hero_section', fields, { required: fields, timestamps: true });
