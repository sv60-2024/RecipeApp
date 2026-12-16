export type ReportTargetType = 'RECIPE' | 'COMMENT' | 'PHOTO';
export type ReportStatus = 'NEW' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN';

export interface ReportTarget {
  targetType: ReportTargetType;
  targetId: number;
}

export interface ContentReport extends ReportTarget {
  id: number;
  targetTitle: string;
  reporter: string;
  reason: string;
  createdAt: string;
  status: ReportStatus;
  rejectionReason: string | null;
}

export const reportStatusLabels: Record<ReportStatus, string> = {
  NEW: 'New',
  ACCEPTED: 'Accepted',
  REJECTED: 'Rejected',
  WITHDRAWN: 'Withdrawn'
};

export const reportTargetLabels: Record<ReportTargetType, string> = {
  RECIPE: 'Recipe',
  COMMENT: 'Comment',
  PHOTO: 'Photo'
};
