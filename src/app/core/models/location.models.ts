export interface LocationOption {
  id: string | null;   // null = new, to be created by the backend
  name: string;
  isNew?: boolean;
}