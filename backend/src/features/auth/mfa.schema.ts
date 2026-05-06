import { z } from "zod";

export const MfaVerifyDto = z.object({
  token: z.string().length(6),
});

export type MfaVerifyDtoType = z.infer<typeof MfaVerifyDto>;
