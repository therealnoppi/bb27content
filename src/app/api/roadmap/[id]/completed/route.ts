import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession, isSameOrigin } from "@/lib/auth";
import { roadmapSteps } from "@/lib/config";
import { databaseError, jsonError, supabase } from "@/lib/http";

const completedSchema = z.object({ completed: z.boolean() });

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!isSameOrigin(request)) return jsonError("Diese Anfrage ist nicht zulässig.", 403);
  const session = await getSession();
  if (!session) return jsonError("Bitte schalte zuerst die Roadmap frei.", 401);
  if (session.role !== "admin") return jsonError("Administratorzugriff ist erforderlich.", 403);

  const { id } = await context.params;
  if (!roadmapSteps.some((step) => step.id === id)) {
    return jsonError("Roadmap-Schritt nicht gefunden.", 404);
  }

  let input: z.infer<typeof completedSchema>;
  try {
    input = completedSchema.parse(await request.json());
  } catch {
    return jsonError("Bitte wähle einen gültigen Erledigt-Status.", 400);
  }

  try {
    const { data, error } = await supabase()
      .from("roadmap_status")
      .update({ completed: input.completed, updated_at: new Date().toISOString() })
      .eq("step_id", id)
      .select("step_id")
      .maybeSingle();
    if (error) throw error;
    if (!data) return jsonError("Roadmap-Schritt nicht gefunden.", 404);
    return NextResponse.json({ completed: input.completed });
  } catch (error) {
    return databaseError(error);
  }
}
