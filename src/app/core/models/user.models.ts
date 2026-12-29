/** LocalDate travels as 'yyyy-MM-dd' text, so birthday is a string here. */
export interface UserRegisterRequest {
  username: string;
  password: string;
  name: string;
  email: string;
  phone: string;
  birthday: string;
  gender: string;
  stateOfResidence: string;
}

export interface UserProfile {
  username: string;
  name: string;
  email: string;
  phone: string | null;
  birthday: string | null;
  gender: string | null;
  stateOfResidence: string | null;
  authProvider?: 'LOCAL' | 'GOOGLE';
}

export interface UserProfileUpdate {
  name: string;
  phone: string;
  birthday: string;
  gender: string;
  stateOfResidence: string;
}

export interface UpcomingTicket {
  pnrNumber: string;
  departureTime: string;
  seatNumber: number;
  passengerName: string;
  totalPrice: number;
  refundAmount: number;
}

export interface DeletionPreview {
  upcomingTickets: number;
  totalPaid: number;
  totalRefund: number;
  tickets: UpcomingTicket[];
}
