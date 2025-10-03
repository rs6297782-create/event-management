export type UserRole = 'organizer' | 'vendor' | 'photographer' | 'student';

export interface User {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  contact?: string;
  createdAt: Date;
}

export interface Event {
  id: string;
  organizerId: string;
  title: string;
  description: string;
  date: Date;
  venue: string;
  budget: number;
  requirements: string[];
  status: 'open' | 'closed';
  createdAt: Date;
}

export interface Application {
  id: string;
  eventId: string;
  applicantId: string;
  applicantName: string;
  applicantRole: UserRole;
  details: string;
  priceQuote?: number;
  availability?: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: Date;
  // UI only: fetched from users collection for display
  contact?: string;
}
