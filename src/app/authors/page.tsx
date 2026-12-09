import { redirect } from "next/navigation";

// The list of authors is the default view of Sources.
export default function AuthorsIndex() {
  redirect("/sources");
}
