"use client";

import { useActionState } from "react";
import { setUserPlanAction, type SetUserPlanActionState } from "../actions";

const initialState: SetUserPlanActionState = {};

/**
 * Free / Pro with an optional end date. Pro with no date lasts until an
 * admin changes it; a date is the last day it is in force. Like the role
 * form, this is a courtesy over admin_set_user_plan(), which re-checks that
 * the caller is an admin and that the end is in the future.
 */
export function PlanForm({
  userId,
  currentPlan,
  currentUntilDate,
}: {
  userId: string;
  currentPlan: "free" | "pro";
  /** YYYY-MM-DD of the current end date, or "". */
  currentUntilDate: string;
}) {
  const [state, formAction, pending] = useActionState(
    setUserPlanAction,
    initialState,
  );

  return (
    <form action={formAction} className="mt-4 flex flex-col gap-4">
      <input type="hidden" name="userId" value={userId} />
      <fieldset disabled={pending} className="flex flex-col gap-3">
        <legend className="text-sm font-medium">Plan</legend>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="radio"
            name="plan"
            value="free"
            defaultChecked={currentPlan === "free"}
          />
          Free
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="radio"
            name="plan"
            value="pro"
            defaultChecked={currentPlan === "pro"}
          />
          Pro
        </label>
        <div>
          <label htmlFor="plan-until" className="block text-sm font-medium">
            Pro ends on (optional)
          </label>
          <input
            id="plan-until"
            name="proUntil"
            type="date"
            defaultValue={currentUntilDate}
            className="mt-1 rounded-md border border-border-subtle px-3 py-1.5 text-sm dark:bg-transparent"
          />
          <p className="mt-1 text-xs text-muted-foreground">
            Leave empty for Pro with no end date. Ignored for Free.
          </p>
        </div>
      </fieldset>
      <div>
        <button
          type="submit"
          disabled={pending}
          className="rounded-md border border-border-subtle px-3 py-1.5 text-sm font-medium disabled:opacity-50"
        >
          {pending ? "Saving…" : "Save plan"}
        </button>
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="text-sm text-muted-foreground">
          {state.success}
        </p>
      )}
    </form>
  );
}
