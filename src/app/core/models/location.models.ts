export interface LocationOption {
  id: string | null;   // null = new, to be created by the backend
  name: string;
  isNew?: boolean;
}

export interface StateItem { id: string; name: string; country: string; }
export interface CreateStateRequest { name: string; country: string; }
