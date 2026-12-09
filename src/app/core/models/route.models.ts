
import { AdminSummary, ApprovalStatus } from './bus.models';

/** Seeded areas. Field names are assumed to match RoutePointDto. */
export interface AreaInfo {
  id: string;
  areaName: string;
  cityId: string;
  cityName: string;
  stateId: string;
  stateName: string;
}

export interface RoutePointRequest {
  areaId: string | null;     
  areaName: string;
  cityId: string | null;
  cityName: string;
  stateId: string;
  orderNumber: number;
  estimatedDuration: string;  
  isEnd: boolean;
  fare: number;
}

export interface RoutePoint {
  id: string;
  areaId: AreaInfo;           
  orderNumber: number;
  estimatedDuration: string | number;
  isEnd: boolean;
  fare: number;
}

export interface BusRoute {
  id: string;
  routeName: string;
  createdBy: AdminSummary | null;
  createdAt: string;
  approvalStatus: ApprovalStatus;
  approvedBy: AdminSummary | null;
  approvedAt: string | null;
  updatedBy: AdminSummary | null;
  updatedAt: string | null;
  routePoints: RoutePoint[];
  locked?: boolean;
}

export interface CreateRouteRequest {
  routeName: string;
  routePoints: RoutePointRequest[];
}
export type UpdateRouteRequest = CreateRouteRequest;

export interface RouteApproval {
  approvalStatus: ApprovalStatus;
}
