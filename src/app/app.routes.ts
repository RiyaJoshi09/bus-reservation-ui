import { Routes } from '@angular/router';
import { authGuard, customerOrGuestGuard, guestGuard, loggedInGuard, roleGuard } from './core/guards/auth.guards';

const placeholder = () =>
  import('./shared/components/placeholder/placeholder.component').then(
    (m) => m.PlaceholderComponent
  );

  const bookingRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/booking/manager-trips/manager-trips.component').then((m) => m.ManagerTripsComponent),
  },
  {
    path: ':tripId',
    loadComponent: () =>
      import('./features/booking/trip-bookings/trip-bookings.component').then((m) => m.TripBookingsComponent),
  },
];


export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/register/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: 'change-password',
    canActivate: [loggedInGuard],
    loadComponent: () =>
      import('./features/auth/change-password/change-password.component').then(
        (m) => m.ChangePasswordComponent
      ),
  },
  {
    path: '',
    loadComponent: () =>
      import('./shared/layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'search' },
      {
        path: 'search',
        canActivate: [customerOrGuestGuard],
        loadComponent: () =>
          import('./features/bus-search/search/search.component').then((m) => m.SearchComponent),
      },
      // {
      //   path: 'book/:tripId', // PROTECTED: login required, USER only
      //   canActivate: [authGuard, roleGuard(['USER'])],
      //   loadComponent: placeholder,
      //   data: { title: 'Book ticket' },
      // },
      {
        path: 'provider/register', // PUBLIC
        loadComponent: () =>
          import('./features/provider/provider-register/provider-register.component').then(
            (m) => m.ProviderRegisterComponent
          ),
      },
      {
        path: 'admin',
        canActivate: [authGuard, roleGuard(['SUPER_ADMIN'])],
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'providers' },
          {
            path: 'providers',
            loadComponent: () =>
              import('./features/admin/provider-approvals/provider-approvals.component').then(
                (m) => m.ProviderApprovalsComponent
              ),
          },
          { path: 'states', loadComponent: () => import('./features/super-admin/states/states.component').then(m => m.StatesComponent) },
        ],
      },
      {
        path: 'super-manager',
        canActivate: [authGuard, roleGuard(['SUPER_MANAGER'])],
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'managers/new' },
          {
            path: 'buses',
            loadComponent: () =>
              import('./features/super-manager/bus-approvals/bus-approvals.component').then(
                (m) => m.BusApprovalsComponent
              ),
          },
          {
            path: 'routes',
            loadComponent: () =>
              import('./features/super-manager/route-approvals/route-approvals.component').then((m) => m.RouteApprovalsComponent),
          },
          {
            path: 'trips',
            loadComponent: () =>
              import('./features/super-manager/trip-approvals/trip-approvals.component').then((m) => m.TripApprovalsComponent),
          },
          {
            path: 'managers/new',
            loadComponent: () =>
              import('./features/super-manager/create-manager/create-manager.component').then(
                (m) => m.CreateManagerComponent
              ),
          },
          { path: 'bookings', children: bookingRoutes }
        ],
      },
      {
        path: 'profile',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/profile/profile-page/profile-page.component').then((m) => m.ProfilePageComponent),
      },
      {
        path: 'trip-manager',
        canActivate: [authGuard, roleGuard(['TRIP_MANAGER'])],
        children: [
          {
            path: '',
            pathMatch: 'full',
            redirectTo: 'routes'
          },
          {
            path: 'routes',
            loadComponent: () =>
              import('./features/routes/routes-page/routes-page.component').then((m) => m.RoutesPageComponent),
          },
          {
            path: 'routes/new',
            loadComponent: () =>
              import('./features/routes/create-route/create-route.component').then((m) => m.CreateRouteComponent),
          },
          {
            path: 'trips',
            loadComponent: () =>
              import('./features/trips/trips-page/trips-page.component').then((m) => m.TripsPageComponent),
          },
          {
            path: 'trips/add',
            loadComponent: () =>
              import('./features/trips/create-trip/create-trip.component').then((m) => m.CreateTripComponent),
          },
          { path: 'bookings', children: bookingRoutes }
        ]
      },
      {
        path: 'buses',
        canActivate: [authGuard, roleGuard(['BUS_MANAGER'])],
        children: [
          {
            path: '',
            pathMatch: 'full',
            loadComponent: () =>
              import('./features/buses/bus-dashboard/bus-dashboard.component').then(
                (m) => m.BusDashboardComponent
              ),
          },
          {
            path: 'add',
            loadComponent: () =>
              import('./features/buses/create-bus/create-bus.component').then(
                (m) => m.CreateBusComponent
              )
          }
        ]
      },
      {
        path: 'book/:tripId',
        canActivate: [authGuard, roleGuard(['USER'])],
        loadComponent: () => import('./features/booking/book-trip/book-trip.component').then((m) => m.BookTripComponent),
      },
      {
        path: 'bookings',
        canActivate: [authGuard, roleGuard(['USER'])],
        loadComponent: () => import('./features/booking/my-bookings/my-bookings.component').then((m) => m.MyBookingsComponent),
      },
      {
        path: 'help',
        loadComponent: () => import('./features/help/help-page/help-page.component').then((m) => m.HelpPageComponent),
      },

    ]
  },
  { path: '**', redirectTo: 'search' },
];