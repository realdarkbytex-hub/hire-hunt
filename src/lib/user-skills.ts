'use client';
import { useEffect, useState } from 'react';
export const USER_SKILLS_KEY = 'hirehunt_user_skills';
const EVENT = 'hirehunt-skills-change';
export function readUserSkills(): string[] {
  try { const v = JSON.parse(localStorage.getItem(USER_SKILLS_KEY) || '[]'); return Array.isArray(v) ? v.filter(s => typeof s === 'string') : []; } catch { return []; }
}
export function saveUserSkills(skills: string[]) {
  const clean = [...new Set(skills.map(s => s.trim()).filter(Boolean))].slice(0, 20);
  localStorage.setItem(USER_SKILLS_KEY, JSON.stringify(clean));
  window.dispatchEvent(new Event(EVENT));
  return clean;
}
export function useUserSkills() {
  const [skills, setSkills] = useState<string[]>([]);
  useEffect(() => {
    const sync = () => setSkills(readUserSkills());
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => { window.removeEventListener(EVENT, sync); window.removeEventListener('storage', sync); };
  }, []);
  return { skills, save: (s: string[]) => setSkills(saveUserSkills(s)) };
}
