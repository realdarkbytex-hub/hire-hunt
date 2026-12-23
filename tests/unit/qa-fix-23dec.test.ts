import { describe, expect, it } from 'vitest';
import { inferExperience, inferProfession, normalizeLocation, professionCounts } from '@/lib/jobs/enrich';
import { salaryStats } from '@/lib/phase5';
import { dedupeSummary } from '@/lib/ai-fallback';
import type { Job } from '@/types/job';
const job=(salary:number,cat='Sales')=>({category:cat,salaryRange:{min:salary,max:salary,currency:'INR',period:'year'},experienceLevel:'junior',title:'Sales Executive'} as unknown as Job);
describe('QA 23 Dec',()=>{
 it('senior not junior',()=>{expect(inferExperience('Senior Software Engineer')).toBe('senior');expect(inferExperience('Sales Executive','5+ years experience')).toBe('senior');expect(inferExperience('Sales Intern')).toBe('internship');});
 it('title beats category for profession',()=>{expect(inferProfession('Sales Executive','Healthcare')).toBe('Sales');expect(inferProfession('Staff Nurse','Sales')).toBe('Healthcare');});
 it('location dupes cleaned',()=>{expect(normalizeLocation('Bangalore, Bengaluru, India')).toBe('Bengaluru');expect(normalizeLocation('India')).toBe('India');});
 it('Other exact when all shown',()=>{const c=professionCounts([{category:'Sales'},{category:'Other'},{category:''}],Infinity);expect(c.find(x=>x.label==='Other')?.count).toBe(2);});
 it('salary nonsense + min sample',()=>{expect(salaryStats([job(60000),job(60000)],j=>j.category!)[0].median).toBeNull();expect(salaryStats([job(300000),job(400000),job(500000),job(10000)],j=>j.category!)[0].median).toBe(400000);});
 it('summary dedupe',()=>{expect(dedupeSummary('Good fit. Good fit. Apply now.')).toBe('Good fit. Apply now.');});
});
