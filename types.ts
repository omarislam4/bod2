export type Lang = 'ar' | 'en';

export interface Space {
  id: string;
  name: string;
  color: string;
  createdAt: number;
}

export interface Member {
  id: string;
  name: string;
  role: string;
  phone: string;
  color: string;
  shiftStart: string;
  shiftEnd: string;
  spaceId: string;
  uid?: string;
  email?: string;
  joinedAt?: number;
}

export type TaskStatus = 'todo' | 'inprogress' | 'review' | 'done' | 'blocked';
export type TaskPriority = 'low' | 'med' | 'high' | 'urgent';

export interface ActivityLog {
  text: string;
  timestamp: number;
  source: string;
  userId?: string;
  userName?: string;
}

export interface Task {
  id: string;
  name: string;
  desc: string;
  status: TaskStatus;
  priority: TaskPriority;
  deadline: string;
  start: string;
  assignees: string[];
  progress: number;
  notes: string;
  activityLog: ActivityLog[];
  spaceId: string;
  createdAt: number;
  doneAt?: number;
  hours?: string;
}

export interface Folder {
  id: string;
  name: string;
  parentId: string | null;
  spaceId: string;
  createdAt: number;
  type: 'folder' | 'note';
  content?: string;
}

export interface AppConfig {
  webhookUrl: string;
  reminderMinutes: number;
}

export interface AuthUser {
  uid: string;
  email: string;
  displayName?: string;
}
