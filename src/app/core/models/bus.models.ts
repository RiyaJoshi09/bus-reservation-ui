export type Layout = 'ONE_TWO' | 'TWO_TWO' | 'TWO_THREE';
export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface AdminSummary {
    name?: string;
    username?: string;
}

export interface CreateBusRequest {
    vehicleNumber: string;
    busType: string;
    layout: Layout;
    capacity: number;
    isAc: boolean;
    isSeater: boolean;
    isSleeper: boolean;
}

export interface Bus extends CreateBusRequest {
    id: string;
    approvalStatus: ApprovalStatus;
    createdBy: AdminSummary | null;
    createdAt: string;
    approvedBy: AdminSummary | null;
    approvedAt: string;
}

export interface BusApproval {
    approvalStatus: ApprovalStatus;
}