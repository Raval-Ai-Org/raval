import { redirect } from "next/navigation";

// Users and Customers were the same people twice; Customers has everything.
export default function Page() {
  redirect("/admin/customers");
}
