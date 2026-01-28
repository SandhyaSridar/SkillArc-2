// Core domain types for SkillArc

export interface Skill {
  id: string;
  name: string;
  category: SkillCategory;
  level: number; // 0-100
  verified: boolean;
  source?: string;
}

export interface Certificate {
  id: string;
  title: string;
  platform: 'coursera' | 'udemy' | 'edx' | 'other';
  issueDate: string;
  skills: Skill[];
  verified: boolean;
  pdfUrl?: string;
}

export interface TargetRole {
  id: string;
  title: string;
  requiredSkills: { name: string; level: number }[];
}

export interface UserProfile {
  id: string;
  name: string;
  title: string;
  bio: string;
  avatarUrl?: string;
  certificates: Certificate[];
  skills: Skill[];
  portfolioSlug: string;
}

export type SkillCategory = 
  | 'technical'
  | 'analytical'
  | 'communication'
  | 'leadership'
  | 'creative'
  | 'domain';

export interface ExtractedSkill {
  name: string;
  category: SkillCategory;
  confidence: number;
  selected: boolean;
}

export interface DashboardStats {
  totalCertificates: number;
  totalSkills: number;
  weeklyMinutes: number;
  skillGrowth: number;
}
