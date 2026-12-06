"use client";

import { useState, useTransition } from "react";
import { bookActivity, cancelActivityBooking } from "@/app/actions/club";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { useDict } from "@/i18n/client";

/** Book an activity with the signed-in account; the club sees it in the dashboard and calls back. */
export function BookActivityButton({ activityId, booking }: { activityId: string; booking?: "new" | "contacted" | "closed" }) {
  const A = useDict().pages.activities;
  const [state, setState] = useState(booking);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();

  if (state) {
    return (
      <div className="flex flex-col gap-1.5">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-present">
          <Icon name="check" size={14} /> {state === "new" ? A.booked : A.followedUp}
        </p>
        {state === "new" && (
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const res = await cancelActivityBooking(activityId);
                if (res.ok) setState(undefined);
              })
            }
            className="self-start text-xs text-mute underline-offset-4 hover:text-fg hover:underline"
          >
            {A.cancel}
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-1.5">
      <Button
        size="sm"
        className="w-full"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setFailed(false);
            const res = await bookActivity(activityId);
            if (res.ok) setState("new");
            else setFailed(true);
          })
        }
      >
        {pending ? A.booking : A.book}
      </Button>
      {failed && <p className="text-xs text-absent">{A.failed}</p>}
    </div>
  );
}
