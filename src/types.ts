export type TrainingStatus = 'Completed' | 'In Progress' | 'Scheduled' | 'Overdue';

export type DeliveryMode = 'E-Learning' | 'Virtual Classroom' | 'In-Person Workshop' | 'Hybrid';

export type Department =
  | 'Engineering'
  | 'Human Resources'
  | 'Operations'
  | 'Sales & Marketing'
  | 'Finance & Accounting'
  | 'Product & Design'
  | 'Customer Success'
  | 'Legal & Compliance';

export type TrainingCategory =
  | 'Rice'
  | 'Corn and Cassava'
  | 'Livestock and Poultry'
  | 'High-Value Crops (HVCDP)'
  | 'Organic Agriculture'
  | 'Urban and Peri-Urban Agriculture'
  | 'Compliance & Regulatory'
  | 'Technical & Engineering'
  | 'Leadership & Management'
  | 'Soft Skills & Communication'
  | 'Health & Safety'
  | 'Diversity, Equity & Inclusion';

export type TypeOfLd = 'Foundational' | 'Technical' | 'Leadership';

export interface CategoryItem {
  id: string; // e.g. "Rice", "Corn and Cassava", "cat-123"
  name: string;
  code?: string;
  description?: string;
  typeOfLd?: TypeOfLd; // Defaults to 'Technical'
  isCustom?: boolean;
  createdAt?: string;
}

export interface Person {
  id: string; // employeeId (e.g. "EMP-2001")
  name: string;
  email: string;
  department: string;
  jobTitle: string;
  phone?: string;
  avatarUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface TrainingRecord {  
  id: string;
  employeeId: string;
  employeeName: string;
  employeeEmail: string;
  department: Department | string;
  jobTitle: string;
  courseTitle: string;
  category: TrainingCategory | string;
  provider: string;
  deliveryMode: DeliveryMode | string;
  durationHours: number;
  startDate: string; // YYYY-MM-DD
  completionDate?: string; // YYYY-MM-DD
  status: TrainingStatus;
  score?: number | null; // 0-100 percentage
  certificateId?: string;
  isMandatory: boolean;
  typeOfLd?: TypeOfLd;
  notes?: string;
  updatedAt?: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  role: string;
  isSuperAdmin?: boolean;
  department?: string;
  phone?: string;
  authProvider: 'google';
  signedInAt: string;
}

export interface FilterState {
  search: string;
  status: string;
  department: string;
  category: string;
  deliveryMode: string;
  isMandatory: 'all' | 'mandatory' | 'elective';
  dateRange: 'all' | '30days' | '90days' | 'this_year';
  year?: string;
  typeOfLd?: string;
}

export interface EmployeeSummary {
  employeeId: string;
  name: string;
  email: string;
  department: string;
  jobTitle: string;
  totalHours: number;
  annualTargetHours: number;
  completedCount: number;
  inProgressCount: number;
  scheduledCount: number;
  overdueCount: number;
  mandatoryCompliant: boolean;
  records: TrainingRecord[];
}

export interface CategorySummary {
  category: string;
  totalCourses: number;
  totalHours: number;
  totalParticipants: number;
  completionRate: number;
}

export interface DepartmentSummary {
  department: string;
  totalEmployees: number;
  uniqueParticipants: number;
  totalHours: number;
  completedHours: number;
  totalRecords: number;
  completedRecords: number;
  averageHoursPerEmployee: number;
  completionRate: number;
  mandatoryComplianceRate: number;
}

export type ActivityActionType =
  | 'login'
  | 'logout'
  | 'navigation'
  | 'create_record'
  | 'update_record'
  | 'delete_record'
  | 'export'
  | 'import'
  | 'manage_person'
  | 'manage_category'
  | 'manage_year'
  | 'update_profile'
  | 'reset_data'
  | 'search_filter';

export interface VisitorLog {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userRole: string;
  avatarUrl?: string;
  visitedAt: string; // ISO format
  lastActiveAt: string; // ISO format
  deviceInfo?: string;
  actionsCount: number;
  isCurrentSession?: boolean;
}

export interface ActivityLog {
  id: string;
  visitorId?: string;
  userId: string;
  userName: string;
  userEmail: string;
  userRole: string;
  actionType: ActivityActionType;
  actionTitle: string;
  actionDetails: string;
  targetEntity?: string;
  timestamp: string; // ISO format
}

