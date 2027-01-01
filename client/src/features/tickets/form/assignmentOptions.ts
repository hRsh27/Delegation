import { Building2, User, Route } from 'lucide-react';

export const ASSIGNMENT_OPTIONS = [
  { value: 'AUTO', label: 'Auto', icon: Route },
  { value: 'MANUAL', label: 'Manual', icon: User },
] as const;

export const FRONT_LINE_OPTIONS = [
  { value: 'AUTO', label: 'Auto', icon: Route },
  { value: 'MANUAL', label: 'Manual', icon: Building2 },
] as const;
