"use client";

import { IconChevronDown } from "@tabler/icons-react";
import { useActionState, useState, type ComponentProps } from "react";

import type { ProfileFormState } from "@/app/(site)/account/settings/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { keepTyped } from "@/lib/keep-typed";
import type { Profile } from "@/lib/queries/profiles";

type Props = {
  profile: Profile;
  /** Private, from onboarding_answers rather than the public profile (VIB-178). */
  displayName: string | null;
  action: (
    state: ProfileFormState,
    formData: FormData,
  ) => Promise<ProfileFormState>;
};

const ROLE_LEVELS = [
  { value: "beginner", label: "Beginner — new to this" },
  { value: "intermediate", label: "Intermediate — I ship projects" },
  { value: "expert", label: "Expert — deep in the stack" },
] as const;

const LAYOUT_MODES = [
  { value: "essentials", label: "Essentials — just what I need" },
  { value: "advanced", label: "Advanced — show it all" },
] as const;

/**
 * Native selects on purpose: keyboard and screen-reader behaviour for free.
 * The browser's own arrow sits hard against the border and cannot be moved,
 * so it is hidden and drawn here with room to breathe (VIB-177).
 */
function Select(props: ComponentProps<"select">) {
  return (
    <div className="relative">
      <select
        {...props}
        className="border-input bg-card focus-visible:border-ring focus-visible:ring-ring/50 dark:bg-input/30 h-11 w-full appearance-none rounded-xl border text-ellipsis py-1 pr-10 pl-3.5 text-base md:text-sm outline-none focus-visible:ring-3"
      />
      <IconChevronDown
        aria-hidden
        className="text-muted-foreground pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2"
      />
    </div>
  );
}

export function ProfileForm({ profile, displayName, action }: Props) {
  const [state, formAction, pending] = useActionState(action, {});

  /*
   * Controlled rather than defaultValue. After a save, revalidatePath
   * re-renders this with a new profile prop, and an uncontrolled input warns
   * about its default changing post-initialisation. Remounting via key would
   * silence that but also resets useActionState, throwing away the "Saved."
   * confirmation — so hold the value in state instead and keep both.
   */
  const [username, setUsername] = useState(profile.username ?? "");
  const [name, setName] = useState(displayName ?? "");

  return (
    <form action={formAction} onSubmit={keepTyped(formAction)} className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="display_name">Name</Label>
        <Input
          id="display_name"
          name="display_name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Not set"
          maxLength={60}
          autoComplete="name"
        />
        <p className="text-muted-foreground text-sm">
          What we call you. Only you can see it.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="username">Username</Label>
        <Input
          id="username"
          name="username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          placeholder="Not set"
          autoComplete="username"
        />
        <p className="text-muted-foreground text-sm">
          Public, and unique. 3–30 characters: letters, numbers, hyphens and
          underscores. Leave blank to clear.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="role_level">Experience level</Label>
        <Select
          id="role_level"
          name="role_level"
          defaultValue={profile.role_level}
        >
          {ROLE_LEVELS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
        <p className="text-muted-foreground text-sm">
          Tunes which guides and tools are surfaced to you.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="layout_mode">Layout</Label>
        <Select
          id="layout_mode"
          name="layout_mode"
          defaultValue={profile.layout_mode}
        >
          {LAYOUT_MODES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </div>

      {state.error ? (
        <p role="alert" className="text-destructive text-sm">
          {state.error}
        </p>
      ) : null}

      {state.notice ? (
        <p role="status" className="text-sm">
          {state.notice}
        </p>
      ) : null}

      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save changes"}
      </Button>
    </form>
  );
}
