import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';
import { ROW_GROUP_CLASS } from './rowGroupClass';

/** A white block of rows that are tapped or only read, such as choices or work. Questions with a field go in a `FormGroup`. */
export const RowGroup = ({ className, ...props }: ComponentProps<'div'>) => <div className={cn(ROW_GROUP_CLASS, className)} {...props} />;
