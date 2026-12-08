export type ActionFormState = {
  message: string;
  errors?: Record<string, string[]>;
};

export const initialFormState: ActionFormState = { message: "" };
