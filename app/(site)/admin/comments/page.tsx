import { permanentRedirect } from "next/navigation";

/** Comments moved into Moderation. Old notification emails still link here. */
export default function AdminCommentsPage(): never {
  permanentRedirect("/admin/moderation?queue=comment");
}
