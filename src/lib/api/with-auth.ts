import "server-only";
import { errorJson } from "@/lib/api/http";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AuthUser = {
  id: string;
  isAnonymous: boolean;
};

type AuthedHandler = (context: {
  request: Request;
  user: AuthUser;
}) => Promise<Response> | Response;

export function withAuth(handler: AuthedHandler) {
  return async (request: Request): Promise<Response> => {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      return errorJson("unauthorized", "Sign in required.", 401);
    }
    return handler({
      request,
      user: {
        id: data.user.id,
        isAnonymous: Boolean(data.user.is_anonymous),
      },
    });
  };
}
