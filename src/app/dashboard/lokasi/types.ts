export interface LocationFormState {
  error: string | null;
  success: boolean;
}

export const initialLocationFormState: LocationFormState = {
  error: null,
  success: false,
};
