import { AreaInfo, BusRoute, RoutePoint } from '../models/route.models';

export const areaLabel = (a: Pick<AreaInfo, 'areaName' | 'cityName' | 'stateName'>): string =>
  `${a.areaName}, ${a.cityName}, ${a.stateName}`;

export const sortedPoints = (points: RoutePoint[] | null | undefined): RoutePoint[] =>
  [...(points ?? [])].sort((a, b) => a.orderNumber - b.orderNumber);

/** 'Bengaluru → Chennai' */
export function routePath(r: BusRoute): string {
  const pts = sortedPoints(r.routePoints);
  if (pts.length === 0) return '—';
  return `${pts[0].areaId?.cityName ?? '?'} → ${pts[pts.length - 1].areaId?.cityName ?? '?'}`;
}

/** UI hint only. The backend decides who may actually modify a route. */
export const isOwnedBy = (r: BusRoute | null, username: string | null): boolean =>
  !!r && !!username && r.createdBy?.username === username;
